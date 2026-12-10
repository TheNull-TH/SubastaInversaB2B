import { Hono } from "hono";
import { API_CONFIG } from "../config/constants";
import authRoutes from "./auth.routes";
import auctionRoutes from "./auctions.routes";
import auctionRealtimeRoutes from "./auction-realtime.routes";
import databaseRoutes from "./database.routes";
import healthRoutes from "./health.routes";
import type { Env } from "../types/env";

const apiRoutes = new Hono<Env>();

apiRoutes.route("/auth", authRoutes);
apiRoutes.route("/auctions", auctionRealtimeRoutes);
apiRoutes.route("/auctions", auctionRoutes);
apiRoutes.route("/health", healthRoutes);
apiRoutes.route("/db", databaseRoutes);

apiRoutes.get("/info", (context) =>
  context.json({
    success: true,
    system: API_CONFIG.systemName,
    description: API_CONFIG.description,
    architecture: {
      runtime: "Cloudflare Workers",
      framework: "Hono",
      language: "TypeScript",
      frontend: "React + Vite",
      plannedServices: [
        "Cloudflare D1",
        "Durable Objects",
        "WebSockets",
      ],
    },
    developmentStatus: API_CONFIG.developmentStatus,
    apiVersion: API_CONFIG.apiVersion,
  }),
);

export default apiRoutes;
