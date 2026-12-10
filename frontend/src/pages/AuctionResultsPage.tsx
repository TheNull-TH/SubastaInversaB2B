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
  const [contactModalOpen, setContactModalOpen] = useState(false);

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
  const winnerCompanyName = result.winnerCompanyName?.trim() || null;
  const canContactWinner =
    user?.role === 'requester' && hasWinner && winnerCompanyName !== null;
  const outcome = user?.role === 'supplier'
    ? result.isWinner ? 'Tu empresa obtuvo la oferta ganadora.' : 'La licitación finalizó.'
    : winnerCompanyName
      ? `Empresa ganadora: ${winnerCompanyName}`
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
            <dt className="text-sm text-neutral-500">
              {winnerCompanyName ? 'Empresa ganadora' : 'Identidad del ganador'}
            </dt>
            <dd className="mt-1 font-medium">
              {winnerCompanyName ?? (result.winnerAnonymousNumber === null
                ? 'Sin ganador'
                : `Proveedor #${result.winnerAnonymousNumber}`)}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          {canContactWinner && (
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary-default px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-default"
              onClick={() => setContactModalOpen(true)}
              type="button"
            >
              Contactar proveedor ganador
            </button>
          )}
          <Link className="inline-flex min-h-11 items-center rounded-lg border border-primary-default px-4 py-2 text-sm font-semibold text-primary-default hover:bg-primary-faint" to={`/auctions/${auction.id}`}>
            Ver detalle e historial
          </Link>
        </div>
      </section>
      {canContactWinner && contactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            aria-label="Cerrar modal de contacto"
            className="absolute inset-0 h-full w-full cursor-default bg-slate-950/60"
            onClick={() => setContactModalOpen(false)}
            type="button"
          />
          <section
            aria-labelledby="winner-contact-title"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-2xl border border-neutral-200 bg-surface p-6 shadow-2xl sm:p-8"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setContactModalOpen(false);
            }}
            role="dialog"
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-second-faint text-second-default" aria-hidden="true">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M5 12.5 9.5 17 19 7.5" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-primary-default" id="winner-contact-title">
              Contactar proveedor ganador
            </h2>
            <p className="mt-3 text-sm leading-6 text-neutral-700">
              Empresa ganadora: <strong>{winnerCompanyName}</strong>.
            </p>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
              Continúa el contacto por los canales que acuerdes con el proveedor.
            </p>
            <button
              autoFocus
              className="mt-6 w-full rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-default"
              onClick={() => setContactModalOpen(false)}
              type="button"
            >
              Cerrar
            </button>
          </section>
        </div>
      )}
    </AppShell>
  );
}
