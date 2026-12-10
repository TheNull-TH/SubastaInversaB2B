export const JWT_ISSUER = "subastas-inversas-b2b";
export const JWT_AUDIENCE = "subastas-inversas-api";
export const JWT_ACCESS_TOKEN_SECONDS = 30 * 60;
export const JWT_SECRET_MIN_BYTES = 32;
export const JWT_SECRET_MAX_BYTES = 4_096;

export const PBKDF2_ALGORITHM = "PBKDF2";
export const PBKDF2_HASH = "SHA-256";
export const PBKDF2_ITERATIONS = 600_000;
export const PBKDF2_MAX_VERIFY_ITERATIONS = 1_000_000;
export const PBKDF2_SALT_BYTES = 16;
export const PBKDF2_KEY_BITS = 256;

export const PASSWORD_MIN_CHARACTERS = 12;
export const PASSWORD_MAX_CHARACTERS = 128;
export const PASSWORD_MAX_BYTES = 512;
