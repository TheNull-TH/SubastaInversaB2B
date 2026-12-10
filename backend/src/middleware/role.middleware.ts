import type { MiddlewareHandler } from "hono";
import type { UserRole } from "../types/auth.types.ts";
import type { Env } from "../types/env";

export function requireRole(
  ...allowedRoles: UserRole[]
): MiddlewareHandler<Env> {
  return async (context, next) => {
    const user = context.get("authenticatedUser");

    if (!user) {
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

    if (!allowedRoles.includes(user.role)) {
      return context.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "No tienes permisos para acceder a este recurso",
          },
        },
        403,
      );
    }

    await next();
  };
}
