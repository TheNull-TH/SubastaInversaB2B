import { Hono } from "hono";
import type { Context } from "hono";
import { AuthConfigurationError } from "../services/auth.errors.ts";
import { authenticateAuctionSocket } from "../services/auction-socket-auth.service.ts";
import { findAuctionRoom } from "../repositories/auction-room.repository.ts";
import { isAuctionId } from "../schemas/auctions.schema.ts";
import type { AuthenticatedUser } from "../types/auth.types.ts";
import type { Env } from "../types/env";

const auctionRealtimeRoutes = new Hono<Env>();

auctionRealtimeRoutes.get("/:id/ws", async (context) => {
  const auctionId = context.req.param("id");
  if (!isAuctionId(auctionId)) {
    return errorResponse(context, 400, "VALIDATION_ERROR", "La licitación no es válida");
  }

  if (context.req.header("Upgrade")?.toLowerCase() !== "websocket") {
    return errorResponse(
      context,
      426,
      "WEBSOCKET_UPGRADE_REQUIRED",
      "Se requiere una conexión WebSocket",
    );
  }

  let user: AuthenticatedUser | null;
  try {
    user = await authenticateAuctionSocket(context.req.raw, context.env);
  } catch (error) {
    console.error("Auction WebSocket authentication failed", error);
    return errorResponse(
      context,
      503,
      "AUTHENTICATION_UNAVAILABLE",
      "El servicio de autenticación no está disponible",
    );
  }

  if (!user) {
    return errorResponse(
      context,
      401,
      "UNAUTHORIZED",
      "Se requiere una autenticación válida",
    );
  }

  if (user.role !== "supplier") {
    return errorResponse(
      context,
      403,
      "FORBIDDEN",
      "Solo los proveedores pueden conectarse a la sala",
    );
  }

  try {
    const auction = await findAuctionRoom(
      context.env.DB,
      auctionId,
      user.companyId,
    );

    if (!auction) {
      return errorResponse(
        context,
        404,
        "AUCTION_NOT_FOUND",
        "No se encontró la licitación solicitada",
      );
    }

    if (auction.anonymousNumber === null) {
      return errorResponse(
        context,
        403,
        "AUCTION_PARTICIPATION_REQUIRED",
        "La empresa no está inscrita en esta licitación",
      );
    }

    if (!isAuctionOpen(auction.status, auction.startsAt, auction.endsAt)) {
      return errorResponse(
        context,
        409,
        "AUCTION_NOT_OPEN",
        "La licitación no está abierta para recibir ofertas",
      );
    }

    const roomId = context.env.AUCTION_ROOM.idFromName(auctionId);
    const room = context.env.AUCTION_ROOM.get(roomId);
    return await room.fetch(context.req.raw);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return errorResponse(
        context,
        503,
        "AUTHENTICATION_UNAVAILABLE",
        "El servicio de autenticación no está disponible",
      );
    }

    console.error("Auction WebSocket connection failed", error);
    return errorResponse(
      context,
      503,
      "AUCTION_ROOM_UNAVAILABLE",
      "No fue posible conectar con la sala de licitación",
    );
  }
});

function isAuctionOpen(status: string, startsAt: string, endsAt: string): boolean {
  const now = Date.now();
  return (
    status === "open" &&
    Date.parse(startsAt) <= now &&
    Date.parse(endsAt) > now
  );
}

function errorResponse(
  context: Context<Env>,
  status: 400 | 401 | 403 | 404 | 409 | 426 | 503,
  code: string,
  message: string,
) {
  return context.json(
    { success: false, error: { code, message } },
    status,
  );
}

export default auctionRealtimeRoutes;
