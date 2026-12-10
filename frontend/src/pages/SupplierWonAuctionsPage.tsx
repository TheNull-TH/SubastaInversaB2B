import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { api } from '../services/api.ts';
import type { WonAuction } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

export function SupplierWonAuctionsPage(): React.ReactElement {
  const [auctions, setAuctions] = useState<WonAuction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.getWonAuctions()
      .then((items) => {
        if (active) setAuctions(items);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError, 'No se pudieron cargar las licitaciones ganadas.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  return (
    <AppShell title="Licitaciones ganadas">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-primary-default">Licitaciones ganadas</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Resultados adjudicados a la empresa asociada a tu cuenta.
        </p>
      </div>
      {error && <Alert className="mb-5" variant="danger">{error}</Alert>}
      {loading ? <SpinnerOverlay /> : error ? null : auctions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-surface p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-second-faint text-second-default" aria-hidden="true">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8M9 14l-2 7 5-3 5 3-2-7" />
            </svg>
          </div>
          <p className="mt-4 font-semibold">Aún no tienes licitaciones ganadas</p>
          <p className="mt-1 text-sm text-neutral-500">
            Cuando tu empresa gane una licitación, su resultado aparecerá aquí.
          </p>
          <Link className="mt-5 inline-flex rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to="/supplier-auctions">
            Ver licitaciones disponibles
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {auctions.map((auction) => (
            <article className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={auction.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <span className="rounded-full bg-second-faint px-2.5 py-1 text-xs font-semibold text-second-default">
                    Ganada
                  </span>
                  <h2 className="mt-3 text-lg font-semibold text-neutral-900">{auction.title}</h2>
                </div>
                <Link
                  className="shrink-0 rounded-lg border border-primary-default px-3 py-2 text-sm font-semibold text-primary-default hover:bg-primary-faint"
                  to={`/auctions/${auction.id}`}
                >
                  Ver detalles
                </Link>
              </div>
              <dl className="mt-5 grid gap-3 border-t border-neutral-200 pt-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-neutral-500">Oferta ganadora</dt>
                  <dd className="mt-1 text-lg font-semibold text-second-default">
                    {formatMinorCurrency(auction.winningOfferMinor, auction.currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Fecha de finalización</dt>
                  <dd className="mt-1 font-semibold">
                    {new Date(auction.closedAt).toLocaleString('es-PE')}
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
