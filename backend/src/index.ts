import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { Hono } from "hono";
import { API_CONFIG, CORS_ALLOWED_HEADERS, CORS_ALLOWED_METHODS, CORS_ALLOWED_ORIGINS } from "./config/constants";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import apiRoutes from "./routes";
import type { Env } from "./types/env";

export { AuctionRoom } from "./durable-objects/auction-room";

const app = new Hono<Env>();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: (origin) => CORS_ALLOWED_ORIGINS.includes(origin) ? origin : null,
    allowMethods: CORS_ALLOWED_METHODS,
    allowHeaders: CORS_ALLOWED_HEADERS,
    credentials: false,
  }),
);

app.onError(errorHandler);
app.notFound(notFoundHandler);

app.get("/", (context) =>
  context.json({
    success: true,
    system: API_CONFIG.systemName,
    service: API_CONFIG.serviceName,
    status: "running",
    version: API_CONFIG.version,
    message: API_CONFIG.welcomeMessage,
  }),
);

app.route("/api", apiRoutes);

export default app;
