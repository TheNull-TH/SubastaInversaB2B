# Backend local development

The backend runs Hono on Cloudflare Workers, with D1 for business records and
one SQLite Durable Object per auction. See the repository
[README](../README.md) for the full local startup sequence and frontend
integration.

The backend exposes these authentication endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer access token required)

Registration accepts only `requester` and `supplier`. `companyType` must match
the requested role or be `both`. Login uses the role and active state stored in
D1; the token is not trusted as the source of current authorization data. All
registration fields are required except `turnstileToken`, and passwords must
contain 12-128 characters. A `VALIDATION_ERROR` response includes safe
`error.details` entries identifying invalid fields without echoing submitted
values.

## Local configuration

Copy `.dev.vars.example` to `.dev.vars` and provide a random `JWT_SECRET` of at
least 32 bytes. Keep `.dev.vars` out of version control. The example contains no
real secret. `JWT_ISSUER` and `JWT_AUDIENCE` must remain
`subastas-inversas-b2b` and `subastas-inversas-api`.

For local work, set `TURNSTILE_ENABLED=false`. When enabled, set
`TURNSTILE_SECRET_KEY` only in `.dev.vars` locally or as a Wrangler secret in
the deployment environment. The API verifies submitted tokens using Cloudflare
Turnstile Siteverify and fails closed if verification fails or is unavailable.
Never put either secret in frontend code or committed configuration.

When configuring a remote environment in a later deployment phase, provision
secrets interactively with `npx wrangler secret put JWT_SECRET` and, when
Turnstile is enabled, `npx wrangler secret put TURNSTILE_SECRET_KEY`. These
commands are documented for future use and have not been run.

Run the API from the monorepo root with:

```powershell
npm run dev --workspace=backend
```

The example requests below use placeholders; replace them with values for your
local test account:

```powershell
curl.exe -X POST http://127.0.0.1:8787/api/auth/register `
  -H "Content-Type: application/json" `
  -d "{\"businessName\":\"Example Supplier\",\"taxId\":\"TEST-001\",\"companyType\":\"supplier\",\"fullName\":\"Test User\",\"email\":\"user@example.test\",\"password\":\"<12-or-more-characters>\",\"role\":\"supplier\",\"turnstileToken\":null}"

curl.exe -X POST http://127.0.0.1:8787/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"user@example.test\",\"password\":\"<same-password>\",\"turnstileToken\":null}"

curl.exe http://127.0.0.1:8787/api/auth/me `
  -H "Authorization: Bearer <access-token-from-login>"
```

## Cryptography and operational limits

Passwords use Web Crypto PBKDF2 with HMAC-SHA-256, 600,000 iterations, a
per-password 16-byte random salt, and a 256-bit derived key. Stored values use
the format `pbkdf2$sha256$600000$SALT_BASE64$HASH_BASE64`. The verifier rejects
malformed hashes and iteration counts outside its bounded verification range.
Passwords are never returned or written to logs.

Access tokens are signed and verified using Web Crypto HMAC-SHA-256 (JWT HS256).
Tokens last 30 minutes and validate signature, algorithm, issuer, audience,
subject, role, issue time, and expiration. Each authenticated request reloads
the user from D1 and checks that the account is active and the token's company
and role still match.

PBKDF2's 600,000 iterations are not reduced to fit a runtime limit. The local
Node test measured approximately 116 ms for one hash on this machine; that is
not a Cloudflare Workers CPU measurement. Workers Free has a 10 ms CPU limit per
request, so production compatibility is **not established** until the hash and
verification paths are measured in the actual remote Worker environment.

## Auction API and live rooms

Authenticated auction routes include:

- `GET /api/auctions` and `GET /api/auctions/:id`
- `POST /api/auctions`, `PATCH /api/auctions/:id`,
  `POST /api/auctions/:id/cancel` and `POST /api/auctions/:id/join`
- `GET /api/auctions/:id/bids` (anonymous numbers; `isOwn` is only included for
  the authenticated supplier)
- `GET /api/auctions/:id/results` (owner, administrator or participating
  supplier; no company identity is returned)
- `GET /api/auctions/:id/ws` for participating suppliers, authenticated with
  the `auction.v1` WebSocket subprotocol and a JWT subprotocol value

The Durable Object schedules the start alarm for scheduled auctions, then
reschedules for their end. Its close alarm persists the result before marking
the auction closed. The existing anti-sniping extension updates D1 and the
alarm only after a valid persisted bid.

`npm run db:migrate:local` applies migrations to the local D1 emulator only.
For the combined static-asset Worker, run `npm run build` at the repository
root before starting `npm run dev:backend`.

## Tests and remaining integration checks

Run:

```powershell
npm run typecheck --workspace=backend
npm test --workspace=backend
npx wrangler deploy --dry-run --config backend/wrangler.jsonc
```

Authentication tests use an in-memory D1 test double and mock Turnstile; they do
not create users in the configured D1 database. Auction route tests also use a
D1 test double. Remote validation still requires the real D1 database ID,
configured secrets, and a remote Worker measurement. No migration was needed
for the history/results endpoints because the existing schema already contains
the bids, participants, and results columns they use. No migration is needed
for case-insensitive email uniqueness:
`0001_initial_schema.sql` already declares `users.email` with `COLLATE NOCASE`
and `UNIQUE`. The initial migration is not changed by the authentication work.
