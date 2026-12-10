import { Hono } from "hono";
import { API_CONFIG } from "../config/constants";
import type { Env } from "../types/env";

const healthRoutes = new Hono<Env>();

healthRoutes.get("/", (context) =>
  context.json({
    success: true,
    status: "healthy",
    service: API_CONFIG.serviceName,
    timestamp: new Date().toISOString(),
    message: "API funcionando correctamente",
  }),
);

export default healthRoutes;
