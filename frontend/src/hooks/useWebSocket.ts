import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.ts';

export type AuctionSocketMessage =
  | {
      type: 'AUCTION_STATE';
      currentLowestOfferMinor: number | null;
      status: string;
      endsAt: string;
      anonymousNumber: number;
    }
  | {
      type: 'AUCTION_OPENED';
      startsAt: string;
      endsAt: string;
    }
  | {
      type: 'BID_ACCEPTED';
      amountMinor: number;
      anonymousNumber: number;
      sequence: number;
    }
  | { type: 'BID_REJECTED'; reason: string }
  | { type: 'AUCTION_EXTENDED'; endsAt: string }
  | {
      type: 'AUCTION_CLOSED';
      resultStatus: 'awarded' | 'no_bids';
      finalPriceMinor: number | null;
      savingsMinor: number | null;
    };

interface UseWebSocketResult {
  isConnected: boolean;
  message: AuctionSocketMessage | null;
  connectionError: string | null;
  sendBid: (amountMinor: number) => boolean;
}

function isSocketMessage(value: unknown): value is AuctionSocketMessage {
  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return false;
  }
  const message = value as Record<string, unknown>;

  switch (message.type) {
    case 'AUCTION_STATE':
      return (
        (message.currentLowestOfferMinor === null ||
          (typeof message.currentLowestOfferMinor === 'number' &&
            Number.isSafeInteger(message.currentLowestOfferMinor))) &&
        typeof message.status === 'string' &&
        typeof message.endsAt === 'string' &&
        typeof message.anonymousNumber === 'number' &&
        Number.isSafeInteger(message.anonymousNumber)
      );
    case 'AUCTION_OPENED':
      return typeof message.startsAt === 'string' && typeof message.endsAt === 'string';
    case 'BID_ACCEPTED':
      return (
        typeof message.amountMinor === 'number' &&
        Number.isSafeInteger(message.amountMinor) &&
        typeof message.anonymousNumber === 'number' &&
        Number.isSafeInteger(message.anonymousNumber) &&
        typeof message.sequence === 'number' &&
        Number.isSafeInteger(message.sequence)
      );
    case 'BID_REJECTED':
      return typeof message.reason === 'string';
    case 'AUCTION_EXTENDED':
      return typeof message.endsAt === 'string';
    case 'AUCTION_CLOSED':
      return (
        (message.resultStatus === 'awarded' || message.resultStatus === 'no_bids') &&
        (message.finalPriceMinor === null ||
          typeof message.finalPriceMinor === 'number') &&
        (message.savingsMinor === null || typeof message.savingsMinor === 'number')
      );
    default:
      return false;
  }
}

export function useWebSocket(
  auctionId: string | null,
  enabled: boolean,
): UseWebSocketResult {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [message, setMessage] = useState<AuctionSocketMessage | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    if (!auctionId || !enabled) {
      setIsConnected(false);
      return;
    }

    const token = api.getAccessToken();
    if (!token) {
      setConnectionError('La sesión expiró. Inicia sesión nuevamente.');
      return;
    }

    setConnectionError(null);
    setMessage(null);
    let disposed = false;
    const socket = new WebSocket(api.getWebSocketUrl(auctionId), ['auction.v1', token]);
    socketRef.current = socket;

    socket.addEventListener('open', () => setIsConnected(true));
    socket.addEventListener('message', (event) => {
      try {
        const data: unknown = JSON.parse(String(event.data));
        if (isSocketMessage(data)) {
          setMessage(data);
        }
      } catch {
        setConnectionError('La sala envió un mensaje no válido.');
      }
    });
    socket.addEventListener('error', () => {
      setConnectionError('No fue posible conectar con la sala de subasta.');
    });
    socket.addEventListener('close', (event) => {
      if (disposed) return;
      setIsConnected(false);
      if (event.code !== 1000 && event.code !== 1001) {
        setConnectionError('La conexión con la sala se cerró. Actualiza para volver a intentar.');
      }
    });

    return () => {
      disposed = true;
      socket.close(1000, 'Navegación');
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [auctionId, enabled]);

  const sendBid = useCallback((amountMinor: number) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    socket.send(JSON.stringify({ type: 'BID', amountMinor }));
    return true;
  }, []);

  return { isConnected, message, connectionError, sendBid };
}
