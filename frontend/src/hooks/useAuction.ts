import { useCallback, useState } from 'react';
import { api } from '../services/api.ts';
import type { APIError, Auction, AuctionFilters } from '../types/auth.ts';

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

  const fetchAuctions = useCallback(async (filters: AuctionFilters = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      setAuctions(await api.getAuctions(filters));
    } catch (requestError: unknown) {
      setError((requestError as APIError).message || 'Error al cargar las licitaciones');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAuctions = useCallback(() => fetchAuctions(), [fetchAuctions]);
  const clearError = useCallback(() => setError(null), []);

  return {
    auctions,
    isLoading,
    error,
    hasMore: false,
    total: auctions.length,
    fetchAuctions,
    refreshAuctions,
    clearError,
  };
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
      setAuction(await api.getAuction(id));
    } catch (requestError: unknown) {
      setError((requestError as APIError).message || 'Error al cargar la licitación');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAuction = useCallback(async () => {
    if (auctionId) {
      await fetchAuction(auctionId);
    }
  }, [auctionId, fetchAuction]);

  const clearError = useCallback(() => setError(null), []);
  return { auction, isLoading, error, auctionId, fetchAuction, refreshAuction, clearError };
}

interface UseAuctionJoinReturn {
  joint: boolean;
  isLoading: boolean;
  error: string | null;
  join: (auctionId: string) => Promise<void>;
  clearError: () => void;
}

export function useAuctionJoin(): UseAuctionJoinReturn {
  const [joint, setJoint] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const join = useCallback(async (auctionId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await api.joinAuction(auctionId);
      setJoint(true);
    } catch (requestError: unknown) {
      setError((requestError as APIError).message || 'Error al unirse a la licitación');
      throw requestError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);
  return { joint, isLoading, error, join, clearError };
}
