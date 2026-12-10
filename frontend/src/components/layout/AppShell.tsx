import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';

interface AppShellProps {
  title: string;
  children: ReactNode;
}

export function AppShell({ title, children }: AppShellProps): React.ReactElement {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navigation = user?.role === 'supplier'
    ? [{ label: 'Licitaciones disponibles', to: '/supplier-auctions' }]
    : [
        { label: 'Panel', to: '/dashboard' },
        { label: 'Licitaciones', to: '/auctions' },
        ...(user?.role === 'requester'
          ? [{ label: 'Crear licitación', to: '/auctions/create' }]
          : []),
      ];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg text-neutral-900">
      <header className="border-b border-neutral-200 bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link className="flex items-center gap-3" to="/">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-default text-white" aria-hidden="true">
              <span className="material-symbols-outlined">gavel</span>
            </span>
            <span className="font-semibold text-primary-default">Subastas Inversas B2B</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-4" aria-label="Navegación principal">
            {navigation.map((item) => (
              <Link
                className="rounded-md px-2 py-1 text-sm font-medium text-neutral-700 hover:bg-primary-faint hover:text-primary-default"
                key={item.to}
                to={item.to}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{user?.fullName}</p>
              <p className="text-xs capitalize text-neutral-500">{user?.companyName}</p>
            </div>
            <button
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
              onClick={handleLogout}
              type="button"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight text-primary-default">{title}</h1>
        {children}
      </main>
      <footer className="border-t border-neutral-200 bg-surface px-4 py-5 text-center text-xs text-neutral-500">
        Plataforma de licitaciones empresariales · Importes administrados por la API
      </footer>
    </div>
  );
}
