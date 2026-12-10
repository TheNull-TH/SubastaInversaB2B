import { getAuthenticatedUser } from "./auth.service.ts";
import { JwtValidationError } from "./auth.errors.ts";
import { verifyAccessToken } from "./jwt.service.ts";
import type {
  AccessTokenClaims,
  AuthenticatedUser,
} from "../types/auth.types.ts";
import type { Env } from "../types/env";

export const AUCTION_WEBSOCKET_PROTOCOL = "auction.v1";

export async function authenticateAuctionSocket(
  request: Request,
  environment: Env["Bindings"],
): Promise<AuthenticatedUser | null> {
  const token = getAccessToken(request.headers.get("Sec-WebSocket-Protocol"));
  if (!token) {
    return null;
  }

  let claims: AccessTokenClaims;
  try {
    claims = await verifyAccessToken(token, environment);
  } catch (error) {
    if (error instanceof JwtValidationError) {
      return null;
    }
    throw error;
  }

  const user = await getAuthenticatedUser(environment, claims.sub);
  if (
    !user ||
    user.isActive !== 1 ||
    user.companyId !== claims.companyId ||
    user.role !== claims.role
  ) {
    return null;
  }

  return {
    id: user.id,
    companyId: user.companyId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    companyName: user.companyName,
  };
}

function getAccessToken(protocolHeader: string | null): string | null {
  const protocols = protocolHeader?.split(",").map((protocol) => protocol.trim());
  if (
    !protocols ||
    protocols.length !== 2 ||
    protocols[0] !== AUCTION_WEBSOCKET_PROTOCOL ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(protocols[1])
  ) {
    return null;
  }

  return protocols[1];
}
