import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

type IconName = 'home' | 'list' | 'plus' | 'results' | 'history' | 'award';

interface NavigationItem {
  label: string;
  to: string;
  icon: IconName;
}

function NavigationIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    home: 'M3 10.5 12 3l9 7.5M5 9v11h14V9M9 20v-6h6v6',
    list: 'M4 6h.01M8 6h12M4 12h.01M8 12h12M4 18h.01M8 18h12',
    plus: 'M12 5v14m-7-7h14',
    results: 'M4 5h16M4 10h16M4 15h7m-7 4h7m4-4 2 2 4-4',
    history: 'M3 12a9 9 0 1 0 2.64-6.36L3 8m0-5v5h5m4-1v5l3 2',
    award: 'M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8M9 14l-2 7 5-3 5 3-2-7',
  };

  return (
    <svg aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}

export function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigation: NavigationItem[] = user?.role === 'requester'
    ? [
        { label: 'Panel principal', to: '/dashboard', icon: 'home' },
        { label: 'Mis licitaciones', to: '/auctions', icon: 'list' },
        { label: 'Crear licitación', to: '/auctions/create', icon: 'plus' },
        { label: 'Resultados', to: '/results', icon: 'results' },
      ]
    : user?.role === 'supplier'
      ? [
          { label: 'Panel principal', to: '/supplier-dashboard', icon: 'home' },
          { label: 'Ver licitaciones', to: '/supplier-auctions', icon: 'list' },
          { label: 'Licitaciones ganadas', to: '/supplier-won-auctions', icon: 'award' },
          { label: 'Historial de ofertas', to: '/supplier-bids', icon: 'history' },
        ]
      : user?.role === 'admin'
        ? [
            { label: 'Panel de supervisión', to: '/dashboard', icon: 'home' },
            { label: 'Licitaciones', to: '/auctions', icon: 'list' },
          ]
        : [];

  const userName = user?.fullName ?? 'Usuario';
  const userDetails = [userName, user?.companyName].filter(Boolean).join(' · ');
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-bg text-neutral-900">
      {mobileMenuOpen && (
        <button
          aria-label="Cerrar menú de navegación"
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={closeMobileMenu}
          type="button"
        />
      )}
      <aside
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-col overflow-hidden border-r border-neutral-200 bg-surface shadow-xl transition-all duration-200 lg:translate-x-0 lg:shadow-none ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'}`}
        id="main-navigation"
      >
        <div className={`flex h-20 shrink-0 items-center justify-between border-b border-neutral-200 px-4 ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}>
          <Link
            aria-label="NexoBid, ir al panel principal"
            className="flex min-w-0 items-center gap-3"
            onClick={closeMobileMenu}
            to={user?.role === 'supplier' ? '/supplier-dashboard' : '/dashboard'}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-default text-sm font-bold tracking-wide text-white">
              NB
            </span>
            <span className={`truncate text-xl font-bold tracking-tight text-primary-default ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              NexoBid
            </span>
          </Link>
          <button
            aria-label="Cerrar menú de navegación"
            className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-primary-default lg:hidden"
            onClick={closeMobileMenu}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
          <button
            aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            aria-expanded={!sidebarCollapsed}
            className="hidden rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-primary-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-default lg:inline-flex"
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            title={sidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d={sidebarCollapsed ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} />
            </svg>
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
          <ul className="space-y-1.5">
            {navigation.map((item) => {
              const isActive = location.pathname === item.to
                || (item.to === '/results' && /^\/auctions\/[^/]+\/results$/.test(location.pathname))
                || ((item.to === '/auctions' || item.to === '/supplier-auctions')
                  && /^\/auctions\/[^/]+$/.test(location.pathname));
              return (
                <li key={item.to}>
                  <Link
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-faint text-primary-default'
                        : 'text-neutral-600 hover:bg-neutral-100 hover:text-primary-default'
                    } ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}
                    onClick={closeMobileMenu}
                    title={sidebarCollapsed ? item.label : undefined}
                    to={item.to}
                  >
                    <NavigationIcon name={item.icon} />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={`shrink-0 border-t border-neutral-200 p-3 ${sidebarCollapsed ? 'lg:px-2' : ''}`}>
          <div
            aria-label={`Usuario: ${userDetails}`}
            className={`mb-3 flex min-w-0 items-center gap-3 rounded-xl px-2 py-2 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
            role="group"
            title={userDetails}
          >
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-second-faint text-sm font-bold text-second-default">
              {initials || 'U'}
            </span>
            <span className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              <span className="block truncate text-sm font-semibold text-neutral-800">{userName}</span>
              <span className="block truncate text-xs text-neutral-500">{user?.companyName ?? user?.role ?? ''}</span>
            </span>
          </div>
          <button
            aria-label="Cerrar sesión"
            className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600 ${
              sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''
            }`}
            onClick={handleLogout}
            title="Cerrar sesión"
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
            </svg>
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className={`min-h-screen transition-[padding] duration-200 ${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-neutral-200 bg-surface/95 px-4 backdrop-blur sm:px-6">
          <button
            aria-controls="main-navigation"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100"
            onClick={() => setMobileMenuOpen((open) => !open)}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
              {mobileMenuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
          <div className="min-w-0 lg:hidden">
            <span className="block text-lg font-bold tracking-tight text-primary-default">NexoBid</span>
            {title && <span className="block truncate text-xs text-neutral-500">{title}</span>}
          </div>
          <span className="hidden truncate text-base font-semibold text-neutral-800 lg:inline">
            {title ?? 'NexoBid'}
          </span>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
