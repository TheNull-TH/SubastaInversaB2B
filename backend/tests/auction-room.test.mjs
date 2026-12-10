import assert from "node:assert/strict";
import { test } from "node:test";
import { AuctionRoom } from "../src/durable-objects/auction-room.ts";

const auctionId = "10000000-0000-4000-8000-000000000001";
const firstSupplier = {
  userId: "20000000-0000-4000-8000-000000000001",
  companyId: "30000000-0000-4000-8000-000000000001",
  anonymousNumber: 1,
};
const secondSupplier = {
  userId: "20000000-0000-4000-8000-000000000002",
  companyId: "30000000-0000-4000-8000-000000000002",
  anonymousNumber: 2,
};

test("accepted bids persist before updating room state and broadcasting anonymously", async () => {
  const { room, database, state } = createRoom();
  const firstSocket = addSocket(state, firstSupplier);
  const secondSocket = addSocket(state, secondSupplier);

  await room.webSocketMessage(firstSocket, JSON.stringify({
    type: "BID",
    amountMinor: 99_000,
  }));

  assert.equal(database.bids.length, 1);
  assert.equal(database.bids[0].bidderUserId, firstSupplier.userId);
  assert.equal(database.bids[0].supplierCompanyId, firstSupplier.companyId);
  assert.equal(database.auction.currentLowestOfferMinor, 99_000);
  assert.equal(state.roomState.currentLowestOfferMinor, 99_000);
  assert.equal(state.roomState.bidSequence, 1);
  assert.deepEqual(firstSocket.messages[0], {
    type: "BID_ACCEPTED",
    amountMinor: 99_000,
    anonymousNumber: 1,
    sequence: 1,
  });
  assert.deepEqual(secondSocket.messages[0], firstSocket.messages[0]);
  assert.equal("supplierCompanyId" in firstSocket.messages[0], false);
});

test("bids may reduce more than the minimum and need not be decrement multiples", async () => {
  for (const amountMinor of [950, 900, 925, 800]) {
    const { room, database, state } = createRoom({
      currentLowestOfferMinor: 1_000,
      bidSequence: 1,
      ceilingPriceMinor: 1_000,
      minimumDecrementMinor: 50,
    });
    const socket = addSocket(state, firstSupplier);

    await room.webSocketMessage(
      socket,
      JSON.stringify({ type: "BID", amountMinor }),
    );

    assert.equal(database.bids.length, 1, `${amountMinor} should be accepted`);
    assert.equal(database.auction.currentLowestOfferMinor, amountMinor);
    assert.equal(state.roomState.currentLowestOfferMinor, amountMinor);
    assert.equal(socket.messages[0].type, "BID_ACCEPTED");
  }
});

test("bids below the required reduction and bids that do not decrease are rejected", async () => {
  for (const amountMinor of [980, 1_000, 1_001]) {
    const { room, database, state } = createRoom({
      currentLowestOfferMinor: 1_000,
      bidSequence: 1,
      ceilingPriceMinor: 1_000,
      minimumDecrementMinor: 50,
    });
    const socket = addSocket(state, firstSupplier);

    await room.webSocketMessage(
      socket,
      JSON.stringify({ type: "BID", amountMinor }),
    );

    assert.equal(database.bids.length, 0, `${amountMinor} should be rejected`);
    assert.equal(database.auction.currentLowestOfferMinor, 1_000);
    assert.equal(state.roomState.currentLowestOfferMinor, 1_000);
    assert.deepEqual(socket.messages, [
      { type: "BID_REJECTED", reason: "La oferta no cumple el decremento mínimo." },
    ]);
  }
});

test("invalid and insufficiently decreased bids do not alter D1 or room state", async () => {
  const { room, database, state } = createRoom({
    currentLowestOfferMinor: 95_000,
    bidSequence: 1,
  });
  const socket = addSocket(state, firstSupplier);

  await room.webSocketMessage(
    socket,
    JSON.stringify({ type: "BID", amountMinor: 94_500 }),
  );
  await room.webSocketMessage(
    socket,
    JSON.stringify({
      type: "BID",
      amountMinor: 90_000,
      supplierCompanyId: secondSupplier.companyId,
    }),
  );

  assert.equal(database.bids.length, 0);
  assert.equal(database.auction.currentLowestOfferMinor, 95_000);
  assert.equal(state.roomState.currentLowestOfferMinor, 95_000);
  assert.equal(state.roomState.bidSequence, 1);
  assert.deepEqual(socket.messages, [
    { type: "BID_REJECTED", reason: "La oferta no cumple el decremento mínimo." },
    { type: "BID_REJECTED", reason: "El mensaje de oferta no es válido." },
  ]);
});

