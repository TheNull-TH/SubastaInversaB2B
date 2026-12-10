export type UserRole = 'requester' | 'supplier' | 'admin';
export type PublicRole = Exclude<UserRole, 'admin'>;
export type CompanyType = 'requester' | 'supplier' | 'both';

export interface AuthUser {
  id: string;
  companyId: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyName: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  turnstileToken?: string;
}

export interface RegisterData {
  businessName: string;
  taxId: string;
  companyType: CompanyType;
  fullName: string;
  email: string;
  password: string;
  role: PublicRole;
  turnstileToken?: string;
}

export type AuctionStatus = 'draft' | 'scheduled' | 'open' | 'closed' | 'cancelled';

export interface Auction {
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

export interface AuctionBid {
  sequence: number;
  amountMinor: number;
  currencyCode: string;
  createdAt: string;
  anonymousNumber: number;
  isOwn?: boolean;
}

export interface AuctionResult {
  resultStatus: 'awarded' | 'no_bids';
  finalPriceMinor: number | null;
  savingsMinor: number | null;
  closedAt: string;
  winnerAnonymousNumber: number | null;
  winnerCompanyName?: string | null;
  isWinner?: boolean;
}

export interface WonAuction {
  id: string;
  title: string;
  currencyCode: string;
  winningOfferMinor: number;
  closedAt: string;
}

export interface CreateAuctionInput {
  title: string;
  description: string;
  ceilingPriceMinor: number;
  minimumDecrementMinor: number;
  currencyCode: string;
  startsAt: string;
  endsAt: string;
}

export interface AuctionFilters {
  status?: AuctionStatus;
  search?: string;
}

export interface APIError {
  message: string;
  code?: string;
  status?: number;
  details?: Array<{
    field: string;
    message: string;
  }>;
}
