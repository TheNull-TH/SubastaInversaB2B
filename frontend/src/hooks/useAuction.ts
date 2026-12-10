import { useState, useCallback } from 'react';
import { api } from '../services/api.ts';
import type { Auction, AuctionFilters, PaginatedResponse, APIError } from '../types/auth.ts';

interface UseAuctionsReturn {
  auctions: Auction[];
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  total: number;
  fetchAuctions: (filters?: AuctionFilters) => Promise<void>;
  refreshAuctions: () => Promise<void>;
  clearError: () => void;
}

export function useAuctions(): UseAuctionsReturn {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);

  const fetchAuctions = useCallback(async (filters: AuctionFilters = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const response: PaginatedResponse<Auction> = await api.getAuctions(filters);
      setAuctions(response.data);
      setHasMore(response.page * response.limit < response.total);
      setTotal(response.total);
    } catch (err: unknown) {
      const apiError = err as APIError;
      setError(apiError.message || 'Error al cargar las subastas');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAuctions = useCallback(async () => {
    await fetchAuctions();
  }, [fetchAuctions]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { auctions, isLoading, error, hasMore, total, fetchAuctions, refreshAuctions, clearError };
}

interface UseAuctionReturn {
  auction: Auction | null;
  isLoading: boolean;
  error: string | null;
  auctionId: string | null;
  fetchAuction: (id: string) => Promise<void>;
  refreshAuction: () => Promise<void>;
  clearError: () => void;
}

export function useAuction(): UseAuctionReturn {
  const [auction, setAuction] = useState<Auction | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auctionId, setAuctionId] = useState<string | null>(null);

  const fetchAuction = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    setAuctionId(id);
    try {
      const data: Auction = await api.getAuction(id);
      setAuction(data);
    } catch (err: unknown) {
      const apiError = err as APIError;
      setError(apiError.message || 'Error al cargar la subasta');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAuction = useCallback(async () => {
    if (auctionId) {
      await fetchAuction(auctionId);
    }
  }, [auctionId, fetchAuction]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { auction, isLoading, error, auctionId, fetchAuction, refreshAuction, clearError };
}

interface UseAuctionJoinReturn {
  joint: boolean;
  isLoading: boolean;
  error: string | null;
  join: (auctionId: string, joinCode?: string) => Promise<void>;
  clearError: () => void;
}

export function useAuctionJoin(): UseAuctionJoinReturn {
  const [joint, setJoint] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const join = useCallback(async (auctionId: string, joinCode?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await api.joinAuction(auctionId, joinCode);
      setJoint(true);
    } catch (err: unknown) {
      const apiError = err as APIError;
      setError(apiError.message || 'Error al unirse a la subasta');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { joint, isLoading, error, join, clearError };
}