import { findAuctionRoom, type AuctionRoomRecord } from "../repositories/auction-room.repository.ts";
import {
  authenticateAuctionSocket,
  AUCTION_WEBSOCKET_PROTOCOL,
} from "../services/auction-socket-auth.service.ts";
import { isAuctionId } from "../schemas/auctions.schema.ts";
import type { AuthenticatedUser } from "../types/auth.types.ts";
import type { Env } from "../types/env";

interface AuctionRoomState {
  auctionId: string;
  status: string;
  startsAt: string;
  endsAt: string;
  ceilingPriceMinor: number;
  minimumDecrementMinor: number;
  currencyCode: string;
  currentLowestOfferMinor: number | null;
  bidSequence: number;
}

interface StoredAuctionRoomState extends Record<string, string | number | null> {
  auctionId: string;
  status: string;
  startsAt: string;
  endsAt: string;
  ceilingPriceMinor: number;
  minimumDecrementMinor: number;
  currencyCode: string;
  currentLowestOfferMinor: number | null;
  bidSequence: number;
}

interface AuctionRoomAttachment {
  auctionId: string;
  userId: string;
  supplierCompanyId: string;
  anonymousNumber: number;
}

interface BidMessage {
  type: "BID";
  amountMinor: number;
}

interface WinningBid {
  id: string;
  supplierCompanyId: string;
  amountMinor: number;
}

interface AuctionResult {
  resultStatus: "awarded" | "no_bids";
  finalPriceMinor: number | null;
  savingsMinor: number | null;
}

const ANTI_SNIPING_WINDOW_MS = 15_000;
const ANTI_SNIPING_EXTENSION_MS = 15_000;
const ALARM_RETRY_MS = 5_000;

export class AuctionRoom implements DurableObject {
  private readonly state: DurableObjectState;
  private readonly environment: Env["Bindings"];
  private roomState: AuctionRoomState | null = null;
  private roomId: string | null = null;
  private initialization: Promise<AuctionRoomState> | null = null;
  private bidQueue: Promise<void> = Promise.resolve();

