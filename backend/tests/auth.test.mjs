import assert from "node:assert/strict";
import { before, test } from "node:test";
import { Hono } from "hono";
import authRoutes from "../src/routes/auth.routes.ts";
import { requireAuth } from "../src/middleware/auth.middleware.ts";
import { requireRole } from "../src/middleware/role.middleware.ts";
import { issueAccessToken } from "../src/services/jwt.service.ts";
import { hashPassword, verifyPassword } from "../src/services/password.service.ts";
import { verifyTurnstile } from "../src/services/turnstile.service.ts";
import { AuthConfigurationError } from "../src/services/auth.errors.ts";

const TEST_PASSWORD = "Local-Test-Password#2026";
const TEST_SECRET = "test-only-secret-with-at-least-32-bytes";
const TEST_ISSUER = "subastas-inversas-b2b";
const TEST_AUDIENCE = "subastas-inversas-api";
const FIXTURE_USER_ID = "bcbfa47f-d9f1-426a-bde0-86b4a4b958fd";
const FIXTURE_COMPANY_ID = "f31f82df-475f-414d-88b6-79de45df3276";
let fixtureHash;

before(async (context) => {
  const startedAt = performance.now();
  fixtureHash = await hashPassword(TEST_PASSWORD);
  context.diagnostic(
    `PBKDF2 hash generation (5000 iterations, Node local): ${(performance.now() - startedAt).toFixed(1)} ms; this is not a Workers CPU measurement.`,
  );
});

