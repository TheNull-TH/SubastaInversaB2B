import assert from "node:assert/strict";
import { test } from "node:test";
import { authenticateAuctionSocket } from "../src/services/auction-socket-auth.service.ts";
import { issueAccessToken } from "../src/services/jwt.service.ts";

const user = {
  id: "c359a288-9e55-4136-bd77-2bda6eb383c4",
  companyId: "a8c0f7d8-bec7-45fd-b7bc-2b820957bcab",
  fullName: "Supplier User",
  email: "supplier@example.test",
  role: "supplier",
  companyName: "Supplier Company",
  isActive: 1,
};

test("WebSocket auth accepts the browser subprotocol token and reloads identity from D1", async () => {
  const environment = createEnvironment(user);
  const token = await issueAccessToken(user, environment);
  const request = new Request("https://api.example.test/api/auctions/room/ws", {
    headers: {
      "Sec-WebSocket-Protocol": `auction.v1, ${token}`,
    },
  });

  assert.deepEqual(await authenticateAuctionSocket(request, environment), {
    id: user.id,
    companyId: user.companyId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    companyName: user.companyName,
  });
});

test("WebSocket auth ignores URL tokens and rejects stale user roles", async () => {
  const environment = createEnvironment({ ...user, role: "requester" });
  const token = await issueAccessToken(user, environment);
  const queryTokenRequest = new Request(
    `https://api.example.test/api/auctions/room/ws?token=${token}`,
  );
  const staleRoleRequest = new Request("https://api.example.test/api/auctions/room/ws", {
    headers: {
      "Sec-WebSocket-Protocol": `auction.v1, ${token}`,
    },
  });

  assert.equal(await authenticateAuctionSocket(queryTokenRequest, environment), null);
  assert.equal(await authenticateAuctionSocket(staleRoleRequest, environment), null);
});

function createEnvironment(storedUser) {
  return {
    DB: {
      prepare(sql) {
        assert.match(sql, /FROM users AS u/);
        return {
          bind(id) {
            return {
              async first() {
                return storedUser?.id === id
                  ? {
                      id: storedUser.id,
                      companyId: storedUser.companyId,
                      fullName: storedUser.fullName,
                      email: storedUser.email,
                      role: storedUser.role,
                      isActive: storedUser.isActive,
                      companyName: storedUser.companyName,
                    }
                  : null;
              },
            };
          },
        };
      },
    },
    JWT_SECRET: "auction-socket-test-secret-with-at-least-32-bytes",
    JWT_ISSUER: "subastas-inversas-b2b",
    JWT_AUDIENCE: "subastas-inversas-api",
  };
}