  constructor(state: DurableObjectState, environment: Env["Bindings"]) {
    this.state = state;
    this.environment = environment;
    this.state.storage.sql.exec(
      `CREATE TABLE IF NOT EXISTS auction_room_state (
         auction_id TEXT PRIMARY KEY,
         status TEXT NOT NULL,
         starts_at TEXT NOT NULL,
         ends_at TEXT NOT NULL,
         ceiling_price_minor INTEGER NOT NULL,
         minimum_decrement_minor INTEGER NOT NULL,
         currency_code TEXT NOT NULL,
         current_lowest_offer_minor INTEGER,
         bid_sequence INTEGER NOT NULL
       )`,
    );
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const syncMatch = /^\/internal\/sync\/([0-9a-f-]+)$/i.exec(path);
    if (request.method === "POST" && syncMatch) {
      const auctionId = syncMatch[1];
      if (!isAuctionId(auctionId) || !this.matchesAuctionId(auctionId)) {
        return errorResponse(404, "AUCTION_NOT_FOUND", "No se encontró la licitación solicitada");
      }

      return this.enqueue(() => this.synchronizeAuction(auctionId));
    }

    const match = /^\/api\/auctions\/([0-9a-f-]+)\/ws$/i.exec(path);
    if (
      request.method !== "GET" ||
      request.headers.get("Upgrade")?.toLowerCase() !== "websocket" ||
      !match
    ) {
      return errorResponse(426, "WEBSOCKET_UPGRADE_REQUIRED", "Se requiere una conexión WebSocket");
    }

    const auctionId = match[1];
    if (!isAuctionId(auctionId) || !this.matchesAuctionId(auctionId)) {
      return errorResponse(404, "AUCTION_NOT_FOUND", "No se encontró la licitación solicitada");
    }

    let user: AuthenticatedUser | null;
    try {
      user = await authenticateAuctionSocket(request, this.environment);
    } catch (error) {
      console.error("Auction room authentication failed", error);
      return errorResponse(
        503,
        "AUTHENTICATION_UNAVAILABLE",
        "El servicio de autenticación no está disponible",
      );
    }

    if (!user) {
      return errorResponse(401, "UNAUTHORIZED", "Se requiere una autenticación válida");
    }
    if (user.role !== "supplier") {
      return errorResponse(403, "FORBIDDEN", "Solo los proveedores pueden conectarse a la sala");
    }

    return this.enqueue(async () => {
      try {
        const auction = await findAuctionRoom(
          this.environment.DB,
          auctionId,
          user.companyId,
        );
        if (!auction) {
          return errorResponse(404, "AUCTION_NOT_FOUND", "No se encontró la licitación solicitada");
        }
        if (auction.anonymousNumber === null) {
          return errorResponse(
            403,
            "AUCTION_PARTICIPATION_REQUIRED",
            "La empresa no está inscrita en esta licitación",
          );
        }
        if (!isCurrentlyOpen(auction)) {
          return errorResponse(
            409,
            "AUCTION_NOT_OPEN",
            "La licitación no está abierta para recibir ofertas",
          );
        }

        const roomState = await this.ensureRoomState(auction);
        await this.ensureAlarmScheduled(roomState);
        const pair = new WebSocketPair();
        const client = pair[0];
        const server = pair[1];
        const attachment: AuctionRoomAttachment = {
          auctionId,
          userId: user.id,
          supplierCompanyId: user.companyId,
          anonymousNumber: auction.anonymousNumber,
        };

        server.serializeAttachment(attachment);
        this.state.acceptWebSocket(server);
        this.sendJson(server, {
          type: "AUCTION_STATE",
          currentLowestOfferMinor: roomState.currentLowestOfferMinor,
          status: roomState.status,
          endsAt: roomState.endsAt,
          anonymousNumber: auction.anonymousNumber,
        });

        return new Response(null, {
          status: 101,
          webSocket: client,
          headers: { "Sec-WebSocket-Protocol": AUCTION_WEBSOCKET_PROTOCOL },
        });
      } catch (error) {
        console.error("Auction room connection failed", error);
        return errorResponse(
          503,
          "AUCTION_ROOM_UNAVAILABLE",
          "No fue posible conectar con la sala de licitación",
        );
      }
    });
  }

  async webSocketMessage(
    socket: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    return this.enqueue(() => this.processWebSocketMessage(socket, message));
  }

  async alarm(): Promise<void> {
    return this.enqueue(async () => {
      try {
        await this.processAlarm();
      } catch (error) {
        console.error("Auction close alarm failed", error);
        try {
          await this.state.storage.setAlarm(Date.now() + ALARM_RETRY_MS);
        } catch (retryError) {
          console.error("Could not reschedule failed auction close alarm", retryError);
          throw retryError;
        }
      }
    });
  }

