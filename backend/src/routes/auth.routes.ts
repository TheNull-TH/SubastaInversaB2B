import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Context } from "hono";
import { requireAuth } from "../middleware/auth.middleware.ts";
import {
  parseLoginInput,
  validateRegisterInput,
  type RegisterValidationIssue,
} from "../schemas/auth.schema.ts";
import { AuthServiceError } from "../services/auth.errors.ts";
import { login, registerAccount } from "../services/auth.service.ts";
import type { Env } from "../types/env";

const authRoutes = new Hono<Env>();

authRoutes.use(
  "*",
  bodyLimit({
    maxSize: 16 * 1024,
    onError: (context) =>
      context.json(
        {
          success: false,
          error: {
            code: "REQUEST_TOO_LARGE",
            message: "El cuerpo de la solicitud excede el tamaño permitido",
          },
        },
        413,
      ),
  }),
);

authRoutes.post("/register", async (context) => {
  const validation = validateRegisterInput(await readJson(context));
  if (!validation.input) {
    return validationError(context, validation.issues);
  }

  try {
    const user = await registerAccount(context.env, validation.input);
    return context.json(
      {
        success: true,
        message: "Registro exitoso",
        data: { user },
      },
      201,
    );
  } catch (error) {
    return respondToAuthError(context, error);
  }
});

authRoutes.post("/login", async (context) => {
  const input = parseLoginInput(await readJson(context));
  if (!input) {
    return validationError(context);
  }

  try {
    const result = await login(context.env, input);
    return context.json({
      success: true,
      message: "Inicio de sesión exitoso",
      data: {
        accessToken: result.accessToken,
        tokenType: "Bearer",
        expiresIn: result.expiresIn,
        user: result.user,
      },
    });
  } catch (error) {
    return respondToAuthError(context, error);
  }
});

authRoutes.get("/me", requireAuth, (context) =>
  context.json({
    success: true,
    data: { user: context.get("authenticatedUser") },
  }),
);

async function readJson(context: Context<Env>): Promise<unknown> {
  try {
    return await context.req.json();
  } catch {
    return undefined;
  }
}

function validationError(
  context: Context<Env>,
  details?: RegisterValidationIssue[],
) {
  return context.json(
    {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Los datos enviados no son válidos",
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    400,
  );
}

function respondToAuthError(context: Context<Env>, error: unknown) {
  if (!(error instanceof AuthServiceError)) {
    throw error;
  }

  return context.json(
    {
      success: false,
      error: {
        code: error.code,
        message: error.publicMessage,
      },
    },
    error.status,
  );
}

export default authRoutes;
