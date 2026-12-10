import type { Context, MiddlewareHandler } from "hono";
import { getAuthenticatedUser } from "../services/auth.service.ts";
import { AuthConfigurationError, JwtValidationError } from "../services/auth.errors.ts";
import { verifyAccessToken } from "../services/jwt.service.ts";
import type { AccessTokenClaims, AuthenticatedUser } from "../types/auth.types.ts";
import type { Env } from "../types/env";

export const requireAuth: MiddlewareHandler<Env> = async (context, next) => {
  const authorization = context.req.header("Authorization");
  const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) {
    return unauthorized(context);
  }

  let claims: AccessTokenClaims;
  try {
    claims = await verifyAccessToken(match[1], context.env);
  } catch (error) {
    if (error instanceof JwtValidationError) {
      return unauthorized(context);
    }
    if (error instanceof AuthConfigurationError) {
      return unavailable(context);
    }
    throw error;
  }

  let user: (AuthenticatedUser & { isActive: number }) | null;
  try {
    user = await getAuthenticatedUser(context.env, claims.sub);
  } catch (error) {
    console.error("Authentication identity lookup failed", error);
    return unavailable(context);
  }

  if (
    !user ||
    user.isActive !== 1 ||
    user.companyId !== claims.companyId ||
    user.role !== claims.role
  ) {
    return unauthorized(context);
  }

  context.set("authenticatedUser", {
    id: user.id,
    companyId: user.companyId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    companyName: user.companyName,
  });

  await next();
};

function unauthorized(context: Context<Env>) {
  return context.json(
    {
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Se requiere una autenticación válida",
      },
    },
    401,
  );
}

function unavailable(context: Context<Env>) {
  return context.json(
    {
      success: false,
      error: {
        code: "AUTHENTICATION_UNAVAILABLE",
        message: "El servicio de autenticación no está disponible",
      },
    },
    503,
  );
}
