import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import auctionRoutes from "../src/routes/auctions.routes.ts";
import { issueAccessToken } from "../src/services/jwt.service.ts";

const JWT_SECRET = "test-auction-secret-with-more-than-32-bytes";
const JWT_ISSUER = "subastas-inversas-b2b";
const JWT_AUDIENCE = "subastas-inversas-api";

const requester = {
  id: "c359a288-9e55-4136-bd77-2bda6eb383c4",
  companyId: "a8c0f7d8-bec7-45fd-b7bc-2b820957bcab",
  fullName: "Request Owner",
  email: "requester@example.test",
  role: "requester",
  companyName: "Requester Company",
};
const otherRequester = {
  ...requester,
  id: "ecb22c10-9b37-4874-ac53-f2a8b548bb6b",
  companyId: "21fdd7db-953a-409f-9f2d-c88c22f3d54e",
  email: "other@example.test",
  companyName: "Other Company",
};
const sameCompanyRequester = {
  ...requester,
  id: "0ac1a3b2-0e22-4ae3-8f2f-83d279e32b4c",
  email: "colleague@example.test",
};
const supplier = {
  ...requester,
  id: "3eb40ec1-390e-4580-bb98-a64c42c7eec7",
  companyId: "9f7829c9-a68b-42ba-a94e-0b453516e67c",
  email: "supplier@example.test",
  role: "supplier",
  companyName: "Supplier Company",
};
const secondSupplier = {
  ...supplier,
  id: "d69e9a1f-84d0-468c-95f5-55d0a6e488d5",
  companyId: "41e5ba19-cb20-4b54-a967-f633276ade92",
  email: "supplier2@example.test",
  companyName: "Second Supplier",
};
const thirdSupplier = {
  ...supplier,
  id: "f4b39b74-4d4a-41f0-8b64-b9a12a8f3c6d",
  companyId: "79e7d44f-3e4c-44db-b022-11e7bfb51234",
  email: "supplier3@example.test",
  companyName: "Third Supplier",
};
const administrator = {
  ...requester,
  id: "8a8076bc-f944-42b8-9485-93e0f25fdd22",
  companyId: "52f76f2e-185a-48ef-a3a1-cf8ba6e19de7",
  email: "admin@example.test",
  role: "admin",
  companyName: "Admin Company",
};

test("requesters can create scheduled auctions with minor-unit values and default PEN", async () => {
  const context = await createContext();
  const response = await context.request(
    "/api/auctions",
    jsonRequest(createInput()),
    requester,
  );
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.data.auction.status, "scheduled");
  assert.equal(body.data.auction.currencyCode, "PEN");
  assert.equal(body.data.auction.ceilingPriceMinor, 250_000);
  assert.equal(context.database.auctions.size, 1);
  assert.equal(context.database.auditLogs[0].action, "auction.created");
  assert.equal(context.roomSyncs.length, 1);
  assert.equal("requesterCompanyId" in body.data.auction, false);
  assert.equal("requesterUserId" in body.data.auction, false);
});

test("auctions whose start time has passed are created as open", async () => {
  const context = await createContext();
  const input = createInput({
    startsAt: new Date(Date.now() - 60_000).toISOString(),
    endsAt: new Date(Date.now() + 60_000).toISOString(),
  });
  const response = await context.request(
    "/api/auctions",
    jsonRequest(input),
    requester,
  );

  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.auction.status, "open");
});

test("invalid amounts, dates and client-supplied owner IDs are rejected", async () => {
  const context = await createContext();
  const invalidBodies = [
    createInput({ ceilingPriceMinor: 0 }),
    createInput({ minimumDecrementMinor: 1.5 }),
    createInput({ endsAt: createInput().startsAt }),
    createInput({ requesterCompanyId: otherRequester.companyId }),
  ];

  for (const body of invalidBodies) {
    const response = await context.request(
      "/api/auctions",
      jsonRequest(body),
      requester,
    );
    assert.equal(response.status, 400);
  }
  assert.equal(context.database.auctions.size, 0);
});

