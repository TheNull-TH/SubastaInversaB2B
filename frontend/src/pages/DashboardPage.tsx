import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { Auction } from '../types/auth.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

function statusLabel(status: Auction['status']): string {
  const labels: Record<Auction['status'], string> = {
    draft: 'Borrador',
    scheduled: 'Programada',
    open: 'Abierta',
    closed: 'Cerrada',
    cancelled: 'Cancelada',
  };
  return labels[status];
}

export function DashboardPage(): React.ReactElement {
  const { user } = useAuth();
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
        if (active) setError(getErrorMessage(requestError, 'No se pudieron cargar las licitaciones.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const counts = {
    open: auctions.filter((auction) => auction.status === 'open').length,
    scheduled: auctions.filter((auction) => auction.status === 'scheduled').length,
    closed: auctions.filter((auction) => auction.status === 'closed').length,
  };

  return (
    <AppShell title="Panel de licitaciones">
      {error && <Alert className="mb-5" variant="danger">{error}</Alert>}
      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Abiertas', value: counts.open },
          { label: 'Programadas', value: counts.scheduled },
          { label: 'Cerradas', value: counts.closed },
        ].map((item) => (
          <div className="rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm" key={item.label}>
            <p className="text-sm text-neutral-500">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold text-primary-default">{item.value}</p>
          </div>
        ))}
      </section>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Actividad reciente</h2>
          <p className="text-sm text-neutral-600">Información consultada directamente desde la API.</p>
        </div>
        <div className="flex gap-2">
          <Link className="rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to="/auctions">
            Ver licitaciones
          </Link>
        </div>
      </div>

      {loading ? (
        <SpinnerOverlay />
      ) : auctions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-surface p-10 text-center">
          <p className="font-medium">Todavía no hay licitaciones para mostrar.</p>
          <p className="mt-1 text-sm text-neutral-500">Las licitaciones aparecerán aquí cuando estén registradas.</p>
          {user?.role === 'requester' && (
            <Link className="mt-5 inline-flex rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white" to="/auctions/create">
              Crear licitación
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-neutral-100 text-neutral-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Licitación</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Cierre</th>
                <th className="px-4 py-3 font-semibold">Oferta más baja</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {auctions.slice(0, 6).map((auction) => (
                <tr key={auction.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{auction.title}</p>
                    <p className="mt-1 max-w-md truncate text-xs text-neutral-500">{auction.description}</p>
                  </td>
                  <td className="px-4 py-3">{statusLabel(auction.status)}</td>
                  <td className="px-4 py-3">{new Date(auction.endsAt).toLocaleString('es-PE')}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {auction.currentLowestOfferMinor === null
                      ? 'Sin ofertas'
                      : formatMinorCurrency(auction.currentLowestOfferMinor, auction.currencyCode)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link className="font-semibold text-primary-default hover:underline" to={`/auctions/${auction.id}`}>
                      Abrir
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
