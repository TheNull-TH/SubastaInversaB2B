import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';

export function SupplierBidsPage(): React.ReactElement {
  return (
    <AppShell title="Mis ofertas">
      <section className="rounded-xl border border-neutral-200 bg-surface p-6">
        <h2 className="text-lg font-semibold">Historial por licitación</h2>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">
          El historial y tu estado de competencia se muestran dentro de cada sala usando datos persistidos por la API.
        </p>
        <Link className="mt-5 inline-flex rounded-lg bg-primary-default px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" to="/supplier-auctions">
          Ver licitaciones disponibles
        </Link>
      </section>
    </AppShell>
  );
}