test("requesters see their company auctions, suppliers see only available states, admins see all", async () => {
  const context = await createContext();
  context.database.seedAuction({ requester, id: "10000000-0000-4000-8000-000000000001" });
  context.database.seedAuction({ requester, id: "10000000-0000-4000-8000-000000000002", status: "scheduled" });
  context.database.seedAuction({ requester, id: "10000000-0000-4000-8000-000000000003", status: "closed" });
  context.database.seedAuction({ requester: otherRequester, id: "20000000-0000-4000-8000-000000000001" });

  const requesterResponse = await context.request("/api/auctions", {}, requester);
  const requesterAuctions = (await requesterResponse.json()).data.auctions;
  assert.equal(requesterAuctions.length, 3);
  assert.ok(requesterAuctions.every((auction) => !("requesterCompanyId" in auction)));

  const supplierResponse = await context.request("/api/auctions", {}, supplier);
  const supplierAuctions = (await supplierResponse.json()).data.auctions;
  assert.equal(supplierAuctions.length, 3);
  assert.ok(supplierAuctions.every((auction) => ["open", "scheduled"].includes(auction.status)));

  const adminResponse = await context.request("/api/auctions", {}, administrator);
  assert.equal((await adminResponse.json()).data.auctions.length, 4);
});

test("auction detail applies role-based access without exposing participants", async () => {
  const context = await createContext();
  const id = "30000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "open" });
  context.database.participants.set(`${id}:${supplier.companyId}`, {
    auctionId: id,
    supplierCompanyId: supplier.companyId,
    anonymousNumber: 1,
    joinedAt: new Date().toISOString(),
  });

  const supplierResponse = await context.request(`/api/auctions/${id}`, {}, supplier);
  const body = await supplierResponse.json();
  assert.equal(supplierResponse.status, 200);
  assert.equal("participants" in body.data.auction, false);
  assert.equal("supplierCompanyId" in body.data.auction, false);

  const otherRequesterResponse = await context.request(
    `/api/auctions/${id}`,
    {},
    otherRequester,
  );
  assert.equal(otherRequesterResponse.status, 403);

  const missingResponse = await context.request(
    "/api/auctions/30000000-0000-4000-8000-000000000099",
    {},
    requester,
  );
  assert.equal(missingResponse.status, 404);
});

test("bid history is anonymous and only participating suppliers can read it", async () => {
  const context = await createContext();
  const id = "31000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "open" });
  context.database.participants.set(`${id}:${supplier.companyId}`, {
    auctionId: id,
    supplierCompanyId: supplier.companyId,
    anonymousNumber: 1,
    joinedAt: new Date().toISOString(),
  });
  context.database.participants.set(`${id}:${secondSupplier.companyId}`, {
    auctionId: id,
    supplierCompanyId: secondSupplier.companyId,
    anonymousNumber: 2,
    joinedAt: new Date().toISOString(),
  });
  context.database.bids.push(
    {
      auctionId: id,
      supplierCompanyId: supplier.companyId,
      bidSequence: 1,
      amountMinor: 90_000,
      currencyCode: "PEN",
      createdAt: new Date().toISOString(),
    },
    {
      auctionId: id,
      supplierCompanyId: secondSupplier.companyId,
      bidSequence: 2,
      amountMinor: 89_000,
      currencyCode: "PEN",
      createdAt: new Date().toISOString(),
    },
  );

  const supplierResponse = await context.request(
    `/api/auctions/${id}/bids`,
    {},
    supplier,
  );
  const supplierBody = await supplierResponse.json();
  assert.equal(supplierResponse.status, 200);
  assert.deepEqual(
    supplierBody.data.bids.map(({ anonymousNumber, isOwn }) => ({
      anonymousNumber,
      isOwn,
    })),
    [
      { anonymousNumber: 1, isOwn: true },
      { anonymousNumber: 2, isOwn: false },
    ],
  );
  assert.equal("supplierCompanyId" in supplierBody.data.bids[0], false);
  assert.equal("bidderUserId" in supplierBody.data.bids[0], false);

  const ownerResponse = await context.request(
    `/api/auctions/${id}/bids`,
    {},
    requester,
  );
  const ownerBids = (await ownerResponse.json()).data.bids;
  assert.equal(ownerResponse.status, 200);
  assert.equal(ownerBids[0].anonymousNumber, 1);
  assert.equal("isOwn" in ownerBids[0], false);

  const nonParticipantResponse = await context.request(
    `/api/auctions/${id}/bids`,
    {},
    thirdSupplier,
  );
  assert.equal(nonParticipantResponse.status, 403);
});