test("PBKDF2 stores the configured format and verifies without plaintext storage", async () => {
  assert.match(fixtureHash, /^pbkdf2\$sha256\$5000\$/);
  assert.equal(await verifyPassword(TEST_PASSWORD, fixtureHash), true);
  assert.equal(await verifyPassword("Wrong-Local-Password#2026", fixtureHash), false);
  assert.equal(await verifyPassword(TEST_PASSWORD, "sha256$invalid"), false);
  assert.equal(
    await verifyPassword(
      TEST_PASSWORD,
      "pbkdf2$sha256$10001$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    ),
    false,
  );
  assert.equal(
    await verifyPassword(
      TEST_PASSWORD,
      "pbkdf2$sha256$20000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    ),
    false,
  );
  assert.equal(
    await verifyPassword(
      TEST_PASSWORD,
      "pbkdf2$sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    ),
    false,
  );
  assert.equal(
    await verifyPassword(
      TEST_PASSWORD,
      "pbkdf2$sha256$600000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    ),
    false,
  );
  const secondHash = await hashPassword(TEST_PASSWORD);
  assert.notEqual(fixtureHash.split("$")[3], secondHash.split("$")[3]);
});

test("register creates a company, user and audit event without returning the password hash", async () => {
  const database = new FakeDatabase();
  const app = createTestApp(makeEnvironment(database));
  const response = await app.request("/api/auth/register", jsonRequest(registerInput()));
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.success, true);
  assert.equal(body.data.user.email, "new@supplier.example");
  assert.equal(body.data.accessToken, undefined);
  assert.equal("passwordHash" in body.data.user, false);
  assert.equal(database.companies.size, 1);
  assert.equal(database.users.size, 1);
  assert.equal(database.auditLogs[0].action, "auth.user_registered");
  assert.match([...database.users.values()][0].passwordHash, /^pbkdf2\$sha256\$5000\$/);
});

test("requesters can register with a matching company type", async () => {
  const database = new FakeDatabase();
  const app = createTestApp(makeEnvironment(database));
  const response = await app.request(
    "/api/auth/register",
    jsonRequest(registerInput({
      businessName: "New Requester Ltd",
      taxId: "NEW-REQUESTER-001",
      companyType: "requester",
      email: "new@requester.example",
      role: "requester",
    })),
  );
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.data.user.role, "requester");
  assert.equal(database.companies.size, 1);
});

test("registration reports missing fields without creating an account", async () => {
  const database = new FakeDatabase();
  const app = createTestApp(makeEnvironment(database));
  const requiredFields = [
    "businessName",
    "taxId",
    "companyType",
    "fullName",
    "email",
    "password",
    "role",
  ];

  for (const field of requiredFields) {
    const input = registerInput();
    delete input[field];
    const response = await app.request(
      "/api/auth/register",
      jsonRequest(input),
    );
    const body = await response.json();

    assert.equal(response.status, 400, `${field} should be required`);
    assert.ok(
      body.error.details.some((detail) => detail.field === field),
      `the response should identify ${field}`,
    );
  }
  assert.equal(database.users.size, 0);
});

test("registration reports password policy errors without echoing the password", async () => {
  const app = createTestApp(makeEnvironment(new FakeDatabase()));
  const password = "short";
  const response = await app.request(
    "/api/auth/register",
    jsonRequest(registerInput({ password })),
  );
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.details[0].field, "password");
  assert.match(body.error.details[0].message, /12 y 128 caracteres/);
  assert.equal(JSON.stringify(body).includes(password), false);
});

test("duplicate email is rejected case-insensitively", async () => {
  const database = seededDatabase();
  const app = createTestApp(makeEnvironment(database));
  const response = await app.request(
    "/api/auth/register",
    jsonRequest(registerInput({ email: "  SUPPLIER@EXAMPLE.TEST " })),
  );

  assert.equal(response.status, 409);
  assert.equal((await response.json()).error.code, "ACCOUNT_ALREADY_EXISTS");
  assert.equal(database.users.size, 1);
});

test("a newly registered account can log in", async () => {
  const database = new FakeDatabase();
  const app = createTestApp(makeEnvironment(database));
  const input = registerInput();
  const registration = await app.request(
    "/api/auth/register",
    jsonRequest(input),
  );
  assert.equal(registration.status, 201);

  const response = await app.request(
    "/api/auth/login",
    jsonRequest({ email: input.email, password: input.password }),
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.data.user.email, input.email);
  assert.equal(typeof body.data.accessToken, "string");
});

test("public registration rejects the admin role", async () => {
  const database = new FakeDatabase();
  const app = createTestApp(makeEnvironment(database));
  const response = await app.request(
    "/api/auth/register",
    jsonRequest(registerInput({ role: "admin", companyType: "both" })),
  );

  assert.equal(response.status, 400);
  assert.equal(database.users.size, 0);
});

test("registration rejects an incompatible company type and role", async () => {
  const app = createTestApp(makeEnvironment(new FakeDatabase()));
  const response = await app.request(
    "/api/auth/register",
    jsonRequest(registerInput({ role: "requester", companyType: "supplier" })),
  );

  assert.equal(response.status, 400);
});

test("login rejects a wrong password with a generic credentials error", async () => {
  const app = createTestApp(makeEnvironment(seededDatabase()));
  const response = await app.request(
    "/api/auth/login",
    jsonRequest({ email: "SUPPLIER@EXAMPLE.TEST", password: "Wrong-Local-Password#2026" }),
  );

  assert.equal(response.status, 401);
  assert.deepEqual((await response.json()).error, {
    code: "INVALID_CREDENTIALS",
    message: "Correo electrónico o contraseña incorrectos",
  });
});

test("unknown and known users receive the same generic login error", async () => {
  const app = createTestApp(makeEnvironment(seededDatabase()));
  const knownResponse = await app.request(
    "/api/auth/login",
    jsonRequest({ email: "supplier@example.test", password: "Wrong-Local-Password#2026" }),
  );
  const unknownResponse = await app.request(
    "/api/auth/login",
    jsonRequest({ email: "missing@example.test", password: "Wrong-Local-Password#2026" }),
  );

  assert.equal(knownResponse.status, 401);
  assert.equal(unknownResponse.status, 401);
  assert.deepEqual(await unknownResponse.json(), await knownResponse.json());
});

test("login rejects inactive accounts with the same generic credentials error", async () => {
  const app = createTestApp(makeEnvironment(seededDatabase({ isActive: 0 })));
  const response = await app.request(
    "/api/auth/login",
    jsonRequest({ email: "supplier@example.test", password: TEST_PASSWORD }),
  );

  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, "INVALID_CREDENTIALS");
});