  private async processWebSocketMessage(
    socket: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    const attachment: unknown = socket.deserializeAttachment();
    if (!isRoomAttachment(attachment)) {
      this.closeSocket(socket, 1008, "Conexión no válida");
      return;
    }

    const bid = parseBidMessage(message);
    if (!bid) {
      this.sendRejected(socket, "El mensaje de oferta no es válido.");
      return;
    }

    try {
      const auction = await findAuctionRoom(
        this.environment.DB,
        attachment.auctionId,
        attachment.supplierCompanyId,
      );
      if (
        !auction ||
        auction.anonymousNumber !== attachment.anonymousNumber ||
        !isCurrentlyOpen(auction)
      ) {
        this.sendRejected(socket, "La licitación ya no está abierta para recibir ofertas.");
        return;
      }

      const roomState = await this.ensureRoomState(auction);
      await this.ensureAlarmScheduled(roomState);
      if (
        roomState.status !== "open" ||
        Date.parse(roomState.startsAt) > Date.now() ||
        Date.parse(roomState.endsAt) <= Date.now()
      ) {
        this.sendRejected(socket, "La licitación ya no está abierta para recibir ofertas.");
        return;
      }

      const maximumAllowed = roomState.currentLowestOfferMinor === null
        ? roomState.ceilingPriceMinor
        : roomState.currentLowestOfferMinor - roomState.minimumDecrementMinor;
      if (bid.amountMinor > maximumAllowed) {
        this.sendRejected(
          socket,
          roomState.currentLowestOfferMinor === null
            ? "La oferta no puede superar el presupuesto máximo."
            : "La oferta no cumple el decremento mínimo.",
        );
        return;
      }

      const sequence = roomState.bidSequence + 1;
      if (!Number.isSafeInteger(sequence)) {
        this.sendRejected(socket, "No fue posible registrar la oferta.");
        return;
      }

      const createdAt = new Date().toISOString();
      const remainingMs = Date.parse(roomState.endsAt) - Date.now();
      const extendAuction =
        remainingMs > 0 && remainingMs <= ANTI_SNIPING_WINDOW_MS;
      const endsAt = extendAuction
        ? new Date(
            Date.parse(roomState.endsAt) + ANTI_SNIPING_EXTENSION_MS,
          ).toISOString()
        : roomState.endsAt;
      const results = await this.environment.DB.batch([
        this.environment.DB
          .prepare(
            `UPDATE auctions
             SET current_lowest_offer_minor = ?, ends_at = ?, updated_at = ?
             WHERE id = ?
               AND status = 'open'
               AND ends_at = ?
               AND julianday(starts_at) <= julianday(?)
               AND julianday(ends_at) > julianday(?)`,
          )
          .bind(
            bid.amountMinor,
            endsAt,
            createdAt,
            roomState.auctionId,
            roomState.endsAt,
            createdAt,
            createdAt,
          ),
        this.environment.DB
          .prepare(
            `INSERT INTO bids
               (id, auction_id, supplier_company_id, bidder_user_id,
                bid_sequence, amount_minor, currency_code, created_at)
             SELECT ?, ?, ?, ?, ?, ?, ?, ?
             WHERE changes() = 1`,
          )
          .bind(
            crypto.randomUUID(),
            roomState.auctionId,
            attachment.supplierCompanyId,
            attachment.userId,
            sequence,
            bid.amountMinor,
            roomState.currencyCode,
            createdAt,
          ),
      ]);

      if (
        results[0].meta.changes !== 1 ||
        results[1].meta.changes !== 1
      ) {
        this.sendRejected(socket, "La licitación ya no está abierta para recibir ofertas.");
        return;
      }

      roomState.currentLowestOfferMinor = bid.amountMinor;
      roomState.bidSequence = sequence;
      roomState.endsAt = endsAt;
      this.persistRoomState(roomState);
      if (extendAuction) {
        try {
          await this.ensureAlarmScheduled(roomState);
        } catch (error) {
          console.error("Could not reschedule anti-sniping alarm", error);
        }
        this.broadcast({
          type: "AUCTION_EXTENDED",
          endsAt,
        });
      }
      this.broadcast({
        type: "BID_ACCEPTED",
        amountMinor: bid.amountMinor,
        anonymousNumber: attachment.anonymousNumber,
        sequence,
      });
    } catch (error) {
      console.error("Auction bid processing failed", error);
      this.sendRejected(socket, "No fue posible registrar la oferta. Inténtalo nuevamente.");
    }
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const queued = this.bidQueue.then(operation, operation);
    this.bidQueue = queued.then(
      () => undefined,
      () => undefined,
    );
    return queued;
  }

  private matchesAuctionId(auctionId: string): boolean {
    return !this.state.id.name || this.state.id.name === auctionId;
  }

  private async synchronizeAuction(auctionId: string): Promise<Response> {
    try {
      const auction = await findAuctionRoom(
        this.environment.DB,
        auctionId,
        "",
      );
      if (!auction) {
        return errorResponse(404, "AUCTION_NOT_FOUND", "No se encontró la licitación solicitada");
      }

      const roomState = await this.ensureRoomState(auction);
      applyAuctionRecord(roomState, auction);
      this.persistRoomState(roomState);
      if (isAlarmManagedStatus(auction.status)) {
        await this.ensureAlarmScheduled(roomState);
      } else {
        await this.state.storage.deleteAlarm();
      }

      return new Response(null, { status: 204 });
    } catch (error) {
      console.error("Auction room synchronization failed", error);
      return errorResponse(
        503,
        "AUCTION_ROOM_UNAVAILABLE",
        "No fue posible sincronizar la sala de licitación",
      );
    }
  }