test("closed results reveal the winner company only to the auction owner", async () => {
  const context = await createContext();
  const id = "32000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "closed" });
  context.database.participants.set(`${id}:${supplier.companyId}`, {
    auctionId: id,
    supplierCompanyId: supplier.companyId,
    anonymousNumber: 1,
    joinedAt: new Date().toISOString(),
  });
  context.database.results.set(id, {
    resultStatus: "awarded",
    finalPriceMinor: 90_000,
    savingsMinor: 10_000,
    closedAt: new Date().toISOString(),
    winnerCompanyId: supplier.companyId,
  });

  const supplierResponse = await context.request(
    `/api/auctions/${id}/results`,
    {},
    supplier,
  );
  const supplierResult = (await supplierResponse.json()).data.result;
  assert.equal(supplierResponse.status, 200);
  assert.equal(supplierResult.winnerAnonymousNumber, 1);
  assert.equal(supplierResult.isWinner, true);
  assert.equal("winnerCompanyId" in supplierResult, false);
  assert.equal("winnerCompanyName" in supplierResult, false);

  const requesterResponse = await context.request(
    `/api/auctions/${id}/results`,
    {},
    requester,
  );
  assert.equal(requesterResponse.status, 200, await requesterResponse.clone().text());
  const requesterResult = (await requesterResponse.json()).data.result;
  assert.equal(requesterResult.finalPriceMinor, 90_000);
  assert.equal(requesterResult.winnerCompanyName, supplier.companyName);
  assert.equal("isWinner" in requesterResult, false);
  assert.equal("winnerCompanyId" in requesterResult, false);

  const colleagueResponse = await context.request(
    `/api/auctions/${id}/results`,
    {},
    sameCompanyRequester,
  );
  assert.equal(colleagueResponse.status, 200, await colleagueResponse.clone().text());
  const colleagueResult = (await colleagueResponse.json()).data.result;
  assert.equal("winnerCompanyName" in colleagueResult, false);

  const administratorResponse = await context.request(
    `/api/auctions/${id}/results`,
    {},
    administrator,
  );
  const administratorResult = (await administratorResponse.json()).data.result;
  assert.equal(administratorResponse.status, 200);
  assert.equal("winnerCompanyName" in administratorResult, false);

  const otherRequesterResponse = await context.request(
    `/api/auctions/${id}/results`,
    {},
    otherRequester,
  );
  assert.equal(otherRequesterResponse.status, 403);
});

test("no-bids results do not include a winner company", async () => {
  const context = await createContext();
  const id = "33000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "closed" });
  context.database.results.set(id, {
    resultStatus: "no_bids",
    finalPriceMinor: null,
    savingsMinor: null,
    closedAt: new Date().toISOString(),
    winnerCompanyId: null,
  });

  const response = await context.request(
    `/api/auctions/${id}/results`,
    {},
    requester,
  );
  const result = (await response.json()).data.result;

  assert.equal(response.status, 200);
  assert.equal(result.resultStatus, "no_bids");
  assert.equal(result.winnerAnonymousNumber, null);
  assert.equal(result.winnerCompanyName, null);
});

test("suppliers can only list awarded auctions won by their authenticated company", async () => {
  const context = await createContext();
  const ownAuctionId = "34000000-0000-4000-8000-000000000001";
  const otherAuctionId = "34000000-0000-4000-8000-000000000002";
  context.database.seedAuction({ requester, id: ownAuctionId, status: "closed" });
  context.database.seedAuction({ requester, id: otherAuctionId, status: "closed" });
  context.database.results.set(ownAuctionId, {
    resultStatus: "awarded",
    finalPriceMinor: 82_500,
    savingsMinor: 17_500,
    closedAt: "2026-04-04T12:00:00.000Z",
    winnerCompanyId: supplier.companyId,
  });
  context.database.results.set(otherAuctionId, {
    resultStatus: "awarded",
    finalPriceMinor: 75_000,
    savingsMinor: 25_000,
    closedAt: "2026-04-05T12:00:00.000Z",
    winnerCompanyId: secondSupplier.companyId,
  });

  const supplierResponse = await context.request(
    `/api/auctions/won?companyId=${encodeURIComponent(secondSupplier.companyId)}`,
    {},
    supplier,
  );
  const supplierAuctions = (await supplierResponse.json()).data.auctions;
  assert.equal(supplierResponse.status, 200);
  assert.deepEqual(supplierAuctions.map((auction) => auction.id), [ownAuctionId]);
  assert.equal(supplierAuctions[0].winningOfferMinor, 82_500);
  assert.equal(supplierAuctions[0].closedAt, "2026-04-04T12:00:00.000Z");
  assert.equal("winnerCompanyId" in supplierAuctions[0], false);

  const requesterResponse = await context.request(
    "/api/auctions/won",
    {},
    requester,
  );
  assert.equal(requesterResponse.status, 403);
  const administratorResponse = await context.request(
    "/api/auctions/won",
    {},
    administrator,
  );
  assert.equal(administratorResponse.status, 403);
});

