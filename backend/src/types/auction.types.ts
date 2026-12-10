export type AuctionStatus =
  | "draft"
  | "scheduled"
  | "open"
  | "closed"
  | "cancelled";

export interface AuctionSummary {
  id: string;
  title: string;
  description: string;
  ceilingPriceMinor: number;
  minimumDecrementMinor: number;
  currencyCode: string;
  startsAt: string;
  endsAt: string;
  status: AuctionStatus;
  currentLowestOfferMinor: number | null;
}

export interface AuctionRecord extends AuctionSummary {
  requesterCompanyId: string;
  requesterUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuctionParticipant {
  anonymousNumber: number;
  joinedAt: string;
}
