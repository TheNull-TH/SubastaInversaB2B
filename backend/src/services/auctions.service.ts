import type { AuthenticatedUser } from "../types/auth.types.ts";
import type {
  AuctionParticipant,
  AuctionRecord,
  AuctionSummary,
  AuctionStatus,
} from "../types/auction.types.ts";
import type { Env } from "../types/env";
import { synchronizeAuctionRoom } from "./auction-room-sync.service.ts";
import type {
  CreateAuctionInput,
  PatchAuctionInput,
} from "../schemas/auctions.schema.ts";

export class AuctionServiceError extends Error {
  readonly status: 400 | 403 | 404 | 409;
  readonly code: string;
  readonly publicMessage: string;

  constructor(
    status: 400 | 403 | 404 | 409,
    code: string,
    publicMessage: string,
  ) {
    super(publicMessage);
    this.name = "AuctionServiceError";
    this.status = status;
    this.code = code;
    this.publicMessage = publicMessage;
  }
}

export interface JoinAuctionResult {
  auctionId: string;
  anonymousNumber: number;
  alreadyParticipating: boolean;
}

export interface AuctionBidSummary {
  sequence: number;
  amountMinor: number;
  currencyCode: string;
  createdAt: string;
  anonymousNumber: number;
  isOwn?: boolean;
}

export interface AuctionResultSummary {
  resultStatus: "awarded" | "no_bids";
  finalPriceMinor: number | null;
  savingsMinor: number | null;
  closedAt: string;
  winnerAnonymousNumber: number | null;
  winnerCompanyName?: string | null;
  isWinner?: boolean;
}

export interface WonAuctionSummary {
  id: string;
  title: string;
  currencyCode: string;
  winningOfferMinor: number;
  closedAt: string;
}