test("suppliers with no wins receive an empty winning-auctions list", async () => {
  const context = await createContext();
  const response = await context.request("/api/auctions/won", {}, supplier);

  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data.auctions, []);
});

test("only the requester owner can update a scheduled auction", async () => {
  const context = await createContext();
  const id = "40000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "scheduled" });
  const input = { title: "Updated title", minimumDecrementMinor: 1_000 };

  const response = await context.request(
    `/api/auctions/${id}`,
    jsonRequest(input, "PATCH"),
    requester,
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.data.auction.title, input.title);
  assert.equal(body.data.auction.minimumDecrementMinor, input.minimumDecrementMinor);
  assert.equal(context.database.auditLogs.at(-1).action, "auction.updated");
  assert.equal(context.roomSyncs.length, 1);

  const nonOwnerResponse = await context.request(
    `/api/auctions/${id}`,
    jsonRequest({ title: "Not allowed" }, "PATCH"),
    otherRequester,
  );
  assert.equal(nonOwnerResponse.status, 403);
});

test("open auctions cannot be modified, and administrators cannot modify auctions", async () => {
  const context = await createContext();
  const id = "50000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "open" });

  const ownerResponse = await context.request(
    `/api/auctions/${id}`,
    jsonRequest({ title: "No longer editable" }, "PATCH"),
    requester,
  );
  assert.equal(ownerResponse.status, 409);

  const adminResponse = await context.request(
    `/api/auctions/${id}`,
    jsonRequest({ title: "Admin edit" }, "PATCH"),
    administrator,
  );
  assert.equal(adminResponse.status, 403);
});

test("scheduled auctions cannot be changed after their start time", async () => {
  const context = await createContext();
  const id = "55000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "scheduled" });
  context.database.auctions.get(id).startsAt = new Date(
    Date.now() - 1_000,
  ).toISOString();

  const response = await context.request(
    `/api/auctions/${id}`,
    jsonRequest({ title: "Too late to edit" }, "PATCH"),
    requester,
  );

  assert.equal(response.status, 409);
  assert.equal(context.database.auctions.get(id).title, "Existing auction");
  assert.equal(context.database.auditLogs.length, 0);
});

test("requester owners can cancel draft or scheduled auctions only", async () => {
  const context = await createContext();
  const id = "60000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "scheduled" });

  const response = await context.request(
    `/api/auctions/${id}/cancel`,
    { method: "POST" },
    requester,
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.auction.status, "cancelled");
  assert.equal(context.database.auditLogs.at(-1).action, "auction.cancelled");
  assert.equal(context.roomSyncs.length, 1);

  const secondResponse = await context.request(
    `/api/auctions/${id}/cancel`,
    { method: "POST" },
    requester,
  );
  assert.equal(secondResponse.status, 409);
});