test("login succeeds using the database role and returns an access token", async () => {
  const app = createTestApp(makeEnvironment(seededDatabase()));
  const response = await app.request(
    "/api/auth/login",
    jsonRequest({
      email: "SUPPLIER@EXAMPLE.TEST",
      password: TEST_PASSWORD,
      role: "admin",
    }),
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.data.tokenType, "Bearer");
  assert.equal(body.data.expiresIn, 1800);
  assert.equal(body.data.user.role, "supplier");
  assert.equal("passwordHash" in body.data.user, false);
  assert.equal(typeof body.data.accessToken, "string");
});

test("weak JWT secrets are rejected", async () => {
  const environment = makeEnvironment(new FakeDatabase(), {
    JWT_SECRET: "too-short",
  });

  await assert.rejects(
    issueAccessToken(identity(), environment),
    AuthConfigurationError,
  );
});

test("a valid JWT reaches the profile endpoint and reloads the user from D1", async () => {
  const database = seededDatabase();
  const environment = makeEnvironment(database);
  const token = await issueAccessToken(identity(), environment);
  const app = createTestApp(environment);
  const response = await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.data.user.id, FIXTURE_USER_ID);
  assert.equal(body.data.user.companyName, "Fixture Supplier Ltd");
  assert.equal("passwordHash" in body.data.user, false);
});