  private async processAlarm(): Promise<void> {
    const storedAuctionId = this.state.storage.sql
      .exec<{ auctionId: string }>(
        `SELECT auction_id AS auctionId
         FROM auction_room_state
         LIMIT 1`,
      )
      .toArray()[0]?.auctionId;
    const auctionId = this.state.id.name ?? storedAuctionId;
    if (!auctionId || !isAuctionId(auctionId)) {
      throw new Error("Cannot identify the auction for its close alarm");
    }

    const auction = await findAuctionRoom(
      this.environment.DB,
      auctionId,
      "",
    );
    if (!auction) {
      await this.state.storage.deleteAlarm();
      return;
    }

    const roomState = await this.ensureRoomState(auction);
    const wasClosed = roomState.status === "closed";

    if (auction.status === "cancelled" || auction.status === "draft") {
      applyAuctionRecord(roomState, auction);
      this.persistRoomState(roomState);
      await this.state.storage.deleteAlarm();
      return;
    }

    if (auction.status === "closed") {
      const result = await this.findAuctionResult(auctionId);
      if (!result) {
        throw new Error("Closed auction has no persisted result");
      }
      applyAuctionRecord(roomState, auction);
      await this.finishRoom(roomState, result, !wasClosed);
      return;
    }

    if (!isAlarmManagedStatus(auction.status)) {
      throw new Error("Auction has an unsupported status for its close alarm");
    }

    applyAuctionRecord(roomState, auction);
    const now = Date.now();
    if (auction.status === "scheduled" && Date.parse(auction.startsAt) > now) {
      this.persistRoomState(roomState);
      await this.ensureAlarmScheduled(roomState);
      return;
    }

    if (
      auction.status === "scheduled" &&
      Date.parse(auction.startsAt) <= now &&
      Date.parse(auction.endsAt) > now
    ) {
      const transitionedAt = new Date(now).toISOString();
      const activation = await this.environment.DB
        .prepare(
          `UPDATE auctions
           SET status = 'open', updated_at = ?
           WHERE id = ?
             AND status = 'scheduled'
             AND starts_at = ?
             AND ends_at = ?
             AND julianday(starts_at) <= julianday(?)
             AND julianday(ends_at) > julianday(?)`,
        )
        .bind(
          transitionedAt,
          auction.auctionId,
          auction.startsAt,
          auction.endsAt,
          transitionedAt,
          transitionedAt,
        )
        .run();

      if (activation.meta.changes === 1) {
        roomState.status = "open";
        this.persistRoomState(roomState);
        await this.ensureAlarmScheduled(roomState);
        this.broadcast({
          type: "AUCTION_OPENED",
          startsAt: roomState.startsAt,
          endsAt: roomState.endsAt,
        });
        return;
      }

      const latestAuction = await findAuctionRoom(
        this.environment.DB,
        auctionId,
        "",
      );
      if (!latestAuction) {
        await this.state.storage.deleteAlarm();
        return;
      }
      if (
        latestAuction.status === "scheduled" &&
        Date.parse(latestAuction.startsAt) <= Date.now()
      ) {
        throw new Error("Scheduled auction could not be activated");
      }
      applyAuctionRecord(roomState, latestAuction);
      if (latestAuction.status === "closed") {
        const result = await this.findAuctionResult(auctionId);
        if (!result) {
          throw new Error("Closed auction has no persisted result");
        }
        await this.finishRoom(roomState, result, !wasClosed);
        return;
      }
      if (
        latestAuction.status === "cancelled" ||
        latestAuction.status === "draft"
      ) {
        this.persistRoomState(roomState);
        await this.state.storage.deleteAlarm();
        return;
      }
      if (!isAlarmManagedStatus(latestAuction.status)) {
        throw new Error("Auction has an unsupported status for its timer alarm");
      }
      this.persistRoomState(roomState);
      await this.ensureAlarmScheduled(roomState);
      return;
    }

    if (Date.parse(auction.endsAt) > Date.now()) {
      this.persistRoomState(roomState);
      await this.ensureAlarmScheduled(roomState);
      return;
    }

    const result = await this.closeAuctionInD1(auction);
    if (!result) {
      return;
    }

    roomState.status = "closed";
    await this.finishRoom(roomState, result, true);
  }

