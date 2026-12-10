import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { SpinnerOverlay } from '../components/ui/Spinner.tsx';
import { api } from '../services/api.ts';
import type { Auction, AuctionResult } from '../types/auth.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { getErrorMessage } from '../utils/errors.ts';
import { formatMinorCurrency } from '../utils/money.ts';

export function AuctionResultsPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [auction, setAuction] = useState<Auction | null>(null);
  const [result, setResult] = useState<AuctionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('La licitación indicada no es válida.');
      setLoading(false);
      return;
    }

    Promise.all([api.getAuction(id), api.getAuctionResult(id)])
      .then(([auctionData, resultData]) => {
        setAuction(auctionData);
        setResult(resultData);
      })
      .catch((requestError: unknown) => setError(
        getErrorMessage(requestError, 'No se pudieron cargar los resultados.'),
      ))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <AppShell title="Resultados"><SpinnerOverlay /></AppShell>;
  }
  if (error || !auction || !result) {
    return (
      <AppShell title="Resultados">
        <Alert variant="danger">{error ?? 'El resultado no está disponible.'}</Alert>
        {id && <Link className="mt-4 inline-block text-sm font-semibold text-primary-default hover:underline" to={`/auctions/${id}`}>Volver a la licitación</Link>}
      </AppShell>
    );
  }

  const hasWinner = result.resultStatus === 'awarded';
  const outcome = user?.role === 'supplier'
    ? result.isWinner ? 'Tu empresa obtuvo la oferta ganadora.' : 'La licitación finalizó.'
    : result.winnerAnonymousNumber === null
      ? 'La licitación finalizó sin ofertas.'
      : `Oferta ganadora: Proveedor #${result.winnerAnonymousNumber}`;

  return (
    <AppShell title="Resultados de la licitación">
      <section className="mx-auto max-w-3xl rounded-xl border border-neutral-200 bg-surface p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-second-default">
          {auction.title}
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-primary-default">
          {hasWinner ? 'Licitación adjudicada' : 'Licitación sin ofertas'}
        </h2>
        <p className="mt-2 text-neutral-600">{outcome}</p>
        <dl className="mt-8 grid gap-5 border-t border-neutral-200 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-neutral-500">Precio final</dt>
            <dd className="mt-1 text-xl font-semibold">
              {formatMinorCurrency(result.finalPriceMinor, auction.currencyCode)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-neutral-500">Ahorro frente al presupuesto</dt>
            <dd className="mt-1 text-xl font-semibold text-second-default">
              {formatMinorCurrency(result.savingsMinor, auction.currencyCode)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-neutral-500">Cerrada</dt>
            <dd className="mt-1 font-medium">{new Date(result.closedAt).toLocaleString('es-PE')}</dd>
          </div>
          <div>
            <dt className="text-sm text-neutral-500">Identidad del ganador</dt>
            <dd className="mt-1 font-medium">
              {result.winnerAnonymousNumber === null
                ? 'Sin ganador'
                : `Proveedor #${result.winnerAnonymousNumber}`}
            </dd>
          </div>
        </dl>
        <p className="mt-6 rounded-lg bg-neutral-100 p-3 text-xs text-neutral-600">
          Los resultados disponibles en esta vista no muestran nombres ni empresas de los competidores.
        </p>
        <Link className="mt-6 inline-flex rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to={`/auctions/${auction.id}`}>
          Ver detalle e historial
        </Link>
      </section>
    </AppShell>
  );
}