export async function createAuction(
  environment: Env["Bindings"],
  user: AuthenticatedUser,
  input: CreateAuctionInput,
): Promise<AuctionSummary> {
  if (user.role !== "requester") {
    throw forbidden();
  }

  const now = new Date();
  const timestamp = now.toISOString();
  const status: AuctionStatus =
    Date.parse(input.startsAt) <= now.getTime() ? "open" : "scheduled";
  const auction: AuctionRecord = {
    id: crypto.randomUUID(),
    requesterCompanyId: user.companyId,
    requesterUserId: user.id,
    title: input.title,
    description: input.description,
    ceilingPriceMinor: input.ceilingPriceMinor,
    minimumDecrementMinor: input.minimumDecrementMinor,
    currencyCode: input.currencyCode,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    status,
    currentLowestOfferMinor: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await environment.DB.batch([
    environment.DB
      .prepare(
        `INSERT INTO auctions
          (id, requester_company_id, requester_user_id, title, description,
           ceiling_price_minor, minimum_decrement_minor, currency_code,
           starts_at, ends_at, status, current_lowest_offer_minor,
           created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      )
      .bind(
        auction.id,
        auction.requesterCompanyId,
        auction.requesterUserId,
        auction.title,
        auction.description,
        auction.ceilingPriceMinor,
        auction.minimumDecrementMinor,
        auction.currencyCode,
        auction.startsAt,
        auction.endsAt,
        auction.status,
        timestamp,
        timestamp,
      ),
    createAuditStatement(environment.DB, {
      auctionId: auction.id,
      user,
      action: "auction.created",
      details: { status },
      timestamp,
    }),
  ]);

  await synchronizeAuctionRoom(environment, auction.id);
  return toSummary(auction);
}

export async function listAuctions(
  database: D1Database,
  user: AuthenticatedUser,
): Promise<AuctionSummary[]> {
  let query = auctionSelect();
  const bindings: string[] = [];

  if (user.role === "requester") {
    query += " WHERE requester_company_id = ?";
    bindings.push(user.companyId);
  } else if (user.role === "supplier") {
    query += " WHERE status IN ('open', 'scheduled')";
  }

  query += " ORDER BY created_at DESC, id DESC";

  const statement = database.prepare(query);
  const result = await (
    bindings.length > 0 ? statement.bind(...bindings) : statement
  ).all<AuctionRecord>();

  return result.results.map(toSummary);
}

export async function listWonAuctions(
  database: D1Database,
  user: AuthenticatedUser,
): Promise<WonAuctionSummary[]> {
  if (user.role !== "supplier") {
    throw forbidden();
  }

  const result = await database
    .prepare(
      `SELECT
         a.id,
         a.title,
         a.currency_code AS currencyCode,
         r.final_price_minor AS winningOfferMinor,
         r.closed_at AS closedAt
       FROM auction_results AS r
       INNER JOIN auctions AS a ON a.id = r.auction_id
       WHERE r.result_status = 'awarded'
         AND r.winner_company_id = ?
         AND a.status = 'closed'
       ORDER BY r.closed_at DESC, a.id DESC`,
    )
    .bind(user.companyId)
    .all<WonAuctionSummary>();

  return result.results;
}

export async function getAuction(
  database: D1Database,
  user: AuthenticatedUser,
  auctionId: string,
): Promise<AuctionSummary> {
  const auction = await findAuction(database, auctionId);
  await assertCanViewAuction(database, user, auction);
  return toSummary(auction);
}

export async function listAuctionBids(
  database: D1Database,
  user: AuthenticatedUser,
  auctionId: string,
): Promise<AuctionBidSummary[]> {
  const auction = await findAuction(database, auctionId);
  await assertCanViewAuction(database, user, auction);
  if (
    user.role === "supplier" &&
    !(await findParticipant(database, auctionId, user.companyId))
  ) {
    throw forbidden();
  }

  const ownBidColumn = user.role === "supplier"
    ? ", CASE WHEN b.supplier_company_id = ? THEN 1 ELSE 0 END AS isOwn"
    : "";
  const statement = database.prepare(
    `SELECT
       b.bid_sequence AS sequence,
       b.amount_minor AS amountMinor,
       b.currency_code AS currencyCode,
       b.created_at AS createdAt,
       p.anonymous_number AS anonymousNumber
       ${ownBidColumn}
     FROM bids AS b
     JOIN auction_participants AS p
       ON p.auction_id = b.auction_id
      AND p.supplier_company_id = b.supplier_company_id
     WHERE b.auction_id = ?
     ORDER BY b.bid_sequence ASC`,
  );
  const result = await (
    user.role === "supplier"
      ? statement.bind(user.companyId, auctionId)
      : statement.bind(auctionId)
  ).all<AuctionBidSummary>();

  return result.results.map((bid) => ({
    ...bid,
    ...(user.role === "supplier" ? { isOwn: Boolean(bid.isOwn) } : {}),
  }));
}

export async function getAuctionResult(
  database: D1Database,
  user: AuthenticatedUser,
  auctionId: string,
): Promise<AuctionResultSummary> {
  const auction = await findAuction(database, auctionId);
  await assertCanViewAuction(database, user, auction);
  if (auction.status !== "closed") {
    throw new AuctionServiceError(
      409,
      "AUCTION_RESULT_NOT_READY",
      "Los resultados estarán disponibles al cerrar la licitación",
    );
  }
  if (
    user.role === "supplier" &&
    !(await findParticipant(database, auctionId, user.companyId))
  ) {
    throw forbidden();
  }

  const ownWinnerColumn = user.role === "supplier"
    ? ", CASE WHEN r.winner_company_id = ? THEN 1 ELSE 0 END AS isWinner"
    : "";
  const ownerCanIdentifyWinner =
    user.role === "requester" &&
    user.id === auction.requesterUserId &&
    user.companyId === auction.requesterCompanyId;
  const winnerCompanyColumn = ownerCanIdentifyWinner
    ? ", winning_company.business_name AS winnerCompanyName"
    : "";
  const winnerCompanyJoin = ownerCanIdentifyWinner
    ? `LEFT JOIN companies AS winning_company
         ON winning_company.id = r.winner_company_id`
    : "";
  const statement = database.prepare(
    `SELECT
       r.result_status AS resultStatus,
       r.final_price_minor AS finalPriceMinor,
       r.savings_minor AS savingsMinor,
       r.closed_at AS closedAt,
       p.anonymous_number AS winnerAnonymousNumber
       ${ownWinnerColumn}
       ${winnerCompanyColumn}
     FROM auction_results AS r
     LEFT JOIN auction_participants AS p
       ON p.auction_id = r.auction_id
      AND p.supplier_company_id = r.winner_company_id
     ${winnerCompanyJoin}
     WHERE r.auction_id = ?
     LIMIT 1`,
  );
  const result = await (
    user.role === "supplier"
      ? statement.bind(user.companyId, auctionId)
      : statement.bind(auctionId)
  ).first<AuctionResultSummary>();

  if (!result) {
    throw new AuctionServiceError(
      409,
      "AUCTION_RESULT_NOT_READY",
      "Los resultados todavía no están disponibles",
    );
  }
  if (user.role === "supplier") {
    result.isWinner = Boolean(result.isWinner);
  }
  return result;
}

export async function updateAuction(
  environment: Env["Bindings"],
  user: AuthenticatedUser,
  auctionId: string,
  patch: PatchAuctionInput,
): Promise<AuctionSummary> {
  const auction = await findAuction(environment.DB, auctionId);
  assertOwnerCanManage(user, auction);
  assertEditable(auction);

  const updated = { ...auction, ...patch };
  if (Date.parse(updated.endsAt) <= Date.parse(updated.startsAt)) {
    throw new AuctionServiceError(
      400,
      "INVALID_AUCTION_DATES",
      "La fecha de cierre debe ser posterior a la fecha de inicio",
    );
  }

  const now = new Date();
  const updatedAt = nextUpdatedAt(auction.updatedAt);
  updated.status =
    Date.parse(updated.startsAt) <= now.getTime() ? "open" : "scheduled";
  updated.updatedAt = updatedAt;

  const assignments: string[] = [];
  const values: Array<string | number> = [];

  appendUpdate(assignments, values, "title", patch.title);
  appendUpdate(assignments, values, "description", patch.description);
  appendUpdate(
    assignments,
    values,
    "ceiling_price_minor",
    patch.ceilingPriceMinor,
  );
  appendUpdate(
    assignments,
    values,
    "minimum_decrement_minor",
    patch.minimumDecrementMinor,
  );
  appendUpdate(assignments, values, "currency_code", patch.currencyCode);
  appendUpdate(assignments, values, "starts_at", patch.startsAt);
  appendUpdate(assignments, values, "ends_at", patch.endsAt);
  appendUpdate(assignments, values, "status", updated.status);
  appendUpdate(assignments, values, "updated_at", updatedAt);
  values.push(auctionId, user.id, auction.updatedAt);

  const results = await environment.DB.batch([
    environment.DB
      .prepare(
        `UPDATE auctions
         SET ${assignments.join(", ")}
         WHERE id = ?
           AND requester_user_id = ?
           AND status IN ('draft', 'scheduled')
           AND julianday(starts_at) > julianday('now')
           AND updated_at = ?`,
      )
      .bind(...values),
    createConditionalAuditStatement(environment.DB, {
      auctionId,
      user,
      action: "auction.updated",
      details: { fields: Object.keys(patch) },
      timestamp: updatedAt,
    }),
  ]);

  if (results[0].meta.changes !== 1) {
    throw auctionNotEditable();
  }

  await synchronizeAuctionRoom(environment, auctionId);
  return toSummary(updated);
}

export async function cancelAuction(
  environment: Env["Bindings"],
  user: AuthenticatedUser,
  auctionId: string,
): Promise<AuctionSummary> {
  const auction = await findAuction(environment.DB, auctionId);
  assertOwnerCanManage(user, auction);
  assertEditable(auction);

  const updatedAt = nextUpdatedAt(auction.updatedAt);
  const results = await environment.DB.batch([
    environment.DB
      .prepare(
        `UPDATE auctions
         SET status = 'cancelled', updated_at = ?
         WHERE id = ?
           AND requester_user_id = ?
           AND status IN ('draft', 'scheduled')
           AND julianday(starts_at) > julianday('now')
           AND updated_at = ?`,
      )
      .bind(updatedAt, auctionId, user.id, auction.updatedAt),
    createConditionalAuditStatement(environment.DB, {
      auctionId,
      user,
      action: "auction.cancelled",
      details: { previousStatus: auction.status },
      timestamp: updatedAt,
    }),
  ]);

  if (results[0].meta.changes !== 1) {
    throw auctionNotEditable();
  }

  await synchronizeAuctionRoom(environment, auctionId);
  return toSummary({ ...auction, status: "cancelled", updatedAt });
}

export async function joinAuction(
  environment: Env["Bindings"],
  user: AuthenticatedUser,
  auctionId: string,
): Promise<JoinAuctionResult> {
  if (user.role !== "supplier") {
    throw forbidden();
  }

  const auction = await findAuction(environment.DB, auctionId);
  if (auction.requesterCompanyId === user.companyId) {
    throw forbidden();
  }
  const existing = await findParticipant(environment.DB, auctionId, user.companyId);
  if (existing) {
    return {
      auctionId,
      anonymousNumber: existing.anonymousNumber,
      alreadyParticipating: true,
    };
  }

  if (
    (auction.status !== "open" && auction.status !== "scheduled") ||
    Date.parse(auction.endsAt) <= Date.now()
  ) {
    throw new AuctionServiceError(
      409,
      "AUCTION_NOT_JOINABLE",
      "La licitación no está disponible para inscripción",
    );
  }

  const joinedAt = new Date().toISOString();
  const result = await environment.DB
    .prepare(
      `INSERT INTO auction_participants
        (auction_id, supplier_company_id, anonymous_number, joined_at)
       SELECT ?, ?, COALESCE(MAX(anonymous_number), 0) + 1, ?
       FROM auction_participants
       WHERE auction_id = ?
         AND EXISTS (
           SELECT 1
           FROM auctions
           WHERE id = ?
             AND status IN ('open', 'scheduled')
             AND julianday(ends_at) > julianday(?)
         )
       ON CONFLICT (auction_id, supplier_company_id) DO NOTHING`,
    )
    .bind(auctionId, user.companyId, joinedAt, auctionId, auctionId, joinedAt)
    .run();

  const participant = await findParticipant(
    environment.DB,
    auctionId,
    user.companyId,
  );
  if (participant) {
    return {
      auctionId,
      anonymousNumber: participant.anonymousNumber,
      alreadyParticipating: result.meta.changes === 0,
    };
  }

  throw new AuctionServiceError(
    409,
    "AUCTION_NOT_JOINABLE",
    "La licitación no está disponible para inscripción",
  );
}

async function findAuction(
  database: D1Database,
  auctionId: string,
): Promise<AuctionRecord> {
  const auction = await database
    .prepare(`${auctionSelect()} WHERE id = ? LIMIT 1`)
    .bind(auctionId)
    .first<AuctionRecord>();

  if (!auction) {
    throw new AuctionServiceError(
      404,
      "AUCTION_NOT_FOUND",
      "No se encontró la licitación solicitada",
    );
  }

  return auction;
}

async function findParticipant(
  database: D1Database,
  auctionId: string,
  supplierCompanyId: string,
): Promise<AuctionParticipant | null> {
  return database
    .prepare(
      `SELECT anonymous_number AS anonymousNumber, joined_at AS joinedAt
       FROM auction_participants
       WHERE auction_id = ? AND supplier_company_id = ?
       LIMIT 1`,
    )
    .bind(auctionId, supplierCompanyId)
    .first<AuctionParticipant>();
}

function auctionSelect(): string {
  return `SELECT
    id,
    requester_company_id AS requesterCompanyId,
    requester_user_id AS requesterUserId,
    title,
    description,
    ceiling_price_minor AS ceilingPriceMinor,
    minimum_decrement_minor AS minimumDecrementMinor,
    currency_code AS currencyCode,
    starts_at AS startsAt,
    ends_at AS endsAt,
    status,
    current_lowest_offer_minor AS currentLowestOfferMinor,
    created_at AS createdAt,
    updated_at AS updatedAt
   FROM auctions`;
}

async function assertCanViewAuction(
  database: D1Database,
  user: AuthenticatedUser,
  auction: AuctionRecord,
): Promise<void> {
  if (
    (user.role === "requester" &&
      user.companyId !== auction.requesterCompanyId) ||
    (user.role === "supplier" &&
      auction.status !== "open" &&
      auction.status !== "scheduled" &&
      (auction.status !== "closed" ||
        !(await findParticipant(database, auction.id, user.companyId)))
    )
  ) {
    throw forbidden();
  }
}

function assertOwnerCanManage(
  user: AuthenticatedUser,
  auction: AuctionRecord,
): void {
  if (
    user.role !== "requester" ||
    user.id !== auction.requesterUserId ||
    user.companyId !== auction.requesterCompanyId
  ) {
    throw forbidden();
  }
}

function assertEditable(auction: AuctionRecord): void {
  if (
    (auction.status !== "draft" && auction.status !== "scheduled") ||
    Date.parse(auction.startsAt) <= Date.now()
  ) {
    throw auctionNotEditable();
  }
}

function toSummary(auction: AuctionRecord): AuctionSummary {
  return {
    id: auction.id,
    title: auction.title,
    description: auction.description,
    ceilingPriceMinor: auction.ceilingPriceMinor,
    minimumDecrementMinor: auction.minimumDecrementMinor,
    currencyCode: auction.currencyCode,
    startsAt: auction.startsAt,
    endsAt: auction.endsAt,
    status: auction.status,
    currentLowestOfferMinor: auction.currentLowestOfferMinor,
  };
}

function appendUpdate(
  assignments: string[],
  values: Array<string | number>,
  column: string,
  value: string | number | undefined,
): void {
  if (value !== undefined) {
    assignments.push(`${column} = ?`);
    values.push(value);
  }
}

function nextUpdatedAt(previous: string): string {
  const previousTimestamp = Date.parse(previous);
  const timestamp = Number.isFinite(previousTimestamp)
    ? Math.max(Date.now(), previousTimestamp + 1)
    : Date.now();
  return new Date(timestamp).toISOString();
}

function createAuditStatement(
  database: D1Database,
  input: {
    auctionId: string;
    user: AuthenticatedUser;
    action: string;
    details: Record<string, unknown>;
    timestamp: string;
  },
): D1PreparedStatement {
  return database
    .prepare(
      `INSERT INTO audit_logs
        (id, auction_id, actor_user_id, actor_company_id, action, details_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      input.auctionId,
      input.user.id,
      input.user.companyId,
      input.action,
      JSON.stringify(input.details),
      input.timestamp,
    );
}

function createConditionalAuditStatement(
  database: D1Database,
  input: {
    auctionId: string;
    user: AuthenticatedUser;
    action: string;
    details: Record<string, unknown>;
    timestamp: string;
  },
): D1PreparedStatement {
  return database
    .prepare(
      `INSERT INTO audit_logs
        (id, auction_id, actor_user_id, actor_company_id, action, details_json, created_at)
       SELECT ?, ?, ?, ?, ?, ?, ?
       WHERE changes() = 1
         AND EXISTS (
         SELECT 1 FROM auctions WHERE id = ? AND updated_at = ?
       )`,
    )
    .bind(
      crypto.randomUUID(),
      input.auctionId,
      input.user.id,
      input.user.companyId,
      input.action,
      JSON.stringify(input.details),
      input.timestamp,
      input.auctionId,
      input.timestamp,
    );
}

function forbidden(): AuctionServiceError {
  return new AuctionServiceError(
    403,
    "FORBIDDEN",
    "No tienes permisos para acceder a esta licitación",
  );
}

function auctionNotEditable(): AuctionServiceError {
  return new AuctionServiceError(
    409,
    "AUCTION_NOT_EDITABLE",
    "La licitación ya no puede modificarse ni cancelarse",
  );
}