test("simultaneous bids are serialized and only the qualifying bid is accepted", async () => {
  const { room, database, state } = createRoom({
    currentLowestOfferMinor: 100_000,
    bidSequence: 1,
  });
  const firstSocket = addSocket(state, firstSupplier);
  const secondSocket = addSocket(state, secondSupplier);
  const bid = JSON.stringify({ type: "BID", amountMinor: 99_000 });

  await Promise.all([
    room.webSocketMessage(firstSocket, bid),
    room.webSocketMessage(secondSocket, bid),
  ]);

  assert.equal(database.bids.length, 1);
  assert.equal(state.roomState.bidSequence, 2);
  assert.equal(state.roomState.currentLowestOfferMinor, 99_000);
  assert.equal(
    [...firstSocket.messages, ...secondSocket.messages].filter(
      (message) => message.type === "BID_ACCEPTED",
    ).length,
    2,
  );
});

test("room initialization schedules its close alarm without connected WebSockets", async () => {
  const { room, state, database } = createRoom();

  const response = await synchronizeRoom(room);

  assert.equal(response.status, 204);
  assert.equal(state.sockets.length, 0);
  assert.equal(state.alarmAt, Date.parse(database.auction.endsAt));
});

test("a scheduled auction opens at its start alarm and then schedules its close", async () => {
  const startsAt = new Date(Date.now() + 50).toISOString();
  const endsAt = new Date(Date.now() + 60_000).toISOString();
  const { room, state, database } = createRoom({
    status: "scheduled",
    startsAt,
    endsAt,
  });

  await synchronizeRoom(room);
  assert.equal(state.alarmAt, Date.parse(startsAt));

  await new Promise((resolve) => setTimeout(resolve, 75));
  await room.alarm();

  assert.equal(database.auction.status, "open");
  assert.equal(state.roomState.status, "open");
  assert.equal(state.alarmAt, Date.parse(endsAt));
});

test("a valid bid inside the anti-sniping window extends D1, room state, and alarm", async () => {
  const oldEndsAt = new Date(Date.now() + 10_000).toISOString();
  const { room, database, state } = createRoom({ endsAt: oldEndsAt });
  const socket = addSocket(state, firstSupplier);
  await synchronizeRoom(room);

  await room.webSocketMessage(
    socket,
    JSON.stringify({ type: "BID", amountMinor: 99_000 }),
  );

  const expectedEndsAt = new Date(Date.parse(oldEndsAt) + 15_000).toISOString();
  assert.equal(database.auction.endsAt, expectedEndsAt);
  assert.equal(state.roomState.endsAt, expectedEndsAt);
  assert.equal(state.alarmAt, Date.parse(expectedEndsAt));
  assert.deepEqual(socket.messages.map((message) => message.type), [
    "AUCTION_EXTENDED",
    "BID_ACCEPTED",
  ]);
  assert.equal(socket.messages[0].endsAt, expectedEndsAt);
});

test("rejected bids do not extend the close time or reschedule the alarm", async () => {
  const oldEndsAt = new Date(Date.now() + 10_000).toISOString();
  const { room, database, state } = createRoom({
    currentLowestOfferMinor: 95_000,
    bidSequence: 1,
    endsAt: oldEndsAt,
  });
  const socket = addSocket(state, firstSupplier);
  await synchronizeRoom(room);

  await room.webSocketMessage(
    socket,
    JSON.stringify({ type: "BID", amountMinor: 94_500 }),
  );

  assert.equal(database.auction.endsAt, oldEndsAt);
  assert.equal(state.roomState.endsAt, oldEndsAt);
  assert.equal(state.alarmAt, Date.parse(oldEndsAt));
  assert.deepEqual(socket.messages, [
    { type: "BID_REJECTED", reason: "La oferta no cumple el decremento mínimo." },
  ]);
});

test("an alarm for an earlier end time reschedules instead of closing an extended auction", async () => {
  const oldEndsAt = new Date(Date.now() + 2_000).toISOString();
  const { room, database, state } = createRoom({ endsAt: oldEndsAt });
  await synchronizeRoom(room);
  const extendedEndsAt = new Date(Date.parse(oldEndsAt) + 15_000).toISOString();
  database.auction.endsAt = extendedEndsAt;

  await room.alarm();

  assert.equal(database.auction.status, "open");
  assert.equal(database.results.size, 0);
  assert.equal(state.roomState.endsAt, extendedEndsAt);
  assert.equal(state.alarmAt, Date.parse(extendedEndsAt));
});

