import { useState, useCallback, useEffect, useRef } from 'react';
import type { Auction, Bid } from '../types/auth.ts';

interface UseWebSocketReturn {
  isConnected: boolean;
  lastBid: Bid | null;
  lastAuctionUpdate: Auction | null;
  subscribeToAuction: (auctionId: string) => void;
  unsubscribeFromAuction: (auctionId: string) => void;
  disconnect: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [lastBid, setLastBid] = useState<Bid | null>(null);
  const [lastAuctionUpdate, setLastAuctionUpdate] = useState<Auction | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const subscriptionsRef = useRef<Set<string>>(new Set());

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(`ws://${window.location.host}/ws`);

      ws.onopen = () => {
        setIsConnected(true);
        for (const auctionId of subscriptionsRef.current) {
          ws.send(JSON.stringify({ type: 'subscribe', auctionId }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as { type: string; auctionId: string; data: Bid | Auction };
          if (message.type === 'new_bid') {
            setLastBid(message.data as Bid);
          } else if (message.type === 'auction_update') {
            setLastAuctionUpdate(message.data as Auction);
          }
        } catch {
          // Ignore malformed WebSocket messages
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        const timeout = window.setTimeout(() => {
          reconnectTimeoutRef.current = window.setTimeout(connect, 3000);
        }, 100);
        window.clearTimeout(timeout);
      };

      ws.onerror = () => {
        try { ws.close(); } catch { /* ignore */ }
      };

      wsRef.current = ws;
    } catch {
      /* silent fail */
    }
  }, []);

  const subscribeToAuction = useCallback((auctionId: string) => {
    subscriptionsRef.current.add(auctionId);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'subscribe', auctionId }));
    } else {
      connect();
    }
  }, [connect]);

  const unsubscribeFromAuction = useCallback((auctionId: string) => {
    subscriptionsRef.current.delete(auctionId);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'unsubscribe', auctionId }));
    }
  }, []);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      window.clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  }, []);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    lastBid,
    lastAuctionUpdate,
    subscribeToAuction,
    unsubscribeFromAuction,
    disconnect,
  };
}