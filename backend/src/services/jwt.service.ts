import { getJwtConfiguration } from "../config/env.ts";
import {
  JWT_ACCESS_TOKEN_SECONDS,
} from "../config/auth.constants.ts";
import { JwtValidationError } from "./auth.errors.ts";
import { isUserRole, type AccessTokenClaims, type AuthenticatedUser } from "../types/auth.types.ts";
import type { Env } from "../types/env";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder("utf-8", { fatal: true });
const MAX_TOKEN_LENGTH = 8_192;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface JwtHeader {
  alg: string;
  typ: string;
}

export async function issueAccessToken(
  user: Pick<AuthenticatedUser, "id" | "companyId" | "role">,
  environment: Env["Bindings"],
): Promise<string> {
  const configuration = getJwtConfiguration(environment);
  const issuedAt = Math.floor(Date.now() / 1_000);
  const claims: AccessTokenClaims = {
    sub: user.id,
    companyId: user.companyId,
    role: user.role,
    iss: configuration.issuer,
    aud: configuration.audience,
    iat: issuedAt,
    exp: issuedAt + JWT_ACCESS_TOKEN_SECONDS,
  };
  const header = encodeJson({ alg: "HS256", typ: "JWT" });
  const payload = encodeJson(claims);
  const signingInput = `${header}.${payload}`;
  const key = await importHmacKey(configuration.secret, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, textEncoder.encode(signingInput));

  return `${signingInput}.${encodeBase64Url(new Uint8Array(signature))}`;
}

export async function verifyAccessToken(
  token: string,
  environment: Env["Bindings"],
): Promise<AccessTokenClaims> {
  if (token.length > MAX_TOKEN_LENGTH) {
    throw new JwtValidationError();
  }

  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => part.length === 0)) {
    throw new JwtValidationError();
  }

  const header = decodeJson<JwtHeader>(parts[0]);
  if (
    !isRecord(header) ||
    header.alg !== "HS256" ||
    header.typ !== "JWT"
  ) {
    throw new JwtValidationError();
  }

  const configuration = getJwtConfiguration(environment);
  const signature = decodeBase64Url(parts[2]);
  if (!signature) {
    throw new JwtValidationError();
  }

  const key = await importHmacKey(configuration.secret, ["verify"]);
  const validSignature = await crypto.subtle.verify(
    "HMAC",
    key,
    toArrayBuffer(signature),
    textEncoder.encode(`${parts[0]}.${parts[1]}`),
  );
  if (!validSignature) {
    throw new JwtValidationError();
  }

  const claims = decodeJson<AccessTokenClaims>(parts[1]);
  if (!isValidClaims(claims, configuration.issuer, configuration.audience)) {
    throw new JwtValidationError();
  }

  return claims;
}

function isValidClaims(
  value: unknown,
  issuer: string,
  audience: string,
): value is AccessTokenClaims {
  if (!isRecord(value)) {
    return false;
  }

  const now = Math.floor(Date.now() / 1_000);
  return (
    typeof value.sub === "string" &&
    UUID_PATTERN.test(value.sub) &&
    typeof value.companyId === "string" &&
    UUID_PATTERN.test(value.companyId) &&
    isUserRole(value.role) &&
    value.iss === issuer &&
    value.aud === audience &&
    Number.isSafeInteger(value.iat) &&
    Number.isSafeInteger(value.exp) &&
    (value.iat as number) <= now + 30 &&
    (value.exp as number) > now &&
    (value.exp as number) - (value.iat as number) === JWT_ACCESS_TOKEN_SECONDS
  );
}

async function importHmacKey(
  secret: string,
  usages: KeyUsage[],
): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages,
  );
}

function encodeJson(value: unknown): string {
  return encodeBase64Url(textEncoder.encode(JSON.stringify(value)));
}

function decodeJson<T>(value: string): T {
  try {
    const bytes = decodeBase64Url(value);
    if (!bytes) {
      throw new JwtValidationError();
    }
    return JSON.parse(textDecoder.decode(bytes)) as T;
  } catch {
    throw new JwtValidationError();
  }
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decodeBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) {
    return null;
  }

  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return encodeBase64Url(bytes) === value ? bytes : null;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