test("the close alarm persists an awarded result and broadcasts no supplier identity", async () => {
  const endsAt = new Date(Date.now() - 1_000).toISOString();
  const { room, database, state } = createRoom({ endsAt });
  database.bids.push({
    id: "40000000-0000-4000-8000-000000000001",
    auctionId,
    supplierCompanyId: firstSupplier.companyId,
    bidderUserId: firstSupplier.userId,
    bidSequence: 1,
    amountMinor: 90_000,
    currencyCode: "PEN",
    createdAt: new Date(Date.now() - 30_000).toISOString(),
  });
  database.auction.currentLowestOfferMinor = 90_000;
  database.auction.bidSequence = 1;
  const socket = addSocket(state, firstSupplier);
  await synchronizeRoom(room);

  await room.alarm();

  assert.equal(database.auction.status, "closed");
  assert.equal(database.results.size, 1);
  const storedResult = database.results.get(auctionId);
  assert.equal(storedResult.resultStatus, "awarded");
  assert.equal(storedResult.winningBidId, database.bids[0].id);
  assert.equal(storedResult.winnerCompanyId, firstSupplier.companyId);
  assert.equal(storedResult.finalPriceMinor, 90_000);
  assert.equal(storedResult.savingsMinor, 10_000);
  assert.deepEqual(socket.messages.at(-1), {
    type: "AUCTION_CLOSED",
    resultStatus: "awarded",
    finalPriceMinor: 90_000,
    savingsMinor: 10_000,
  });
  assert.equal("winnerCompanyId" in socket.messages.at(-1), false);
  assert.equal(state.alarmAt, null);
});

test("the close alarm records no_bids and is idempotent", async () => {
  const endsAt = new Date(Date.now() - 1_000).toISOString();
  const { room, database } = createRoom({ endsAt });
  await synchronizeRoom(room);

  await room.alarm();
  await room.alarm();

  assert.equal(database.auction.status, "closed");
  assert.equal(database.results.size, 1);
  assert.equal(database.results.get(auctionId).resultStatus, "no_bids");
  assert.equal(database.results.get(auctionId).finalPriceMinor, null);
});

