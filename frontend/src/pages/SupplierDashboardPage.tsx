import React, { useState } from 'react';

export function SupplierDashboardPage(): React.ReactElement {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const auctions = [
    {
      name: 'Suministro de Equipos de Cómputo',
      status: 'Abierta',
      budget: 'S/ 45,000',
      suppliers: 8,
    },
    {
      name: 'Servicios de Logística Nacional',
      status: 'Programada',
      budget: 'S/ 18,500',
      suppliers: 5,
    },
    {
      name: 'Mobiliario Corporativo para Oficinas',
      status: 'Abierta',
      budget: 'S/ 32,000',
      suppliers: 12,
    },
  ];

  return (
    <div className="bg-background text-on-background antialiased min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Top Header */}
      <header className="lg:hidden bg-surface-container-lowest border-b border-outline-variant px-4 h-16 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary text-2xl">gavel</span>
          <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight">Subastas Inversas</span>
        </div>
        <button aria-label="Abrir menú" className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low transition-colors" type="button" onClick={() => setMobileMenuOpen(true)}>
          <span className="material-symbols-outlined">menu</span>
        </button>
      </header>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-on-background/40 z-40 lg:hidden">
          <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-surface-container-lowest border-r border-outline-variant flex flex-col justify-between shrink-0 transform -translate-x-0 transition-transform duration-200 ease-in-out">
            <div>
              <div className="h-16 px-6 flex items-center justify-between border-b border-outline-variant">
                <a className="flex items-center gap-2.5" href="#">
                  <span className="material-symbols-outlined text-primary text-2xl">gavel</span>
                  <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight">Subastas Inversas</span>
                </a>
                <button aria-label="Cerrar menú" className="lg:hidden p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low" type="button" onClick={() => setMobileMenuOpen(false)}>
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>
              <nav aria-label="Navegación principal" className="p-4 space-y-1.5">
                <a className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-xl">dashboard</span>
                  <span>Panel</span>
                </a>
                <a className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-xl">add_circle</span>
                  <span>Crear Licitación</span>
                </a>
                <a className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-xl">assignment</span>
                  <span>Mis Licitaciones</span>
                </a>
                <a aria-current="page" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg bg-primary-fixed text-primary transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-xl" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>storefront</span>
                  <span>Licitaciones para Ofertar</span>
                </a>
              </nav>
            </div>
            <div className="p-4 border-t border-outline-variant bg-surface-container-lowest">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-label-lg text-label-lg shrink-0">AT</div>
                <div className="min-w-0 flex-1">
                  <p className="font-label-lg text-label-lg text-on-surface truncate">Ana Torres</p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-low text-primary font-label-sm text-label-sm mt-0.5">Proveedor</span>
                </div>
              </div>
              <a className="flex items-center gap-2.5 px-3 py-2 rounded-lg font-body-md text-body-md text-on-surface-variant hover:bg-surface-container-low hover:text-error transition-colors duration-150" href="#">
                <span className="material-symbols-outlined text-lg">logout</span>
                <span>Cerrar sesión</span>
              </a>
            </div>
          </aside>
          <div className="fixed inset-0 bg-on-background/40" onClick={() => setMobileMenuOpen(false)}></div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-surface-container-lowest border-r border-outline-variant z-30">
        <div className="h-16 px-6 flex items-center justify-between border-b border-outline-variant">
          <a className="flex items-center gap-2.5" href="#">
            <span className="material-symbols-outlined text-primary text-2xl">gavel</span>
            <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight">Subastas Inversas</span>
          </a>
        </div>
        <nav aria-label="Navegación principal" className="p-4 space-y-1.5">
          <a className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-xl">dashboard</span>
            <span>Panel</span>
          </a>
          <a className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-xl">add_circle</span>
            <span>Crear Licitación</span>
          </a>
          <a className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-xl">assignment</span>
            <span>Mis Licitaciones</span>
          </a>
          <a aria-current="page" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label-lg text-label-lg bg-primary-fixed text-primary transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-xl" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>storefront</span>
            <span>Licitaciones para Ofertar</span>
          </a>
        </nav>
        <div className="p-4 border-t border-outline-variant bg-surface-container-lowest">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-label-lg text-label-lg shrink-0">AT</div>
            <div className="min-w-0 flex-1">
              <p className="font-label-lg text-label-lg text-on-surface truncate">Ana Torres</p>
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-low text-primary font-label-sm text-label-sm mt-0.5">Proveedor</span>
            </div>
          </div>
          <a className="flex items-center gap-2.5 px-3 py-2 rounded-lg font-body-md text-body-md text-on-surface-variant hover:bg-surface-container-low hover:text-error transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-lg">logout</span>
            <span>Cerrar sesión</span>
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen">
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 max-w-7xl w-full mx-auto">
          {/* Page Header */}
          <header className="mb-8">
            <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">Panel de Proveedor</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mt-1">Licitaciones disponibles y métricas de participación</p>
          </header>

          {/* 3 KPI Cards */}
          <section aria-label="Métricas de participación" className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 mb-8">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start justify-between">
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant">Licitaciones abiertas</p>
                <p className="font-headline-lg text-headline-lg text-primary tabular-nums mt-2">12</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined">gavel</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start justify-between">
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant">En las que participé</p>
                <p className="font-headline-lg text-headline-lg text-surface-tint tabular-nums mt-2">7</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-surface-tint shrink-0">
                <span className="material-symbols-outlined">how_to_vote</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start justify-between">
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant">Ganadas este mes</p>
                <p className="font-headline-lg text-headline-lg text-secondary tabular-nums mt-2">3</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-secondary-container flex items-center justify-center text-secondary shrink-0">
                <span className="material-symbols-outlined">emoji_events</span>
              </div>
            </div>
          </section>

          {/* Licitaciones disponibles Section */}
          <section aria-labelledby="licitaciones-heading" className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-5 border-b border-outline-variant">
              <h2 className="font-headline-sm text-headline-sm text-on-surface" id="licitaciones-heading">
                Licitaciones disponibles
              </h2>
              <span className="font-label-md text-label-md text-on-surface-variant">
                3 licitaciones activas
              </span>
            </div>
            <div className="space-y-4">
              {/* Auction Card 1 */}
              <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 hover:border-primary-fixed-dim hover:shadow-sm transition-all duration-150 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      Suministro de Equipos de Cómputo
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                      Abierta
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-on-surface-variant font-body-md text-body-md">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-lg text-outline">payments</span>
                      <span>Presupuesto: <strong className="font-label-lg text-on-surface tabular-nums">S/ 45,000</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-lg text-outline">group</span>
                      <span>{auctions[0].suppliers} proveedores</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end shrink-0">
                  <a className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150" href="#">
                    <span>Ver licitación</span>
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </a>
                </div>
              </article>

              {/* Auction Card 2 */}
              <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 hover:border-primary-fixed-dim hover:shadow-sm transition-all duration-150 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      Servicios de Logística Nacional
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm">
                      Programada
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-on-surface-variant font-body-md text-body-md">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-lg text-outline">payments</span>
                      <span>Presupuesto: <strong className="font-label-lg text-on-surface tabular-nums">S/ 18,500</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-lg text-outline">group</span>
                      <span>{auctions[1].suppliers} proveedores</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end shrink-0">
                  <a className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors duration-150" href="#">
                    <span>Ver detalles</span>
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </a>
                </div>
              </article>

              {/* Auction Card 3 */}
              <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 hover:border-primary-fixed-dim hover:shadow-sm transition-all duration-150 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      Mobiliario Corporativo para Oficinas
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                      Abierta
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-on-surface-variant font-body-md text-body-md">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-lg text-outline">payments</span>
                      <span>Presupuesto: <strong className="font-label-lg text-on-surface tabular-nums">S/ 32,000</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-lg text-outline">group</span>
                      <span>{auctions[2].suppliers} proveedores</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end shrink-0">
                  <a className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150" href="#">
                    <span>Ver licitación</span>
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </a>
                </div>
              </article>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="bg-surface-container-lowest border-t border-outline-variant mt-auto">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              © 2025 Subastas Inversas B2B. Todos los derechos reservados.
            </p>
            <nav aria-label="Enlaces legales y soporte" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Seguridad SOC 2</a>
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Política de Privacidad</a>
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Términos de Servicio</a>
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Soporte Empresarial</a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}