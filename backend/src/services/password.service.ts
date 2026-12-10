import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MAX_CHARACTERS,
  PASSWORD_MIN_CHARACTERS,
  PBKDF2_ALGORITHM,
  PBKDF2_HASH,
  PBKDF2_ITERATIONS,
  PBKDF2_KEY_BITS,
  PBKDF2_MAX_VERIFY_ITERATIONS,
  PBKDF2_SALT_BYTES,
} from "../config/auth.constants.ts";

const HASH_BYTES = PBKDF2_KEY_BITS / 8;
const DUMMY_SALT = new Uint8Array(PBKDF2_SALT_BYTES);
const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

interface ParsedPasswordHash {
  iterations: number;
  salt: Uint8Array;
  hash: Uint8Array;
}

export function isPasswordWithinPolicy(password: string): boolean {
  const characters = Array.from(password).length;
  const bytes = new TextEncoder().encode(password).byteLength;

  return (
    characters >= PASSWORD_MIN_CHARACTERS &&
    characters <= PASSWORD_MAX_CHARACTERS &&
    bytes <= PASSWORD_MAX_BYTES
  );
}

export async function hashPassword(password: string): Promise<string> {
  if (!isPasswordWithinPolicy(password)) {
    throw new TypeError("Password does not meet the password policy");
  }

  const salt = crypto.getRandomValues(new Uint8Array(PBKDF2_SALT_BYTES));
  const hash = await derivePassword(password, salt, PBKDF2_ITERATIONS);

  return [
    "pbkdf2",
    "sha256",
    String(PBKDF2_ITERATIONS),
    encodeBase64(salt),
    encodeBase64(hash),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (!isPasswordWithinPolicy(password)) {
    return false;
  }

  const parsed = parsePasswordHash(storedHash);
  if (!parsed) {
    return false;
  }

  const candidate = await derivePassword(password, parsed.salt, parsed.iterations);
  return constantTimeEqual(candidate, parsed.hash);
}

export async function performDummyPasswordDerivation(
  password: string,
): Promise<void> {
  await derivePassword(password, DUMMY_SALT, PBKDF2_ITERATIONS);
}

function parsePasswordHash(value: string): ParsedPasswordHash | null {
  if (value.length > 256) {
    return null;
  }

  const parts = value.split("$");
  if (
    parts.length !== 5 ||
    parts[0] !== "pbkdf2" ||
    parts[1] !== "sha256" ||
    !/^\d+$/.test(parts[2])
  ) {
    return null;
  }

  const iterations = Number(parts[2]);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < PBKDF2_ITERATIONS ||
    iterations > PBKDF2_MAX_VERIFY_ITERATIONS
  ) {
    return null;
  }

  const salt = decodeBase64(parts[3]);
  const hash = decodeBase64(parts[4]);
  if (!salt || salt.byteLength !== PBKDF2_SALT_BYTES || !hash || hash.byteLength !== HASH_BYTES) {
    return null;
  }

  return { iterations, salt, hash };
}

async function derivePassword(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    PBKDF2_ALGORITHM,
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: PBKDF2_ALGORITHM,
      hash: PBKDF2_HASH,
      salt: toArrayBuffer(salt),
      iterations,
    },
    key,
    PBKDF2_KEY_BITS,
  );

  return new Uint8Array(derivedBits);
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) {
    return false;
  }

  let difference = 0;
  for (let index = 0; index < left.byteLength; index += 1) {
    difference |= left[index] ^ right[index];
  }

  return difference === 0;
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decodeBase64(value: string): Uint8Array | null {
  if (!BASE64_PATTERN.test(value)) {
    return null;
  }

  try {
    const binary = atob(value);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return encodeBase64(bytes) === value ? bytes : null;
  } catch {
    return null;
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
