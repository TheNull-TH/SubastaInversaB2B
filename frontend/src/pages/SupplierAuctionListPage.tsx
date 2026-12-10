import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { api } from '../services/api.ts';
import type { Auction } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

export function SupplierAuctionListPage(): React.ReactElement {
  const navigate = useNavigate();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getAuctions()
      .then(setAuctions)
      .catch((requestError: unknown) => setError(
        getErrorMessage(requestError, 'No se pudieron cargar las licitaciones disponibles.'),
      ))
      .finally(() => setLoading(false));
  }, []);

  const joinAuction = async (auctionId: string) => {
    setJoiningId(auctionId);
    setError(null);
    try {
      await api.joinAuction(auctionId);
      navigate(`/auctions/${auctionId}`);
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'No fue posible inscribirse en la licitación.'));
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <AppShell title="Licitaciones disponibles">
      {error && <Alert className="mb-5" variant="danger">{error}</Alert>}
      {loading ? <SpinnerOverlay /> : auctions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-surface p-10 text-center">
          <p className="font-semibold">No hay licitaciones disponibles ahora.</p>
          <p className="mt-1 text-sm text-neutral-500">Las licitaciones abiertas o programadas aparecerán aquí.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {auctions.map((auction) => (
            <article className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={auction.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <span className="rounded-full bg-second-faint px-2.5 py-1 text-xs font-semibold text-second-default">
                    {auction.status === 'open' ? 'Abierta' : 'Programada'}
                  </span>
                  <h2 className="mt-3 text-lg font-semibold">{auction.title}</h2>
                  <p className="mt-1 text-sm text-neutral-600">{auction.description}</p>
                </div>
                <Button
                  disabled={joiningId !== null}
                  isLoading={joiningId === auction.id}
                  onClick={() => void joinAuction(auction.id)}
                  type="button"
                >
                  Inscribirse y abrir
                </Button>
              </div>
              <dl className="mt-5 grid gap-3 border-t border-neutral-200 pt-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-neutral-500">Presupuesto máximo</dt>
                  <dd className="mt-1 font-semibold">{formatMinorCurrency(auction.ceilingPriceMinor, auction.currencyCode)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Oferta más baja</dt>
                  <dd className="mt-1 font-semibold">
                    {auction.currentLowestOfferMinor === null
                      ? 'Sin ofertas'
                      : formatMinorCurrency(auction.currentLowestOfferMinor, auction.currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Cierre</dt>
                  <dd className="mt-1 font-semibold">{new Date(auction.endsAt).toLocaleString('es-PE')}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
