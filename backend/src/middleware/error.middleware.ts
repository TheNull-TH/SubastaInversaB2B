import type { ErrorHandler, NotFoundHandler } from "hono";
import type { Env } from "../types/env";

export const errorHandler: ErrorHandler<Env> = (error, context) => {
  console.error("Unhandled API error", error);

  return context.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Ocurrió un error interno del servidor",
      },
    },
    500,
  );
};

export const notFoundHandler: NotFoundHandler<Env> = (context) =>
  context.json(
    {
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "La ruta solicitada no existe",
      },
    },
    404,
  );
