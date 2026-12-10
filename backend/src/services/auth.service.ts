import { getJwtConfiguration } from "../config/env.ts";
import { JWT_ACCESS_TOKEN_SECONDS } from "../config/auth.constants.ts";
import {
  findAuthenticatedUserById,
  findUserByEmail,
  hasRegistrationConflict,
  insertRegistration,
} from "../repositories/auth.repository.ts";
import {
  type AuthenticatedUser,
  isUserRole,
  type LoginInput,
  type RegisterInput,
} from "../types/auth.types.ts";
import type { Env } from "../types/env";
import { hashPassword, performDummyPasswordDerivation, verifyPassword } from "./password.service.ts";
import { issueAccessToken } from "./jwt.service.ts";
import { AuthConfigurationError, AuthServiceError } from "./auth.errors.ts";
import { verifyTurnstile } from "./turnstile.service.ts";

export interface LoginResult {
  accessToken: string;
  expiresIn: number;
  user: AuthenticatedUser;
}

export async function registerAccount(
  environment: Env["Bindings"],
  input: RegisterInput,
): Promise<AuthenticatedUser> {
  await requireValidTurnstile(input.turnstileToken, environment);

  if (await hasRegistrationConflict(environment.DB, input.email, input.taxId)) {
    throw accountAlreadyExists();
  }

  const companyId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const passwordHash = await hashPassword(input.password);

  try {
    await insertRegistration(environment.DB, {
      companyId,
      businessName: input.businessName,
      taxId: input.taxId,
      companyType: input.companyType,
      userId,
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      role: input.role,
      createdAt,
    });
  } catch (error) {
    if (await hasRegistrationConflict(environment.DB, input.email, input.taxId)) {
      throw accountAlreadyExists();
    }

    throw error;
  }

  return {
    id: userId,
    companyId,
    fullName: input.fullName,
    email: input.email,
    role: input.role,
    companyName: input.businessName,
  };
}

export async function login(
  environment: Env["Bindings"],
  input: LoginInput,
): Promise<LoginResult> {
  try {
    getJwtConfiguration(environment);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      throw authenticationUnavailable();
    }
    throw error;
  }

  await requireValidTurnstile(input.turnstileToken, environment);

  const user = await findUserByEmail(environment.DB, input.email);
  if (!user) {
    await performDummyPasswordDerivation(input.password);
    throw invalidCredentials();
  }

  const passwordMatches = await verifyPassword(input.password, user.passwordHash);
  if (!passwordMatches || user.isActive !== 1 || !isUserRole(user.role)) {
    throw invalidCredentials();
  }

  let accessToken: string;
  try {
    accessToken = await issueAccessToken(user, environment);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      throw authenticationUnavailable();
    }
    throw error;
  }

  return {
    accessToken,
    expiresIn: JWT_ACCESS_TOKEN_SECONDS,
    user: {
      id: user.id,
      companyId: user.companyId,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      companyName: user.companyName,
    },
  };
}

export function getAuthenticatedUser(
  environment: Env["Bindings"],
  userId: string,
): Promise<(AuthenticatedUser & { isActive: number }) | null> {
  return findAuthenticatedUserById(environment.DB, userId);
}

async function requireValidTurnstile(
  token: string | null,
  environment: Env["Bindings"],
): Promise<void> {
  try {
    if (await verifyTurnstile(token, environment)) {
      return;
    }
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      throw authenticationUnavailable();
    }
    throw error;
  }

  throw new AuthServiceError(
    403,
    "TURNSTILE_VERIFICATION_FAILED",
    "No fue posible verificar la solicitud",
  );
}

function accountAlreadyExists(): AuthServiceError {
  return new AuthServiceError(
    409,
    "ACCOUNT_ALREADY_EXISTS",
    "El correo electrónico o identificador fiscal ya está registrado",
  );
}

function invalidCredentials(): AuthServiceError {
  return new AuthServiceError(
    401,
    "INVALID_CREDENTIALS",
    "Correo electrónico o contraseña incorrectos",
  );
}

function authenticationUnavailable(): AuthServiceError {
  return new AuthServiceError(
    503,
    "AUTHENTICATION_UNAVAILABLE",
    "El servicio de autenticación no está disponible",
  );
}
