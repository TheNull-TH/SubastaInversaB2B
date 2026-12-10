import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { api } from '../services/api.ts';
import type { Auction } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

const statusLabels: Record<Auction['status'], string> = {
  draft: 'Borrador',
  scheduled: 'Programada',
  open: 'Abierta',
  closed: 'Cerrada',
  cancelled: 'Cancelada',
};

export function AuctionListPage(): React.ReactElement {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getAuctions()
      .then(setAuctions)
      .catch((requestError: unknown) => setError(
        getErrorMessage(requestError, 'No se pudieron cargar las licitaciones.'),
      ))
      .finally(() => setLoading(false));
  }, []);

  const filteredAuctions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return auctions.filter((auction) =>
      !query || `${auction.title} ${auction.description}`.toLocaleLowerCase().includes(query),
    );
  }, [auctions, search]);

  return (
    <AppShell title="Mis licitaciones">
      {error && <Alert className="mb-5" variant="danger">{error}</Alert>}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <label className="w-full max-w-md text-sm font-medium text-neutral-700">
          Buscar por título o descripción
          <input
            className="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2"
            onChange={(event) => setSearch(event.target.value)}
            type="search"
            value={search}
          />
        </label>
        <Link className="rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to="/auctions/create">
          Crear licitación
        </Link>
      </div>

      {loading ? <SpinnerOverlay /> : filteredAuctions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-surface p-10 text-center text-sm text-neutral-600">
          {search ? 'No hay resultados para esa búsqueda.' : 'Todavía no tienes licitaciones registradas.'}
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredAuctions.map((auction) => (
            <article className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={auction.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-neutral-900">{auction.title}</h2>
                    <span className="rounded-full bg-primary-faint px-2.5 py-1 text-xs font-semibold text-primary-default">
                      {statusLabels[auction.status]}
                    </span>
                  </div>
                  <p className="max-w-3xl text-sm text-neutral-600">{auction.description}</p>
                </div>
                <Link className="shrink-0 rounded-lg border border-primary-default px-3 py-2 text-sm font-semibold text-primary-default hover:bg-primary-faint" to={`/auctions/${auction.id}`}>
                  Ver detalle
                </Link>
              </div>
              <dl className="mt-5 grid gap-3 border-t border-neutral-200 pt-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-neutral-500">Presupuesto máximo</dt>
                  <dd className="mt-1 font-semibold">{formatMinorCurrency(auction.ceilingPriceMinor, auction.currencyCode)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Decremento mínimo</dt>
                  <dd className="mt-1 font-semibold">{formatMinorCurrency(auction.minimumDecrementMinor, auction.currencyCode)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Fecha de cierre</dt>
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