test("suppliers receive sequential anonymous numbers and duplicate joins are idempotent", async () => {
  const context = await createContext();
  const id = "70000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "open" });

  const firstResponse = await context.request(
    `/api/auctions/${id}/join`,
    { method: "POST" },
    supplier,
  );
  const first = await firstResponse.json();
  assert.equal(firstResponse.status, 201);
  assert.equal(first.data.participation.anonymousNumber, 1);
  assert.equal(first.data.participation.alreadyParticipating, false);

  const duplicateResponse = await context.request(
    `/api/auctions/${id}/join`,
    { method: "POST" },
    supplier,
  );
  const duplicate = await duplicateResponse.json();
  assert.equal(duplicateResponse.status, 200);
  assert.equal(duplicate.data.participation.anonymousNumber, 1);
  assert.equal(duplicate.data.participation.alreadyParticipating, true);

  const secondResponse = await context.request(
    `/api/auctions/${id}/join`,
    { method: "POST" },
    secondSupplier,
  );
  assert.equal(
    (await secondResponse.json()).data.participation.anonymousNumber,
    2,
  );
});

test("suppliers cannot join closed auctions or act without the supplier role", async () => {
  const context = await createContext();
  const id = "80000000-0000-4000-8000-000000000001";
  context.database.seedAuction({ requester, id, status: "closed" });

  const closedResponse = await context.request(
    `/api/auctions/${id}/join`,
    { method: "POST" },
    supplier,
  );
  assert.equal(closedResponse.status, 409);

  const requesterResponse = await context.request(
    `/api/auctions/${id}/join`,
    { method: "POST" },
    requester,
  );
  assert.equal(requesterResponse.status, 403);

  const unauthenticatedResponse = await context.app.request(
    "/api/auctions",
    {},
    context.environment,
  );
  assert.equal(unauthenticatedResponse.status, 401);
});

async function createContext() {
  const database = new FakeDatabase();
  const roomSyncs = [];
  for (const user of [requester, otherRequester, sameCompanyRequester, supplier, secondSupplier, thirdSupplier, administrator]) {
    database.seedUser(user);
  }

  const environment = {
    DB: database,
    AUCTION_ROOM: {
      idFromName: (id) => id,
      get: () => ({
        async fetch(request) {
          roomSyncs.push(request.url);
          return new Response(null, { status: 204 });
        },
      }),
    },
    JWT_SECRET,
    JWT_ISSUER,
    JWT_AUDIENCE,
    TURNSTILE_ENABLED: "false",
  };
  const app = new Hono();
  app.route("/api/auctions", auctionRoutes);

  const tokens = new Map();
  for (const user of [requester, otherRequester, sameCompanyRequester, supplier, secondSupplier, thirdSupplier, administrator]) {
    tokens.set(user.id, await issueAccessToken(user, environment));
  }

  return {
    app,
    database,
    environment,
    roomSyncs,
    request(path, init = {}, user) {
      const headers = new Headers(init.headers);
      if (user) {
        headers.set("Authorization", `Bearer ${tokens.get(user.id)}`);
      }
      return app.request(
        path,
        { ...init, headers },
        environment,
      );
    },
  };
}

function createInput(overrides = {}) {
  return {
    title: "Office supply request",
    description: "Supply office equipment",
    ceilingPriceMinor: 250_000,
    minimumDecrementMinor: 500,
    startsAt: new Date(Date.now() + 60_000).toISOString(),
    endsAt: new Date(Date.now() + 3_600_000).toISOString(),
    ...overrides,
  };
}