  private async closeAuctionInD1(
    auction: AuctionRoomRecord,
  ): Promise<AuctionResult | null> {
    const winner = await this.environment.DB
      .prepare(
        `SELECT
           id,
           supplier_company_id AS supplierCompanyId,
           amount_minor AS amountMinor
         FROM bids
         WHERE auction_id = ?
         ORDER BY amount_minor ASC, bid_sequence ASC
         LIMIT 1`,
      )
      .bind(auction.auctionId)
      .first<WinningBid>();
    const closedAt = new Date().toISOString();
    const resultStatus = winner ? "awarded" : "no_bids";
    const finalPriceMinor = winner?.amountMinor ?? null;
    const savingsMinor = winner
      ? Math.max(0, auction.ceilingPriceMinor - winner.amountMinor)
      : null;

    const insertResult = this.environment.DB
      .prepare(
        `INSERT OR IGNORE INTO auction_results
           (id, auction_id, winning_bid_id, winner_company_id,
            final_price_minor, savings_minor, closed_at, result_status)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?
         WHERE EXISTS (
           SELECT 1
           FROM auctions
           WHERE id = ?
             AND status IN ('open', 'scheduled')
             AND ends_at = ?
             AND julianday(ends_at) <= julianday(?)
         )`,
      )
      .bind(
        crypto.randomUUID(),
        auction.auctionId,
        winner?.id ?? null,
        winner?.supplierCompanyId ?? null,
        finalPriceMinor,
        savingsMinor,
        closedAt,
        resultStatus,
        auction.auctionId,
        auction.endsAt,
        closedAt,
      );
    const closeAuction = this.environment.DB
      .prepare(
        `UPDATE auctions
         SET status = 'closed', updated_at = ?
         WHERE id = ?
           AND status IN ('open', 'scheduled')
           AND ends_at = ?
           AND julianday(ends_at) <= julianday(?)
           AND EXISTS (
             SELECT 1 FROM auction_results WHERE auction_id = ?
           )`,
      )
      .bind(
        closedAt,
        auction.auctionId,
        auction.endsAt,
        closedAt,
        auction.auctionId,
      );

    const results = await this.environment.DB.batch([insertResult, closeAuction]);
    if (results[1].meta.changes !== 1) {
      const latestAuction = await findAuctionRoom(
        this.environment.DB,
        auction.auctionId,
        "",
      );
      if (!latestAuction) {
        await this.state.storage.deleteAlarm();
        return null;
      }

      const existingResult = await this.findAuctionResult(auction.auctionId);
      if (latestAuction.status === "closed" && existingResult) {
        return existingResult;
      }
      if (
        latestAuction.status === "cancelled" ||
        latestAuction.status === "draft"
      ) {
        if (this.roomState) {
          applyAuctionRecord(this.roomState, latestAuction);
          this.persistRoomState(this.roomState);
        }
        await this.state.storage.deleteAlarm();
        return null;
      }
      if (
        isAlarmManagedStatus(latestAuction.status) &&
        Date.parse(latestAuction.endsAt) > Date.now()
      ) {
        if (this.roomState) {
          applyAuctionRecord(this.roomState, latestAuction);
          this.persistRoomState(this.roomState);
          await this.ensureAlarmScheduled(this.roomState);
        }
        return null;
      }

      throw new Error("Auction close transaction did not update the auction");
    }

    const persistedResult = await this.findAuctionResult(auction.auctionId);
    if (!persistedResult) {
      throw new Error("Auction result was not persisted");
    }
    return persistedResult;
  }

  private async findAuctionResult(
    auctionId: string,
  ): Promise<AuctionResult | null> {
    return this.environment.DB
      .prepare(
        `SELECT
           result_status AS resultStatus,
           final_price_minor AS finalPriceMinor,
           savings_minor AS savingsMinor
         FROM auction_results
         WHERE auction_id = ?
         LIMIT 1`,
      )
      .bind(auctionId)
      .first<AuctionResult>();
  }