test("the alarm leaves an auction open and retries if result persistence fails", async () => {
  const endsAt = new Date(Date.now() - 1_000).toISOString();
  const { room, database, state } = createRoom({ endsAt });
  database.failResultInsert = true;
  await synchronizeRoom(room);

  const loggedErrors = [];
  const originalConsoleError = console.error;
  console.error = (...values) => loggedErrors.push(values);
  try {
    await room.alarm();
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(database.auction.status, "open");
  assert.equal(database.results.size, 0);
  assert.equal(state.roomState.status, "open");
  assert.ok(state.alarmAt > Date.now());
  assert.ok(loggedErrors.some(([message]) => message === "Auction close alarm failed"));
});

async function synchronizeRoom(room) {
  return room.fetch(
    new Request(`https://auction-room.internal/internal/sync/${auctionId}`, {
      method: "POST",
    }),
  );
}

function createRoom({
  currentLowestOfferMinor = null,
  bidSequence = 0,
  ceilingPriceMinor = 100_000,
  minimumDecrementMinor = 1_000,
  status = "open",
  startsAt = new Date(Date.now() - 60_000).toISOString(),
  endsAt = new Date(Date.now() + 3_600_000).toISOString(),
} = {}) {
  const database = new FakeDatabase({
    currentLowestOfferMinor,
    bidSequence,
    ceilingPriceMinor,
    minimumDecrementMinor,
    status,
    startsAt,
    endsAt,
  });
  const state = new FakeDurableObjectState();
  const room = new AuctionRoom(state, { DB: database });
  return { room, database, state };
}

function addSocket(state, supplier) {
  const socket = new FakeWebSocket();
  socket.serializeAttachment({
    auctionId,
    userId: supplier.userId,
    supplierCompanyId: supplier.companyId,
    anonymousNumber: supplier.anonymousNumber,
  });
  state.acceptWebSocket(socket);
  return socket;
}

class FakeDurableObjectState {
  roomState = null;
  sockets = [];
  alarmAt = null;
  id = { name: auctionId };
  storage = {
    getAlarm: async () => this.alarmAt,
    setAlarm: async (time) => {
      this.alarmAt = time instanceof Date ? time.getTime() : time;
    },
    deleteAlarm: async () => {
      this.alarmAt = null;
    },
    sql: {
      exec: (query, ...values) => {
        if (query.includes("CREATE TABLE")) {
          return new FakeCursor([], 0);
        }
        if (query.includes("FROM auction_room_state")) {
          return new FakeCursor(this.roomState ? [{ ...this.roomState }] : [], 0);
        }
        if (query.includes("INSERT INTO auction_room_state")) {
          const [
            id,
            status,
            startsAt,
            endsAt,
            ceilingPriceMinor,
            minimumDecrementMinor,
            currencyCode,
            currentLowestOfferMinor,
            bidSequence,
          ] = values;
          this.roomState = {
            auctionId: id,
            status,
            startsAt,
            endsAt,
            ceilingPriceMinor,
            minimumDecrementMinor,
            currencyCode,
            currentLowestOfferMinor,
            bidSequence,
          };
          return new FakeCursor([], 1);
        }
        if (query.includes("UPDATE auction_room_state")) {
          const [
            status,
            startsAt,
            endsAt,
            ceilingPriceMinor,
            minimumDecrementMinor,
            currencyCode,
            currentLowestOfferMinor,
            bidSequence,
            id,
          ] = values;
          if (this.roomState?.auctionId === id) {
            Object.assign(this.roomState, {
              status,
              startsAt,
              endsAt,
              ceilingPriceMinor,
              minimumDecrementMinor,
              currencyCode,
              currentLowestOfferMinor,
              bidSequence,
            });
            return new FakeCursor([], 1);
          }
          return new FakeCursor([], 0);
        }
        throw new Error("Unexpected Durable Object SQL statement");
      },
    },
  };

  acceptWebSocket(socket) {
    this.sockets.push(socket);
  }

  getWebSockets() {
    return this.sockets;
  }
}

class FakeWebSocket {
  attachment = null;
  messages = [];

  serializeAttachment(attachment) {
    this.attachment = structuredClone(attachment);
  }

  deserializeAttachment() {
    return structuredClone(this.attachment);
  }

  send(message) {
    this.messages.push(JSON.parse(message));
  }

  close() {}
}

class FakeDatabase {
  lastChanges = 0;
  bids = [];
  results = new Map();
  failResultInsert = false;

  constructor({
    currentLowestOfferMinor,
    bidSequence,
    ceilingPriceMinor,
    minimumDecrementMinor,
    status,
    startsAt,
    endsAt,
  }) {
    const now = Date.now();
    this.auction = {
      auctionId,
      status,
      startsAt,
      endsAt,
      ceilingPriceMinor,
      minimumDecrementMinor,
      currencyCode: "PEN",
      currentLowestOfferMinor,
      bidSequence,
    };
  }

  prepare(sql) {
    return new FakeStatement(this, sql);
  }

  async batch(statements) {
    const results = [];
    const previousAuction = { ...this.auction };
    const previousResults = new Map(this.results);
    const previousBids = [...this.bids];
    try {
      for (const statement of statements) {
        const statementResult = await statement.run();
        this.lastChanges = statementResult.meta.changes;
        results.push(statementResult);
      }
    } catch (error) {
      this.auction = previousAuction;
      this.results = previousResults;
      this.bids = previousBids;
      throw error;
    }
    return results;
  }

  async first(sql, values) {
    if (sql.includes("FROM auctions AS a")) {
      const [companyId, requestedAuctionId] = values;
      if (requestedAuctionId !== auctionId) {
        return null;
      }
      const participant = [firstSupplier, secondSupplier].find(
        (supplier) => supplier.companyId === companyId,
      );
      return {
        ...this.auction,
        anonymousNumber: participant?.anonymousNumber ?? null,
      };
    }

    if (sql.includes("FROM bids")) {
      return [...this.bids]
        .sort(
          (left, right) =>
            left.amountMinor - right.amountMinor ||
            left.bidSequence - right.bidSequence,
        )[0] ?? null;
    }

    if (sql.includes("FROM auction_results")) {
      return this.results.get(values[0]) ?? null;
    }

    throw new Error("Unexpected D1 query");
  }

  async run(sql, values) {
    if (sql.includes("INSERT OR IGNORE INTO auction_results")) {
      if (this.failResultInsert) {
        throw new Error("Simulated auction result persistence failure");
      }
      const [
        id,
        requestedAuctionId,
        winningBidId,
        winnerCompanyId,
        finalPriceMinor,
        savingsMinor,
        closedAt,
        resultStatus,
        conditionAuctionId,
        expectedEndsAt,
        now,
      ] = values;
      if (
        conditionAuctionId !== auctionId ||
        this.auction.status !== "open" && this.auction.status !== "scheduled" ||
        this.auction.endsAt !== expectedEndsAt ||
        Date.parse(this.auction.endsAt) > Date.parse(now)
      ) {
        return result(0);
      }
      if (this.results.has(requestedAuctionId)) {
        return result(0);
      }
      this.results.set(requestedAuctionId, {
        id,
        auctionId: requestedAuctionId,
        winningBidId,
        winnerCompanyId,
        finalPriceMinor,
        savingsMinor,
        closedAt,
        resultStatus,
      });
      return result(1);
    }

    if (sql.includes("SET status = 'open'")) {
      const [updatedAt, requestedAuctionId, startsAt, endsAt, startCheck, endCheck] =
        values;
      if (
        requestedAuctionId !== auctionId ||
        this.auction.status !== "scheduled" ||
        this.auction.startsAt !== startsAt ||
        this.auction.endsAt !== endsAt ||
        Date.parse(this.auction.startsAt) > Date.parse(startCheck) ||
        Date.parse(this.auction.endsAt) <= Date.parse(endCheck)
      ) {
        return result(0);
      }
      this.auction.status = "open";
      this.auction.updatedAt = updatedAt;
      return result(1);
    }

    if (sql.includes("SET status = 'closed'")) {
      const [updatedAt, requestedAuctionId, expectedEndsAt, now, resultAuctionId] =
        values;
      if (
        requestedAuctionId !== auctionId ||
        resultAuctionId !== auctionId ||
        (this.auction.status !== "open" && this.auction.status !== "scheduled") ||
        this.auction.endsAt !== expectedEndsAt ||
        Date.parse(this.auction.endsAt) > Date.parse(now) ||
        !this.results.has(auctionId)
      ) {
        return result(0);
      }
      this.auction.status = "closed";
      this.auction.updatedAt = updatedAt;
      return result(1);
    }

    if (sql.includes("UPDATE auctions")) {
      const [
        amountMinor,
        endsAt,
        ,
        requestedAuctionId,
        expectedEndsAt,
        startsCheck,
        endsCheck,
      ] = values;
      const now = Date.now();
      if (
        requestedAuctionId !== auctionId ||
        this.auction.status !== "open" ||
        this.auction.endsAt !== expectedEndsAt ||
        Date.parse(this.auction.startsAt) > Date.parse(startsCheck) ||
        Date.parse(this.auction.endsAt) <= Date.parse(endsCheck) ||
        now < Date.parse(this.auction.startsAt) ||
        now >= Date.parse(this.auction.endsAt)
      ) {
        return result(0);
      }
      this.auction.currentLowestOfferMinor = amountMinor;
      this.auction.endsAt = endsAt;
      return result(1);
    }

    if (sql.includes("INSERT INTO bids")) {
      if (this.lastChanges !== 1) {
        return result(0);
      }
      const [
        id,
        requestedAuctionId,
        supplierCompanyId,
        bidderUserId,
        bidSequence,
        amountMinor,
        currencyCode,
        createdAt,
      ] = values;
      this.bids.push({
        id,
        auctionId: requestedAuctionId,
        supplierCompanyId,
        bidderUserId,
        bidSequence,
        amountMinor,
        currencyCode,
        createdAt,
      });
      this.auction.bidSequence = bidSequence;
      return result(1);
    }

    throw new Error("Unexpected D1 statement");
  }
}

class FakeStatement {
  constructor(database, sql, values = []) {
    this.database = database;
    this.sql = sql;
    this.values = values;
  }

  bind(...values) {
    return new FakeStatement(this.database, this.sql, values);
  }

  first() {
    return this.database.first(this.sql, this.values);
  }

  run() {
    return this.database.run(this.sql, this.values);
  }
}

class FakeCursor {
  constructor(rows, rowsWritten) {
    this.rows = rows;
    this.rowsWritten = rowsWritten;
  }

  toArray() {
    return this.rows;
  }
}

function result(changes) {
  return { success: true, meta: { changes } };
}