function jsonRequest(body, method = "POST") {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

class FakeDatabase {
  users = new Map();
  auctions = new Map();
  participants = new Map();
  bids = [];
  results = new Map();
  auditLogs = [];

  prepare(sql) {
    return new FakeStatement(this, sql);
  }

  async batch(statements) {
    const previous = {
      auctions: new Map(this.auctions),
      participants: new Map(this.participants),
      auditLogs: [...this.auditLogs],
    };

    try {
      const results = [];
      for (const statement of statements) {
        const statementResult = await statement.run();
        results.push(statementResult);
        this.lastChanges = statementResult.meta.changes;
      }
      return results;
    } catch (error) {
      this.auctions = previous.auctions;
      this.participants = previous.participants;
      this.auditLogs = previous.auditLogs;
      throw error;
    }
  }

  seedUser(user) {
    this.users.set(user.id, { ...user, isActive: 1 });
  }

  seedAuction({ requester: owner, id, status = "open" }) {
    const now = new Date();
    this.auctions.set(id, {
      id,
      requesterCompanyId: owner.companyId,
      requesterUserId: owner.id,
      title: "Existing auction",
      description: "Existing description",
      ceilingPriceMinor: 100_000,
      minimumDecrementMinor: 1_000,
      currencyCode: "PEN",
      startsAt: new Date(now.getTime() + 60_000).toISOString(),
      endsAt: new Date(now.getTime() + 3_600_000).toISOString(),
      status,
      currentLowestOfferMinor: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  }

  async first(sql, values) {
    if (sql.includes("FROM users AS u")) {
      const user = this.users.get(values[0]);
      return user
        ? {
            id: user.id,
            companyId: user.companyId,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
            companyName: user.companyName,
          }
        : null;
    }

    if (sql.includes("FROM auction_participants")) {
      return this.participants.get(`${values[0]}:${values[1]}`) ?? null;
    }

    if (sql.includes("FROM auction_results AS r")) {
      const auctionId = values[values.length - 1];
      const result = this.results.get(auctionId);
      if (!result) {
        return null;
      }
      const winner = [...this.participants.values()].find(
        (participant) =>
          participant.auctionId === auctionId &&
          participant.supplierCompanyId === result.winnerCompanyId,
      );
      return {
        resultStatus: result.resultStatus,
        finalPriceMinor: result.finalPriceMinor,
        savingsMinor: result.savingsMinor,
        closedAt: result.closedAt,
        winnerAnonymousNumber: winner?.anonymousNumber ?? null,
        ...(sql.includes("AS winnerCompanyName")
          ? {
              winnerCompanyName:
                [supplier, secondSupplier, thirdSupplier].find(
                  (company) => company.companyId === result.winnerCompanyId,
                )?.companyName ?? null,
            }
          : {}),
        ...(sql.includes("AS isWinner")
          ? { isWinner: Number(values[0] === result.winnerCompanyId) }
          : {}),
      };
    }

    if (sql.includes("FROM auctions")) {
      return this.auctions.get(values[0]) ?? null;
    }

    throw new Error("Unexpected test query");
  }

  async all(sql, values) {
    if (sql.includes("FROM auction_results AS r")) {
      const results = [...this.results.entries()]
        .filter(([auctionId, auctionResult]) =>
          auctionResult.resultStatus === "awarded" &&
          auctionResult.winnerCompanyId === values[0] &&
          this.auctions.get(auctionId)?.status === "closed",
        )
        .map(([id, auctionResult]) => {
          const auction = this.auctions.get(id);
          return {
            id,
            title: auction.title,
            currencyCode: auction.currencyCode,
            winningOfferMinor: auctionResult.finalPriceMinor,
            closedAt: auctionResult.closedAt,
          };
        })
        .sort((left, right) => right.closedAt.localeCompare(left.closedAt));
      return { success: true, results, meta: { changes: 0 } };
    }

    if (sql.includes("FROM bids AS b")) {
      const isSupplier = sql.includes("AS isOwn");
      const auctionId = values[values.length - 1];
      return {
        success: true,
        results: this.bids
          .filter((bid) => bid.auctionId === auctionId)
          .sort((left, right) => left.bidSequence - right.bidSequence)
          .map((bid) => ({
            sequence: bid.bidSequence,
            amountMinor: bid.amountMinor,
            currencyCode: bid.currencyCode,
            createdAt: bid.createdAt,
            anonymousNumber:
              this.participants.get(
                `${auctionId}:${bid.supplierCompanyId}`,
              )?.anonymousNumber ?? null,
            ...(isSupplier
              ? { isOwn: Number(bid.supplierCompanyId === values[0]) }
              : {}),
          })),
        meta: { changes: 0 },
      };
    }

    let rows = [...this.auctions.values()];
    if (sql.includes("WHERE requester_company_id = ?")) {
      rows = rows.filter((auction) => auction.requesterCompanyId === values[0]);
    } else if (sql.includes("WHERE status IN ('open', 'scheduled')")) {
      rows = rows.filter(
        (auction) => auction.status === "open" || auction.status === "scheduled",
      );
    }

    return {
      success: true,
      results: rows,
      meta: { changes: 0 },
    };
  }

  async run(sql, values) {
    if (sql.includes("INSERT INTO auctions")) {
      const [
        id,
        requesterCompanyId,
        requesterUserId,
        title,
        description,
        ceilingPriceMinor,
        minimumDecrementMinor,
        currencyCode,
        startsAt,
        endsAt,
        status,
        createdAt,
        updatedAt,
      ] = values;
      this.auctions.set(id, {
        id,
        requesterCompanyId,
        requesterUserId,
        title,
        description,
        ceilingPriceMinor,
        minimumDecrementMinor,
        currencyCode,
        startsAt,
        endsAt,
        status,
        currentLowestOfferMinor: null,
        createdAt,
        updatedAt,
      });
      return result(1);
    }

    if (sql.includes("UPDATE auctions")) {
      return this.updateAuction(sql, values);
    }

    if (sql.includes("INSERT INTO auction_participants")) {
      return this.insertParticipant(values);
    }

    if (sql.includes("INSERT INTO audit_logs")) {
      return this.insertAudit(sql, values);
    }

    throw new Error("Unexpected test statement");
  }

  updateAuction(sql, values) {
    const auctionId = sql.includes("SET status = 'cancelled'")
      ? values[1]
      : values[values.length - 3];
    const userId = sql.includes("SET status = 'cancelled'")
      ? values[2]
      : values[values.length - 2];
    const previousUpdatedAt = values[values.length - 1];
    const auction = this.auctions.get(auctionId);

    if (
      !auction ||
      auction.requesterUserId !== userId ||
      auction.updatedAt !== previousUpdatedAt ||
      (auction.status !== "draft" && auction.status !== "scheduled") ||
      Date.parse(auction.startsAt) <= Date.now()
    ) {
      return result(0);
    }

    if (sql.includes("SET status = 'cancelled'")) {
      auction.status = "cancelled";
      auction.updatedAt = values[0];
      return result(1);
    }

    const setClause = sql.split("SET ")[1].split(" WHERE")[0];
    const columns = [...setClause.matchAll(/([a-z_]+)\s*=\s*\?/g)].map(
      (match) => match[1],
    );
    const fieldMap = {
      title: "title",
      description: "description",
      ceiling_price_minor: "ceilingPriceMinor",
      minimum_decrement_minor: "minimumDecrementMinor",
      currency_code: "currencyCode",
      starts_at: "startsAt",
      ends_at: "endsAt",
      status: "status",
      updated_at: "updatedAt",
    };
    columns.forEach((column, index) => {
      auction[fieldMap[column]] = values[index];
    });
    return result(1);
  }

  insertParticipant(values) {
    const [auctionId, supplierCompanyId, joinedAt] = values;
    const auction = this.auctions.get(auctionId);
    const existing = this.participants.get(`${auctionId}:${supplierCompanyId}`);
    if (existing) {
      return result(0);
    }
    if (
      !auction ||
      (auction.status !== "open" && auction.status !== "scheduled") ||
      Date.parse(auction.endsAt) <= Date.parse(joinedAt)
    ) {
      return result(0);
    }

    const currentNumbers = [...this.participants.values()]
      .filter((participant) => participant.auctionId === auctionId)
      .map((participant) => participant.anonymousNumber);
    const anonymousNumber = Math.max(0, ...currentNumbers) + 1;
    this.participants.set(`${auctionId}:${supplierCompanyId}`, {
      auctionId,
      supplierCompanyId,
      anonymousNumber,
      joinedAt,
    });
    return result(1);
  }

  insertAudit(sql, values) {
    if (sql.includes("SELECT ?")) {
      if (this.lastChanges !== 1) {
        return result(0);
      }

      const [id, auctionId, actorUserId, actorCompanyId, action, detailsJson, createdAt, checkId, checkTimestamp] = values;
      const auction = this.auctions.get(checkId);
      if (!auction || auction.updatedAt !== checkTimestamp) {
        return result(0);
      }
      this.auditLogs.push({ id, auctionId, actorUserId, actorCompanyId, action, detailsJson, createdAt });
      return result(1);
    }

    const [id, auctionId, actorUserId, actorCompanyId, action, detailsJson, createdAt] = values;
    this.auditLogs.push({ id, auctionId, actorUserId, actorCompanyId, action, detailsJson, createdAt });
    return result(1);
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

  all() {
    return this.database.all(this.sql, this.values);
  }

  run() {
    return this.database.run(this.sql, this.values);
  }
}

function result(changes) {
  return { success: true, meta: { changes } };
}
