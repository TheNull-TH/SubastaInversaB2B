import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { api } from '../services/api.ts';
import type { Auction } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

export function AuctionResultsListPage(): React.ReactElement {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.getAuctions({ status: 'closed' })
      .then((items) => {
        if (active) setAuctions(items);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError, 'No se pudieron cargar los resultados.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  return (
    <AppShell title="Resultados">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-primary-default">Resultados de licitaciones</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Consulta los resultados de las licitaciones cerradas de tu empresa.
        </p>
      </div>
      {error && <Alert className="mb-5" variant="danger">{error}</Alert>}
      {loading ? <SpinnerOverlay /> : auctions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-surface p-10 text-center">
          <p className="font-semibold">Aún no hay resultados disponibles.</p>
          <p className="mt-1 text-sm text-neutral-500">
            Las licitaciones cerradas aparecerán aquí.
          </p>
          <Link className="mt-5 inline-flex rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to="/auctions">
            Ver mis licitaciones
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {auctions.map((auction) => (
            <article className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={auction.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-600">
                    Cerrada
                  </span>
                  <h2 className="mt-3 text-lg font-semibold">{auction.title}</h2>
                  <p className="mt-1 text-sm text-neutral-600">{auction.description}</p>
                </div>
                <Link
                  className="shrink-0 rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
                  to={`/auctions/${auction.id}/results`}
                >
                  Ver resultado
                </Link>
              </div>
              <dl className="mt-5 grid gap-3 border-t border-neutral-200 pt-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-neutral-500">Presupuesto máximo</dt>
                  <dd className="mt-1 font-semibold">
                    {formatMinorCurrency(auction.ceilingPriceMinor, auction.currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Cierre programado</dt>
                  <dd className="mt-1 font-semibold">
                    {new Date(auction.endsAt).toLocaleString('es-PE')}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
