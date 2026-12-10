import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BidCountdownTimer } from '../components/bids/BidCountdownTimer.tsx';
import { BidPriceLine } from '../components/charts/BidPriceLine.tsx';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useWebSocket } from '../hooks/useWebSocket.ts';
import { api } from '../services/api.ts';
import type { Auction, AuctionBid } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency, minorToMajor, parseMajorCurrency } from '../utils/money.ts';

const statusLabels: Record<Auction['status'], string> = {
  draft: 'Borrador',
  scheduled: 'Programada',
  open: 'Abierta',
  closed: 'Cerrada',
  cancelled: 'Cancelada',
};

export function AuctionDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<AuctionBid[]>([]);
  const [joined, setJoined] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [bidValue, setBidValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [liveLowestOffer, setLiveLowestOffer] = useState<number | null>(null);
  const [liveEndsAt, setLiveEndsAt] = useState<string | null>(null);
  const [ownAnonymousNumber, setOwnAnonymousNumber] = useState<number | null>(null);

  const socketEnabled = user?.role === 'supplier' && joined && auction?.status === 'open';
  const { isConnected, message, connectionError, sendBid } = useWebSocket(
    id ?? null,
    socketEnabled,
  );
  const currentLowestOffer = liveLowestOffer ?? auction?.currentLowestOfferMinor ?? null;
  const endsAt = liveEndsAt ?? auction?.endsAt ?? '';

  const refresh = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const current = await api.getAuction(id);
      setAuction(current);
      setLiveLowestOffer(current.currentLowestOfferMinor);
      setLiveEndsAt(current.endsAt);
      if (user?.role !== 'supplier' || joined) {
        setBids(await api.getAuctionBids(id));
      } else {
        setBids([]);
      }
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'No se pudo cargar la licitación.'));
    } finally {
      setLoading(false);
    }
  }, [id, joined, user?.role]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!id || !auction || auction.status === 'closed' || auction.status === 'cancelled') {
      return;
    }
    const timer = window.setInterval(() => {
      api.getAuction(id)
        .then((current) => {
          setAuction(current);
          setLiveLowestOffer(current.currentLowestOfferMinor);
          setLiveEndsAt(current.endsAt);
          if (current.status === 'closed') {
            if (user?.role !== 'supplier' || joined) {
              api.getAuctionBids(id).then(setBids).catch((requestError: unknown) => {
                setError(getErrorMessage(requestError, 'No se pudo cargar el historial.'));
              });
            }
          }
        })
        .catch((requestError: unknown) => {
          setError(getErrorMessage(requestError, 'No se pudo actualizar la licitación.'));
        });
    }, 5_000);
    return () => window.clearInterval(timer);
  }, [auction, id, joined, user?.role]);

  useEffect(() => {
    if (!message || !id) return;
    if (message.type === 'AUCTION_STATE') {
      setLiveLowestOffer(message.currentLowestOfferMinor);
      setLiveEndsAt(message.endsAt);
      setOwnAnonymousNumber(message.anonymousNumber);
    } else if (message.type === 'AUCTION_OPENED') {
      setAuction((current) => current ? { ...current, status: 'open' } : current);
      setLiveEndsAt(message.endsAt);
      setNotice('La licitación está abierta para recibir ofertas.');
    } else if (message.type === 'BID_ACCEPTED') {
      setLiveLowestOffer(message.amountMinor);
      setNotice(`Proveedor #${message.anonymousNumber} presentó una oferta válida.`);
      api.getAuctionBids(id)
        .then(setBids)
        .catch((requestError: unknown) => setError(
          getErrorMessage(requestError, 'La oferta se aceptó, pero no se pudo actualizar el historial.'),
        ));
      if (message.anonymousNumber === ownAnonymousNumber) setBidValue('');
    } else if (message.type === 'BID_REJECTED') {
      setError(message.reason);
    } else if (message.type === 'AUCTION_EXTENDED') {
      setLiveEndsAt(message.endsAt);
      setNotice('El cierre se extendió por una oferta válida.');
    } else if (message.type === 'AUCTION_CLOSED') {
      setAuction((current) => current ? { ...current, status: 'closed' } : current);
      setNotice('La licitación cerró; los resultados ya están disponibles.');
      void refresh();
    }
  }, [id, message, ownAnonymousNumber, refresh]);

  const joinAuction = async () => {
    if (!id) return;
    setJoining(true);
    setError(null);
    try {
      const participation = await api.joinAuction(id);
      setJoined(true);
      setOwnAnonymousNumber(participation.anonymousNumber);
      setNotice(participation.alreadyParticipating
        ? `Ya participas como Proveedor #${participation.anonymousNumber}.`
        : `Inscripción confirmada como Proveedor #${participation.anonymousNumber}.`);
      setBids(await api.getAuctionBids(id));
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'No fue posible inscribirse.'));
    } finally {
      setJoining(false);
    }
  };

  const handleBid = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auction) return;
    setError(null);
    const amountMinor = parseMajorCurrency(bidValue, auction.currencyCode);
    if (amountMinor === null) {
      setError('Ingresa un importe válido.');
      return;
    }
    if (!sendBid(amountMinor)) {
      setError('La sala no está conectada. Espera a que se establezca la conexión.');
    }
  };

  const ownBids = useMemo(() => bids.filter((bid) => bid.isOwn), [bids]);
  const ownBestBid = ownBids.reduce<number | null>(
    (best, bid) => best === null || bid.amountMinor < best ? bid.amountMinor : best,
    null,
  );
  const supplierStatus = user?.role !== 'supplier'
    ? null
    : ownBestBid === null
      ? 'Sin oferta'
      : ownBestBid === currentLowestOffer
        ? 'Ganando'
        : 'Superado';

  if (loading) {
    return <AppShell title="Licitación"><SpinnerOverlay /></AppShell>;
  }
  if (!auction) {
    return (
      <AppShell title="Licitación">
        <Alert variant="danger">{error ?? 'No se encontró la licitación.'}</Alert>
      </AppShell>
    );
  }

  const chartData = bids.map((bid, index) => ({
    x: index,
    amount: minorToMajor(bid.amountMinor, bid.currencyCode),
    supplier: `Proveedor #${bid.anonymousNumber}`,
    time: new Date(bid.createdAt).toLocaleTimeString('es-PE'),
  }));

  return (
    <AppShell title="Sala de licitación">
      {error && <Alert className="mb-4" variant="danger">{error}</Alert>}
      {notice && <Alert className="mb-4" variant="success">{notice}</Alert>}
      {connectionError && <Alert className="mb-4" variant="warning">{connectionError}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-surface p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-second-default">Información de la licitación</p>
                <h2 className="mt-2 text-xl font-semibold text-primary-default">{auction.title}</h2>
              </div>
              <span className="rounded-full bg-primary-faint px-3 py-1 text-sm font-semibold text-primary-default">
                {statusLabels[auction.status]}
              </span>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-neutral-700">{auction.description}</p>
            <dl className="mt-5 grid gap-4 border-t border-neutral-200 pt-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-neutral-500">Presupuesto máximo</dt>
                <dd className="mt-1 font-semibold">{formatMinorCurrency(auction.ceilingPriceMinor, auction.currencyCode)}</dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500">Decremento mínimo</dt>
                <dd className="mt-1 font-semibold">{formatMinorCurrency(auction.minimumDecrementMinor, auction.currencyCode)}</dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500">Inicio</dt>
                <dd className="mt-1 font-semibold">{new Date(auction.startsAt).toLocaleString('es-PE')}</dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500">Cierre actual</dt>
                <dd className="mt-1 font-semibold">{new Date(endsAt).toLocaleString('es-PE')}</dd>
              </div>
            </dl>
          </section>

          <section className="overflow-hidden rounded-xl border border-neutral-200 bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <div>
                <h2 className="font-semibold">Historial de ofertas</h2>
                <p className="text-xs text-neutral-500">Los competidores se muestran solo con número anónimo.</p>
              </div>
              <span className="text-sm text-neutral-500">{bids.length} ofertas</span>
            </div>
            {bids.length === 0 ? (
              <p className="p-6 text-sm text-neutral-500">
                {user?.role === 'supplier' && !joined
                  ? 'Inscríbete para consultar el historial y participar.'
                  : 'Todavía no hay ofertas registradas.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="bg-neutral-100 text-neutral-600">
                    <tr>
                      <th className="px-5 py-3">Proveedor</th>
                      <th className="px-5 py-3">Oferta</th>
                      <th className="px-5 py-3">Hora</th>
                      <th className="px-5 py-3">Secuencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {bids.map((bid) => (
                      <tr key={bid.sequence} className={bid.isOwn ? 'bg-second-faint/50' : ''}>
                        <td className="px-5 py-3">
                          {bid.isOwn ? 'Tú · ' : ''}Proveedor #{bid.anonymousNumber}
                        </td>
                        <td className="px-5 py-3 font-semibold tabular-nums">
                          {formatMinorCurrency(bid.amountMinor, bid.currencyCode)}
                        </td>
                        <td className="px-5 py-3 text-neutral-600">{new Date(bid.createdAt).toLocaleTimeString('es-PE')}</td>
                        <td className="px-5 py-3 tabular-nums">#{bid.sequence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {bids.length > 1 && (
            <section className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-semibold">Evolución de precios</h2>
              <BidPriceLine
                data={chartData}
                baseBudget={minorToMajor(auction.ceilingPriceMinor, auction.currencyCode)}
                bestOffer={minorToMajor(
                  currentLowestOffer ?? auction.ceilingPriceMinor,
                  auction.currencyCode,
                )}
              />
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <section className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Resumen de subasta</h2>
              <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'animate-pulse bg-second-default' : 'bg-neutral-300'}`} />
            </div>
            {auction.status === 'open' && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold uppercase text-neutral-500">Tiempo restante</p>
                <BidCountdownTimer deadline={Date.parse(endsAt)} />
              </div>
            )}
            <div className="space-y-3 border-y border-neutral-200 py-4">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-neutral-600">Oferta más baja</span>
                <strong className="text-second-default">
                  {formatMinorCurrency(currentLowestOffer, auction.currencyCode)}
                </strong>
              </div>
              {supplierStatus && (
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-neutral-600">Tu estado</span>
                  <strong>{supplierStatus}</strong>
                </div>
              )}
              {ownAnonymousNumber !== null && (
                <p className="text-xs text-neutral-500">Tu número: Proveedor #{ownAnonymousNumber}</p>
              )}
            </div>

            {user?.role === 'supplier' && auction.status === 'scheduled' && (
              <p className="mt-4 text-sm text-neutral-600">
                Podrás ofertar desde {new Date(auction.startsAt).toLocaleString('es-PE')}.
              </p>
            )}
            {user?.role === 'supplier' && auction.status !== 'closed' && auction.status !== 'cancelled' && !joined && (
              <Button className="mt-4 w-full" disabled={joining} isLoading={joining} onClick={() => void joinAuction()} type="button">
                Inscribirse en la licitación
              </Button>
            )}
            {user?.role === 'supplier' && auction.status === 'open' && joined && (
              <form className="mt-5 space-y-3" onSubmit={handleBid}>
                <Input
                  label={`Nueva oferta (${auction.currencyCode})`}
                  min="0.01"
                  onChange={(event) => setBidValue(event.target.value)}
                  required
                  step="0.01"
                  type="number"
                  value={bidValue}
                />
                <p className="text-xs text-neutral-500">
                  Reduce la oferta vigente en al menos {formatMinorCurrency(auction.minimumDecrementMinor, auction.currencyCode)}. Puedes reducirla más; el servidor valida cada oferta.
                </p>
                <Button className="w-full" disabled={!isConnected} type="submit">
                  Enviar oferta
                </Button>
                <p className="text-center text-xs text-neutral-500">
                  {isConnected ? 'Conectado a la sala en tiempo real' : 'Conectando con la sala…'}
                </p>
              </form>
            )}
            {auction.status === 'closed' && (
              <Link className="mt-4 inline-flex w-full justify-center rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to={`/auctions/${auction.id}/results`}>
                Ver resultados
              </Link>
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