  private async finishRoom(
    roomState: AuctionRoomState,
    result: AuctionResult,
    notify: boolean,
  ): Promise<void> {
    roomState.status = "closed";
    this.persistRoomState(roomState);
    if (notify) {
      this.broadcast({
        type: "AUCTION_CLOSED",
        resultStatus: result.resultStatus,
        finalPriceMinor: result.finalPriceMinor,
        savingsMinor: result.savingsMinor,
      });
    }
    await this.state.storage.deleteAlarm();
  }

  private async ensureAlarmScheduled(roomState: AuctionRoomState): Promise<void> {
    if (!isAlarmManagedStatus(roomState.status)) {
      await this.state.storage.deleteAlarm();
      return;
    }

    const scheduledStart = roomState.status === "scheduled";
    const alarmTimestamp = Date.parse(
      scheduledStart ? roomState.startsAt : roomState.endsAt,
    );
    if (!Number.isFinite(alarmTimestamp)) {
      throw new Error("Auction timer time is invalid");
    }

    const alarmAt = Math.max(alarmTimestamp, Date.now());
    const currentAlarm = await this.state.storage.getAlarm();
    if (currentAlarm !== alarmAt) {
      await this.state.storage.setAlarm(alarmAt);
    }
  }

  private async ensureRoomState(
    auction: AuctionRoomRecord,
  ): Promise<AuctionRoomState> {
    if (this.roomState) {
      if (this.roomState.auctionId !== auction.auctionId) {
        throw new Error("Durable Object received a different auction identifier");
      }
      return this.roomState;
    }

    if (this.initialization) {
      if (this.roomId !== auction.auctionId) {
        throw new Error("Durable Object initialization identifier mismatch");
      }
      return this.initialization;
    }

    this.roomId = auction.auctionId;
    this.initialization = this.loadOrCreateRoomState(auction).catch((error: unknown) => {
      this.initialization = null;
      this.roomId = null;
      throw error;
    });
    this.roomState = await this.initialization;
    return this.roomState;
  }