test("a modified JWT is rejected", async () => {
  const environment = makeEnvironment(seededDatabase());
  const token = await issueAccessToken(identity(), environment);
  const app = createTestApp(environment);
  const response = await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}x` },
  });

  assert.equal(response.status, 401);
});

test("an expired JWT is rejected", async () => {
  const environment = makeEnvironment(seededDatabase());
  const now = Math.floor(Date.now() / 1_000);
  const token = await signToken(
    {
      sub: FIXTURE_USER_ID,
      companyId: FIXTURE_COMPANY_ID,
      role: "supplier",
      iss: TEST_ISSUER,
      aud: TEST_AUDIENCE,
      iat: now - 1_900,
      exp: now - 100,
    },
    TEST_SECRET,
  );
  const app = createTestApp(environment);
  const response = await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });

  assert.equal(response.status, 401);
});

test("an inactive user cannot use an otherwise valid JWT", async () => {
  const database = seededDatabase({ isActive: 0 });
  const environment = makeEnvironment(database);
  const token = await issueAccessToken(identity(), environment);
  const app = createTestApp(environment);
  const response = await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });

  assert.equal(response.status, 401);
});

test("protected routes reject requests without a token", async () => {
  const app = createTestApp(makeEnvironment(seededDatabase()));
  const response = await app.request("/test/protected");

  assert.equal(response.status, 401);
});

test("protected routes reject malformed and unsigned tokens", async () => {
  const app = createTestApp(makeEnvironment(seededDatabase()));
  const unsignedToken = `${base64Url(JSON.stringify({ alg: "none", typ: "JWT" }))}.${base64Url("{}")}.`;
  const response = await app.request("/test/protected", {
    headers: { Authorization: `Bearer ${unsignedToken}` },
  });

  assert.equal(response.status, 401);
});

test("an authenticated user without the required role receives 403", async () => {
  const environment = makeEnvironment(seededDatabase());
  const token = await issueAccessToken(identity(), environment);
  const app = createTestApp(environment);
  const response = await app.request("/test/requester-only", {
    headers: { Authorization: `Bearer ${token}` },
  });

  assert.equal(response.status, 403);
});

test("a token role that differs from D1 is rejected", async () => {
  const environment = makeEnvironment(seededDatabase());
  const token = await signToken(
    {
      sub: FIXTURE_USER_ID,
      companyId: FIXTURE_COMPANY_ID,
      role: "requester",
      iss: TEST_ISSUER,
      aud: TEST_AUDIENCE,
      iat: Math.floor(Date.now() / 1_000),
      exp: Math.floor(Date.now() / 1_000) + 1_800,
    },
    TEST_SECRET,
  );
  const app = createTestApp(environment);
  const response = await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });

  assert.equal(response.status, 401);
});

test("a token with a different issuer is rejected", async () => {
  const environment = makeEnvironment(seededDatabase());
  const now = Math.floor(Date.now() / 1_000);
  const token = await signToken(
    {
      sub: FIXTURE_USER_ID,
      companyId: FIXTURE_COMPANY_ID,
      role: "supplier",
      iss: "unexpected-issuer",
      aud: TEST_AUDIENCE,
      iat: now,
      exp: now + 1_800,
    },
    TEST_SECRET,
  );
  const app = createTestApp(environment);
  const response = await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });

  assert.equal(response.status, 401);
});

test("Turnstile may be disabled without a secret", async () => {
  assert.equal(
    await verifyTurnstile(null, makeEnvironment(new FakeDatabase())),
    true,
  );
});

test("registration and login work when Turnstile is disabled without a secret", async () => {
  const database = new FakeDatabase();
  const environment = makeEnvironment(database, {
    TURNSTILE_ENABLED: "false",
  });
  const app = createTestApp(environment);
  const input = registerInput();

  const registration = await app.request(
    "/api/auth/register",
    jsonRequest(input),
  );
  assert.equal(registration.status, 201);

  const login = await app.request(
    "/api/auth/login",
    jsonRequest({ email: input.email, password: input.password }),
  );
  assert.equal(login.status, 200);
  assert.equal(typeof (await login.json()).data.accessToken, "string");
});

test("Turnstile rejects an invalid token when enabled", async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    Response.json({ success: false }, { status: 200 });

  try {
    const environment = makeEnvironment(new FakeDatabase(), {
      TURNSTILE_ENABLED: "true",
      TURNSTILE_SECRET_KEY: "test-only-turnstile-secret",
    });
    const app = createTestApp(environment);
    const response = await app.request(
      "/api/auth/register",
      jsonRequest(registerInput({ turnstileToken: "invalid-token" })),
    );

    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "TURNSTILE_VERIFICATION_FAILED");
  } finally {
    globalThis.fetch = previousFetch;
  }
});

function createTestApp(environment) {
  const app = new Hono();
  app.route("/api/auth", authRoutes);
  app.get("/test/protected", requireAuth, (context) =>
    context.json({ success: true }),
  );
  app.get(
    "/test/requester-only",
    requireAuth,
    requireRole("requester"),
    (context) => context.json({ success: true }),
  );
  return {
    request: (path, init) => app.request(path, init, environment),
  };
}

function makeEnvironment(database, overrides = {}) {
  return {
    DB: database,
    JWT_SECRET: TEST_SECRET,
    JWT_ISSUER: TEST_ISSUER,
    JWT_AUDIENCE: TEST_AUDIENCE,
    TURNSTILE_ENABLED: "false",
    ...overrides,
  };
}

function seededDatabase({ isActive = 1 } = {}) {
  const database = new FakeDatabase();
  database.seedUser({
    id: FIXTURE_USER_ID,
    companyId: FIXTURE_COMPANY_ID,
    businessName: "Fixture Supplier Ltd",
    taxId: "TEST-001",
    fullName: "Test Supplier",
    email: "supplier@example.test",
    passwordHash: fixtureHash,
    role: "supplier",
    isActive,
  });
  return database;
}

function identity() {
  return {
    id: FIXTURE_USER_ID,
    companyId: FIXTURE_COMPANY_ID,
    role: "supplier",
  };
}

function registerInput(overrides = {}) {
  return {
    businessName: "New Supplier Ltd",
    taxId: "NEW-TAX-001",
    companyType: "supplier",
    fullName: "New Supplier",
    email: "new@supplier.example",
    password: TEST_PASSWORD,
    role: "supplier",
    turnstileToken: null,
    ...overrides,
  };
}

function jsonRequest(body) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

async function signToken(claims, secret) {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(JSON.stringify(claims));
  const signingInput = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signingInput),
  );
  return `${signingInput}.${base64Url(new Uint8Array(signature))}`;
}

function base64Url(value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

class FakeDatabase {
  companies = new Map();
  users = new Map();
  auditLogs = [];

  prepare(sql) {
    return new FakeStatement(this, sql);
  }

  async batch(statements) {
    const previousCompanies = new Map(this.companies);
    const previousUsers = new Map(this.users);
    const previousAuditLogs = [...this.auditLogs];

    try {
      for (const statement of statements) {
        await statement.run();
      }
    } catch (error) {
      this.companies = previousCompanies;
      this.users = previousUsers;
      this.auditLogs = previousAuditLogs;
      throw error;
    }

    return statements.map(() => ({ success: true }));
  }

  seedUser(user) {
    this.companies.set(user.companyId, {
      id: user.companyId,
      businessName: user.businessName,
      taxId: user.taxId,
    });
    this.users.set(user.email.toLowerCase(), {
      ...user,
      companyName: user.businessName,
    });
  }

  async first(sql, values) {
    if (sql.includes("email_exists")) {
      return {
        email_exists: this.users.has(values[0].toLowerCase()) ? 1 : 0,
        tax_id_exists: [...this.companies.values()].some(
          (company) => company.taxId === values[1],
        )
          ? 1
          : 0,
      };
    }

    if (sql.includes("WHERE u.email = ?")) {
      const user = this.users.get(values[0].toLowerCase());
      return user ? this.toAuthRow(user) : null;
    }

    if (sql.includes("WHERE u.id = ?")) {
      const user = [...this.users.values()].find((candidate) => candidate.id === values[0]);
      return user ? this.toAuthRow(user) : null;
    }

    throw new Error("Unexpected test query");
  }

  async run(sql, values) {
    if (sql.includes("INSERT INTO companies")) {
      const [id, businessName, taxId, companyType, createdAt] = values;
      if ([...this.companies.values()].some((company) => company.taxId === taxId)) {
        throw new Error("UNIQUE constraint failed: companies.tax_id");
      }
      this.companies.set(id, { id, businessName, taxId, companyType, createdAt });
      return { success: true };
    }

    if (sql.includes("INSERT INTO users")) {
      const [id, companyId, fullName, email, passwordHash, role, createdAt] = values;
      if (this.users.has(email.toLowerCase())) {
        throw new Error("UNIQUE constraint failed: users.email");
      }
      this.users.set(email.toLowerCase(), {
        id,
        companyId,
        fullName,
        email,
        passwordHash,
        role,
        isActive: 1,
        companyName: this.companies.get(companyId).businessName,
        createdAt,
      });
      return { success: true };
    }

    if (sql.includes("INSERT INTO audit_logs")) {
      const [id, actorUserId, actorCompanyId, action, detailsJson, createdAt] = values;
      this.auditLogs.push({
        id,
        actorUserId,
        actorCompanyId,
        action,
        detailsJson,
        createdAt,
      });
      return { success: true };
    }

    throw new Error("Unexpected test statement");
  }

  toAuthRow(user) {
    return {
      id: user.id,
      companyId: user.companyId,
      fullName: user.fullName,
      email: user.email,
      passwordHash: user.passwordHash,
      role: user.role,
      isActive: user.isActive,
      companyName: user.companyName,
    };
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
