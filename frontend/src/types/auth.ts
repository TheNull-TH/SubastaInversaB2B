export type UserRole = 'requester' | 'supplier';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  company?: string;
  token: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  company?: string;
}

export type AuctionStatus = 'draft' | 'open' | 'in_progress' | 'closed' | 'awarded' | 'cancelled';

export type AuctionType = 'standard' | 'sealed';

export interface AuctionItem {
  itemId: string;
  name: string;
  description: string;
  category: string;
  quantity: number;
  unit: string;
  specifications: Record<string, string>;
}

export interface Bid {
  id: string;
  auctionId: string;
  supplierId: string;
  supplierName: string;
  amount: number;
  currency: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Auction {
  id: string;
  title: string;
  description: string;
  items: AuctionItem[];
  requesterId: string;
  requesterName: string;
  requesterCompany: string;
  status: AuctionStatus;
  auctionType: AuctionType;
  minimumBidIncrement: number;
  deadline: string;
  createdAt: string;
  updatedAt: string;
  currency: string;
  currencySymbol: string;
  joinCode?: string;
  acceptedSuppliers: string[];
  bids: Bid[];
  lowestBid?: Bid;
  metrics?: {
    totalBids: number;
    totalSuppliers: number;
    priceRange: { min: number; max: number; avg: number };
  };
}

export interface AuctionFilters {
  status?: AuctionStatus;
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface Notification {
  id: string;
  type: 'bid' | 'auction' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface APIError {
  message: string;
  code?: string;
  details?: Record<string, string[]>;
}