  private async loadOrCreateRoomState(
    auction: AuctionRoomRecord,
  ): Promise<AuctionRoomState> {
    const stored = this.state.storage.sql
      .exec<StoredAuctionRoomState>(
        `SELECT
           auction_id AS auctionId,
           status,
           starts_at AS startsAt,
           ends_at AS endsAt,
           ceiling_price_minor AS ceilingPriceMinor,
           minimum_decrement_minor AS minimumDecrementMinor,
           currency_code AS currencyCode,
           current_lowest_offer_minor AS currentLowestOfferMinor,
           bid_sequence AS bidSequence
         FROM auction_room_state
         WHERE auction_id = ?`,
        auction.auctionId,
      )
      .toArray()[0];

    if (stored) {
      const existing = toRoomState(stored);
      if (auction.bidSequence > existing.bidSequence) {
        const recovered = toRoomState(auction);
        this.persistRoomState(recovered);
        return recovered;
      }
      return existing;
    }

    const roomState = toRoomState(auction);
    this.state.storage.sql.exec(
      `INSERT INTO auction_room_state
         (auction_id, status, starts_at, ends_at, ceiling_price_minor,
          minimum_decrement_minor, currency_code, current_lowest_offer_minor,
          bid_sequence)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      roomState.auctionId,
      roomState.status,
      roomState.startsAt,
      roomState.endsAt,
      roomState.ceilingPriceMinor,
      roomState.minimumDecrementMinor,
      roomState.currencyCode,
      roomState.currentLowestOfferMinor,
      roomState.bidSequence,
    );
    return roomState;
  }

  private persistRoomState(roomState: AuctionRoomState): void {
    try {
      const result = this.state.storage.sql.exec(
        `UPDATE auction_room_state
         SET status = ?,
             starts_at = ?,
             ends_at = ?,
             ceiling_price_minor = ?,
             minimum_decrement_minor = ?,
             currency_code = ?,
             current_lowest_offer_minor = ?,
             bid_sequence = ?
         WHERE auction_id = ?`,
        roomState.status,
        roomState.startsAt,
        roomState.endsAt,
        roomState.ceilingPriceMinor,
        roomState.minimumDecrementMinor,
        roomState.currencyCode,
        roomState.currentLowestOfferMinor,
        roomState.bidSequence,
        roomState.auctionId,
      );
      if (result.rowsWritten !== 1) {
        console.error("Auction room state update affected an unexpected number of rows");
      }
    } catch (error) {
      console.error("Auction room state persistence failed", error);
    }
  }

  private broadcast(message: Record<string, string | number | null>): void {
    const encoded = JSON.stringify(message);
    for (const socket of this.state.getWebSockets()) {
      try {
        socket.send(encoded);
      } catch (error) {
        console.error("Auction room broadcast failed", error);
        this.closeSocket(socket, 1011, "Error enviando actualización");
      }
    }
  }

  private sendRejected(socket: WebSocket, reason: string): void {
    this.sendJson(socket, { type: "BID_REJECTED", reason });
  }

  private sendJson(socket: WebSocket, message: Record<string, unknown>): void {
    try {
      socket.send(JSON.stringify(message));
    } catch (error) {
      console.error("Auction room WebSocket send failed", error);
      this.closeSocket(socket, 1011, "Error enviando actualización");
    }
  }

  private closeSocket(socket: WebSocket, code: number, reason: string): void {
    try {
      socket.close(code, reason);
    } catch (error) {
      console.error("Auction room WebSocket close failed", error);
    }
  }
}

function parseBidMessage(message: string | ArrayBuffer): BidMessage | null {
  if (typeof message !== "string" || message.length > 1_024) {
    return null;
  }

  let value: unknown;
  try {
    value = JSON.parse(message);
  } catch {
    return null;
  }

  if (
    !isRecord(value) ||
    Object.keys(value).some((key) => key !== "type" && key !== "amountMinor") ||
    value.type !== "BID" ||
    typeof value.amountMinor !== "number" ||
    !Number.isSafeInteger(value.amountMinor) ||
    value.amountMinor <= 0
  ) {
    return null;
  }

  return { type: "BID", amountMinor: value.amountMinor };
}

function isRoomAttachment(value: unknown): value is AuctionRoomAttachment {
  return (
    isRecord(value) &&
    typeof value.auctionId === "string" &&
    typeof value.userId === "string" &&
    typeof value.supplierCompanyId === "string" &&
    typeof value.anonymousNumber === "number" &&
    Number.isSafeInteger(value.anonymousNumber) &&
    value.anonymousNumber > 0
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCurrentlyOpen(auction: AuctionRoomRecord): boolean {
  const now = Date.now();
  return (
    auction.status === "open" &&
    Date.parse(auction.startsAt) <= now &&
    Date.parse(auction.endsAt) > now
  );
}

function toRoomState(
  auction: AuctionRoomRecord | StoredAuctionRoomState,
): AuctionRoomState {
  return {
    auctionId: auction.auctionId,
    status: auction.status,
    startsAt: auction.startsAt,
    endsAt: auction.endsAt,
    ceilingPriceMinor: auction.ceilingPriceMinor,
    minimumDecrementMinor: auction.minimumDecrementMinor,
    currencyCode: auction.currencyCode,
    currentLowestOfferMinor: auction.currentLowestOfferMinor,
    bidSequence: auction.bidSequence,
  };
}

function applyAuctionRecord(
  roomState: AuctionRoomState,
  auction: AuctionRoomRecord,
): void {
  roomState.status = auction.status;
  roomState.startsAt = auction.startsAt;
  roomState.endsAt = auction.endsAt;
  roomState.ceilingPriceMinor = auction.ceilingPriceMinor;
  roomState.minimumDecrementMinor = auction.minimumDecrementMinor;
  roomState.currencyCode = auction.currencyCode;
  roomState.currentLowestOfferMinor = auction.currentLowestOfferMinor;
  roomState.bidSequence = auction.bidSequence;
}

function isAlarmManagedStatus(status: string): status is "open" | "scheduled" {
  return status === "open" || status === "scheduled";
}

function errorResponse(
  status: 401 | 403 | 404 | 409 | 426 | 503,
  code: string,
  message: string,
): Response {
  return Response.json({ success: false, error: { code, message } }, { status });
}
