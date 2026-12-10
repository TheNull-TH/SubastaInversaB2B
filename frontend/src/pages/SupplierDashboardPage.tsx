import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { api } from '../services/api.ts';
import type { Auction } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

export function SupplierDashboardPage(): React.ReactElement {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.getAuctions()
      .then((items) => {
        if (active) setAuctions(items);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError, 'No se pudieron cargar las licitaciones.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const openCount = auctions.filter((auction) => auction.status === 'open').length;
  const scheduledCount = auctions.filter((auction) => auction.status === 'scheduled').length;

  return (
    <AppShell title="Panel del proveedor">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-default">Panel del proveedor</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Sigue las oportunidades abiertas y próximas de la plataforma.
          </p>
        </div>
        <Link className="rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to="/supplier-auctions">
          Ver licitaciones
        </Link>
      </div>
      {error && <Alert className="mb-5" variant="danger">{error}</Alert>}
      {loading ? <SpinnerOverlay /> : (
        <>
          <section className="mb-8 grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Licitaciones abiertas', value: openCount },
              { label: 'Próximas licitaciones', value: scheduledCount },
            ].map((item) => (
              <div className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={item.label}>
                <p className="text-sm text-neutral-500">{item.label}</p>
                <p className="mt-2 text-3xl font-semibold text-primary-default">{item.value}</p>
              </div>
            ))}
          </section>
          {auctions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-surface p-10 text-center">
              <p className="font-semibold">No hay oportunidades disponibles ahora.</p>
              <p className="mt-1 text-sm text-neutral-500">
                Las licitaciones abiertas o programadas aparecerán aquí.
              </p>
            </div>
          ) : (
            <section>
              <h2 className="mb-4 text-lg font-semibold">Oportunidades recientes</h2>
              <div className="grid gap-4">
                {auctions.slice(0, 4).map((auction) => (
                  <article className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={auction.id}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <span className="rounded-full bg-second-faint px-2.5 py-1 text-xs font-semibold text-second-default">
                          {auction.status === 'open' ? 'Abierta' : 'Programada'}
                        </span>
                        <h3 className="mt-3 text-lg font-semibold">{auction.title}</h3>
                        <p className="mt-1 text-sm text-neutral-600">{auction.description}</p>
                      </div>
                      <Link className="shrink-0 rounded-lg border border-primary-default px-3 py-2 text-sm font-semibold text-primary-default hover:bg-primary-faint" to="/supplier-auctions">
                        Ver oportunidad
                      </Link>
                    </div>
                    <dl className="mt-5 grid gap-3 border-t border-neutral-200 pt-4 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-neutral-500">Presupuesto máximo</dt>
                        <dd className="mt-1 font-semibold">
                          {formatMinorCurrency(auction.ceilingPriceMinor, auction.currencyCode)}
                        </dd>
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
                        <dd className="mt-1 font-semibold">
                          {new Date(auction.endsAt).toLocaleString('es-PE')}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </AppShell>
  );
}
