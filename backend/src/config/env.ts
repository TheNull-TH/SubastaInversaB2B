import {
  JWT_AUDIENCE,
  JWT_ISSUER,
  JWT_SECRET_MAX_BYTES,
  JWT_SECRET_MIN_BYTES,
} from "./auth.constants.ts";
import { AuthConfigurationError } from "../services/auth.errors.ts";
import type { Env } from "../types/env";

export interface JwtConfiguration {
  secret: string;
  issuer: string;
  audience: string;
}

export function getJwtConfiguration(environment: Env["Bindings"]): JwtConfiguration {
  const secret = environment.JWT_SECRET;
  const secretLength = secret ? new TextEncoder().encode(secret).byteLength : 0;

  if (
    !secret ||
    secretLength < JWT_SECRET_MIN_BYTES ||
    secretLength > JWT_SECRET_MAX_BYTES ||
    new Set(secret).size < 16 ||
    /\s/.test(secret) ||
    environment.JWT_ISSUER !== JWT_ISSUER ||
    environment.JWT_AUDIENCE !== JWT_AUDIENCE
  ) {
    throw new AuthConfigurationError();
  }

  return {
    secret,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  };
}
