import type { Env } from "../types/env";

export async function synchronizeAuctionRoom(
  environment: Env["Bindings"],
  auctionId: string,
): Promise<void> {
  const roomId = environment.AUCTION_ROOM.idFromName(auctionId);
  const room = environment.AUCTION_ROOM.get(roomId);
  const response = await room.fetch(
    new Request(`https://auction-room.internal/internal/sync/${auctionId}`, {
      method: "POST",
    }),
  );

  if (!response.ok) {
    console.error("Auction room synchronization returned an error", {
      status: response.status,
    });
    throw new Error("Could not synchronize the auction room");
  }
}
