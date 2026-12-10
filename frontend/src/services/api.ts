import type {
  APIError,
  Auction,
  AuctionBid,
  AuctionFilters,
  AuctionResult,
  AuthUser,
  CreateAuctionInput,
  LoginCredentials,
  RegisterData,
  WonAuction,
} from '../types/auth.ts';

const API_BASE = '/api';
const TOKEN_KEY = 'subastas_auth_token';

interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

interface JoinResponse {
  participation: {
    auctionId: string;
    anonymousNumber: number;
    alreadyParticipating: boolean;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readValidationDetails(value: unknown): APIError['details'] {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const details = value.filter(
    (detail): detail is Record<string, unknown> & {
      field: string;
      message: string;
    } =>
      isRecord(detail) &&
      typeof detail.field === 'string' &&
      typeof detail.message === 'string',
  ).map((detail) => ({
    field: detail.field,
    message: detail.message,
  }));

  return details.length > 0 ? details : undefined;
}

function readStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = readStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (
    response.status === 401 &&
    path !== '/auth/login' &&
    path !== '/auth/register'
  ) {
    clearAccessToken();
    window.dispatchEvent(new CustomEvent('auth:expired'));
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw {
      message: response.ok
        ? 'El servidor devolvió una respuesta no válida'
        : response.statusText || 'Error en la petición',
      status: response.status,
    } satisfies APIError;
  }

  if (!response.ok || !isRecord(payload) || payload.success !== true) {
    const errorValue = isRecord(payload) && isRecord(payload.error)
      ? payload.error
      : null;
    throw {
      message: typeof errorValue?.message === 'string'
        ? errorValue.message
        : 'No fue posible completar la solicitud',
      code: typeof errorValue?.code === 'string' ? errorValue.code : undefined,
      status: response.status,
      details: readValidationDetails(errorValue?.details),
    } satisfies APIError;
  }

  if (!isRecord(payload.data)) {
    throw {
      message: 'El servidor devolvió una respuesta incompleta',
      status: response.status,
    } satisfies APIError;
  }

  return payload.data as T;
}

function storeToken(token: string, rememberMe: boolean): void {
  clearAccessToken();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
}

function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

export const api = {
  getAccessToken(): string | null {
    return readStoredToken();
  },

  clearAccessToken,

  async login(credentials: LoginCredentials, rememberMe = false): Promise<AuthUser> {
    const result = await request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    storeToken(result.accessToken, rememberMe);
    return result.user;
  },

  async register(data: RegisterData): Promise<AuthUser> {
    const result = await request<{ user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.user;
  },

  async logout(): Promise<void> {
    clearAccessToken();
  },

  async getMe(): Promise<AuthUser> {
    const result = await request<{ user: AuthUser }>('/auth/me');
    return result.user;
  },

  async getAuctions(filters: AuctionFilters = {}): Promise<Auction[]> {
    const result = await request<{ auctions: Auction[] }>('/auctions');
    return result.auctions.filter((auction) => {
      if (filters.status && auction.status !== filters.status) {
        return false;
      }
      if (
        filters.search &&
        !`${auction.title} ${auction.description}`
          .toLocaleLowerCase()
          .includes(filters.search.toLocaleLowerCase())
      ) {
        return false;
      }
      return true;
    });
  },

  async getAuction(id: string): Promise<Auction> {
    const result = await request<{ auction: Auction }>(`/auctions/${encodeURIComponent(id)}`);
    return result.auction;
  },

  async createAuction(input: CreateAuctionInput): Promise<Auction> {
    const result = await request<{ auction: Auction }>('/auctions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return result.auction;
  },

  async updateAuction(id: string, updates: Partial<CreateAuctionInput>): Promise<Auction> {
    const result = await request<{ auction: Auction }>(
      `/auctions/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(updates) },
    );
    return result.auction;
  },

  async cancelAuction(id: string): Promise<Auction> {
    const result = await request<{ auction: Auction }>(
      `/auctions/${encodeURIComponent(id)}/cancel`,
      { method: 'POST' },
    );
    return result.auction;
  },

  async getAuctionBids(id: string): Promise<AuctionBid[]> {
    const result = await request<{ bids: AuctionBid[] }>(
      `/auctions/${encodeURIComponent(id)}/bids`,
    );
    return result.bids;
  },

  async getAuctionResult(id: string): Promise<AuctionResult> {
    const result = await request<{ result: AuctionResult }>(
      `/auctions/${encodeURIComponent(id)}/results`,
    );
    return result.result;
  },

  async getWonAuctions(): Promise<WonAuction[]> {
    const result = await request<{ auctions: WonAuction[] }>('/auctions/won');
    return result.auctions;
  },

  async joinAuction(id: string): Promise<JoinResponse['participation']> {
    const result = await request<JoinResponse>(
      `/auctions/${encodeURIComponent(id)}/join`,
      { method: 'POST' },
    );
    return result.participation;
  },

  getWebSocketUrl(auctionId: string): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/api/auctions/${encodeURIComponent(auctionId)}/ws`;
  },
};
