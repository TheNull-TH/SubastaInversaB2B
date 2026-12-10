import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Context } from "hono";
import { requireAuth } from "../middleware/auth.middleware.ts";
import { requireRole } from "../middleware/role.middleware.ts";
import {
  isAuctionId,
  parseCreateAuctionInput,
  parsePatchAuctionInput,
} from "../schemas/auctions.schema.ts";
import {
  AuctionServiceError,
  cancelAuction,
  createAuction,
  getAuction,
  getAuctionResult,
  joinAuction,
  listAuctionBids,
  listAuctions,
  listWonAuctions,
  updateAuction,
} from "../services/auctions.service.ts";
import type { Env } from "../types/env";

const auctionRoutes = new Hono<Env>();

auctionRoutes.use(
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

auctionRoutes.get("/", requireAuth, async (context) => {
  const auctions = await listAuctions(
    context.env.DB,
    context.get("authenticatedUser"),
  );
  return context.json({ success: true, data: { auctions } });
});

auctionRoutes.post(
  "/",
  requireAuth,
  requireRole("requester"),
  async (context) => {
    const input = parseCreateAuctionInput(await readJson(context));
    if (!input) {
      return validationError(context);
    }

    try {
      const auction = await createAuction(
        context.env,
        context.get("authenticatedUser"),
        input,
      );
      return context.json(
        { success: true, message: "Licitación creada", data: { auction } },
        201,
      );
    } catch (error) {
      return respondToAuctionError(context, error);
    }
  },
);

auctionRoutes.get(
  "/won",
  requireAuth,
  requireRole("supplier"),
  async (context) => {
    try {
      const auctions = await listWonAuctions(
        context.env.DB,
        context.get("authenticatedUser"),
      );
      return context.json({ success: true, data: { auctions } });
    } catch (error) {
      return respondToAuctionError(context, error);
    }
  },
);

auctionRoutes.get("/:id", requireAuth, async (context) => {
  const auctionId = context.req.param("id");
  if (!isAuctionId(auctionId)) {
    return validationError(context);
  }

  try {
    const auction = await getAuction(
      context.env.DB,
      context.get("authenticatedUser"),
      auctionId,
    );
    return context.json({ success: true, data: { auction } });
  } catch (error) {
    return respondToAuctionError(context, error);
  }
});

auctionRoutes.get("/:id/bids", requireAuth, async (context) => {
  const auctionId = context.req.param("id");
  if (!isAuctionId(auctionId)) {
    return validationError(context);
  }

  try {
    const bids = await listAuctionBids(
      context.env.DB,
      context.get("authenticatedUser"),
      auctionId,
    );
    return context.json({ success: true, data: { bids } });
  } catch (error) {
    return respondToAuctionError(context, error);
  }
});

auctionRoutes.get("/:id/results", requireAuth, async (context) => {
  const auctionId = context.req.param("id");
  if (!isAuctionId(auctionId)) {
    return validationError(context);
  }

  try {
    const result = await getAuctionResult(
      context.env.DB,
      context.get("authenticatedUser"),
      auctionId,
    );
    return context.json({ success: true, data: { result } });
  } catch (error) {
    return respondToAuctionError(context, error);
  }
});

auctionRoutes.patch(
  "/:id",
  requireAuth,
  requireRole("requester"),
  async (context) => {
    const auctionId = context.req.param("id");
    const patch = parsePatchAuctionInput(await readJson(context));
    if (!isAuctionId(auctionId) || !patch) {
      return validationError(context);
    }

    try {
      const auction = await updateAuction(
        context.env,
        context.get("authenticatedUser"),
        auctionId,
        patch,
      );
      return context.json({ success: true, data: { auction } });
    } catch (error) {
      return respondToAuctionError(context, error);
    }
  },
);

auctionRoutes.post(
  "/:id/cancel",
  requireAuth,
  requireRole("requester"),
  async (context) => {
    const auctionId = context.req.param("id");
    if (!isAuctionId(auctionId)) {
      return validationError(context);
    }

    try {
      const auction = await cancelAuction(
        context.env,
        context.get("authenticatedUser"),
        auctionId,
      );
      return context.json({
        success: true,
        message: "Licitación cancelada",
        data: { auction },
      });
    } catch (error) {
      return respondToAuctionError(context, error);
    }
  },
);

auctionRoutes.post(
  "/:id/join",
  requireAuth,
  requireRole("supplier"),
  async (context) => {
    const auctionId = context.req.param("id");
    if (!isAuctionId(auctionId)) {
      return validationError(context);
    }

    try {
      const participation = await joinAuction(
        context.env,
        context.get("authenticatedUser"),
        auctionId,
      );
      return context.json(
        {
          success: true,
          message: participation.alreadyParticipating
            ? "La empresa ya participa en esta licitación"
            : "Inscripción completada",
          data: { participation },
        },
        participation.alreadyParticipating ? 200 : 201,
      );
    } catch (error) {
      return respondToAuctionError(context, error);
    }
  },
);

async function readJson(context: Context<Env>): Promise<unknown> {
  try {
    return await context.req.json();
  } catch {
    return undefined;
  }
}

function validationError(context: Context<Env>) {
  return context.json(
    {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Los datos enviados no son válidos",
      },
    },
    400,
  );
}

function respondToAuctionError(context: Context<Env>, error: unknown) {
  if (!(error instanceof AuctionServiceError)) {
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

export default auctionRoutes;
