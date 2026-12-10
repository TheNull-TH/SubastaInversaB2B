import { Hono } from "hono";
import { checkDatabaseConnection } from "../repositories/database.repository";
import type { Env } from "../types/env";

const databaseRoutes = new Hono<Env>();

databaseRoutes.get("/health", async (context) => {
  try {
    const connected = await checkDatabaseConnection(context.env.DB);

    if (!connected) {
      console.error("D1 connectivity check returned an unexpected result");
      return context.json(
        {
          success: false,
          service: "cloudflare-d1",
          status: "disconnected",
          message: "No fue posible verificar la conexión con D1",
        },
        503,
      );
    }

    return context.json({
      success: true,
      service: "cloudflare-d1",
      status: "connected",
      message: "Conexión con D1 establecida correctamente",
    });
  } catch (error) {
    console.error("D1 connectivity check failed", error);

    return context.json(
      {
        success: false,
        service: "cloudflare-d1",
        status: "disconnected",
        message: "No fue posible verificar la conexión con D1",
      },
      503,
    );
  }
});

export default databaseRoutes;
