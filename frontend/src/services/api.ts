import type { LoginCredentials, RegisterData, AuthUser, Auction, Bid, PaginatedResponse, APIError } from '../types/auth.ts';

const API_BASE = '/api';

function getAuthToken(): string | null {
  return localStorage.getItem('auth_token');
}

function buildHeaders(includeAuth: boolean = true): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (includeAuth) {
    const token = getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let error: APIError;
    try {
      error = (await response.json()) as APIError;
    } catch {
      error = { message: response.statusText || 'Error en la peticion' };
    }
    const httpError = error as APIError & { status: number };
    httpError.status = response.status;
    throw httpError;
  }
  const data = await response.json();
  return data as T;
}

export const api = {
  async login(credentials: LoginCredentials): Promise<AuthUser> {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: buildHeaders(false),
      body: JSON.stringify(credentials),
    });
    const user = await handleResponse<AuthUser>(response);
    if (user.token) {
      localStorage.setItem('auth_token', user.token);
    }
    return user;
  },

  async register(data: RegisterData): Promise<AuthUser> {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: buildHeaders(false),
      body: JSON.stringify(data),
    });
    const user = await handleResponse<AuthUser>(response);
    if (user.token) {
      localStorage.setItem('auth_token', user.token);
    }
    return user;
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: buildHeaders(),
      });
    } finally {
      localStorage.removeItem('auth_token');
    }
  },

  async getMe(): Promise<AuthUser> {
    return handleResponse<AuthUser>(
      await fetch(`${API_BASE}/auth/me`, { headers: buildHeaders() })
    );
  },

  async getAuctions(
    filters: { status?: string; search?: string; category?: string; page?: number; limit?: number } = {}
  ): Promise<PaginatedResponse<Auction>> {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    if (filters.category) params.set('category', filters.category);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.limit) params.set('limit', String(filters.limit));
    return handleResponse<PaginatedResponse<Auction>>(
      await fetch(`${API_BASE}/auctions?${params}`, { headers: buildHeaders() })
    );
  },

  async getAuction(id: string): Promise<Auction> {
    return handleResponse<Auction>(
      await fetch(`${API_BASE}/auctions/${id}`, { headers: buildHeaders() })
    );
  },

  async createAuction(auction: Omit<Auction, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'bids'>): Promise<Auction> {
    return handleResponse<Auction>(
      await fetch(`${API_BASE}/auctions`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(auction),
      })
    );
  },

  async updateAuction(id: string, updates: Partial<Auction>): Promise<Auction> {
    return handleResponse<Auction>(
      await fetch(`${API_BASE}/auctions/${id}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify(updates),
      })
    );
  },

  async deleteAuction(id: string): Promise<void> {
    await handleResponse(
      await fetch(`${API_BASE}/auctions/${id}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      })
    );
  },

  async getBids(auctionId: string): Promise<Bid[]> {
    return handleResponse<Bid[]>(
      await fetch(`${API_BASE}/auctions/${auctionId}/bids`, { headers: buildHeaders() })
    );
  },

  async placeBid(auctionId: string, bid: { amount: number; notes?: string }): Promise<Bid> {
    return handleResponse<Bid>(
      await fetch(`${API_BASE}/auctions/${auctionId}/bids`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(bid),
      })
    );
  },

  async joinAuction(auctionId: string, joinCode?: string): Promise<Auction> {
    return handleResponse<Auction>(
      await fetch(`${API_BASE}/auctions/${auctionId}/join`, {
        method: 'POST',
        headers: buildHeaders(),
        body: joinCode ? JSON.stringify({ joinCode }) : undefined,
      })
    );
  },

  async getSupplierAuctions(supplierId: string): Promise<Auction[]> {
    return handleResponse<Auction[]>(
      await fetch(`${API_BASE}/suppliers/${supplierId}/auctions`, { headers: buildHeaders() })
    );
  },
};