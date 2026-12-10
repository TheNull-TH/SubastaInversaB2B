import React, { useState } from 'react';

interface Offer {
  readonly auction: string;
  readonly status: 'En curso' | 'Ganada' | 'Perdida';
  readonly bestBid: string;
  readonly budget: string;
  readonly savings: string;
  readonly date: string;
}

const offers: Offer[] = [
  { auction: 'Solicitud de Componentes Electrónicos', status: 'En curso', bestBid: '$682.50', budget: '$730.00', savings: '6.5%', date: '14 May 2025' },
  { auction: 'Adquisición de Equipos de Cómputo', status: 'En curso', bestBid: '$28,400.00', budget: '$31,100.00', savings: '8.7%', date: '12 May 2025' },
  { auction: 'Servicios de Logística Nacional', status: 'En curso', bestBid: '$14,250.00', budget: '$15,500.00', savings: '8.1%', date: '10 May 2025' },
  { auction: 'Materiales de Oficina Q2', status: 'Ganada', bestBid: '$7,850.00', budget: '$8,500.00', savings: '7.6%', date: '04 May 2025' },
  { auction: 'Suministro de Embalaje Industrial', status: 'Ganada', bestBid: '$11,200.00', budget: '$12,400.00', savings: '9.7%', date: '28 Abr 2025' },
  { auction: 'Mobiliario Corporativo Ergonómico', status: 'Perdida', bestBid: '$42,100.00', budget: '$45,000.00', savings: '6.4%', date: '22 Abr 2025' },
  { auction: 'Licencias de Software Empresarial', status: 'Perdida', bestBid: '$58,900.00', budget: '$62,000.00', savings: '5.0%', date: '15 Abr 2025' },
  { auction: 'Mantenimiento Preventivo de Planta', status: 'Perdida', bestBid: '$19,500.00', budget: '$21,000.00', savings: '7.1%', date: '08 Abr 2025' },
];

const statusBadgeClasses: Record<string, string> = {
  'En curso': 'bg-primary-fixed text-on-primary-fixed-variant',
  'Ganada': 'bg-secondary-container text-on-secondary-container',
  'Perdida': 'bg-error-container text-on-error-container',
};

export function SupplierBidsPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<string>('all');

  const filteredOffers = offers.filter(o => activeTab === 'all' || o.status === activeTab);

  const tabs = [
    { label: 'Todas', value: 'all' },
    { label: 'En curso', value: 'En curso' },
    { label: 'Ganadas', value: 'Ganada' },
    { label: 'Perdidas', value: 'Perdida' },
  ];

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-surface-container-lowest border-r border-outline-variant z-30">
        <div className="flex items-center gap-3 px-6 h-16 border-b border-outline-variant shrink-0">
          <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">gavel</span>
          </div>
          <span className="font-headline-sm text-headline-sm text-primary tracking-tight leading-tight">Subastas Inversas B2B</span>
        </div>
        <nav aria-label="Navegación principal" className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-body-md text-body-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            <span>Panel de Control</span>
          </a>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-body-md text-body-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]">campaign</span>
            <span>Licitaciones para Ofertar</span>
          </a>
          <a aria-current="page" className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg bg-surface-container-low text-primary transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>local_offer</span>
            <span>Mis Ofertas</span>
          </a>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-body-md text-body-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]">history</span>
            <span>Historial</span>
          </a>
        </nav>
        <div className="p-4 border-t border-outline-variant shrink-0">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-surface-container-low transition-colors duration-150 cursor-pointer">
            <div className="w-9 h-9 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center font-label-md text-label-md shrink-0">AT</div>
            <div className="min-w-0 flex-1">
              <p className="font-label-lg text-label-lg text-on-surface truncate">Ana Torres</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">Proveedor</p>
            </div>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">unfold_more</span>
          </div>
        </div>
      </aside>

      {/* Mobile TopNavBar */}
      <header className="lg:hidden bg-surface-container-lowest border-b border-outline-variant sticky top-0 z-30">
        <div className="flex justify-between items-center w-full px-4 h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">gavel</span>
            </div>
            <span className="font-headline-sm text-headline-sm text-primary">Subastas Inversas B2B</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center font-label-sm text-label-sm">AT</div>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Top Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-headline-lg-mobile sm:font-headline-md text-headline-lg-mobile sm:text-headline-md text-on-surface">Mis Ofertas</h1>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                Supervisa el estado de tus postulaciones, ofertas ganadoras y ahorros generados en subastas inversas.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors duration-150" type="button">
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>

          {/* Summary KPI Cards */}
          <section aria-label="Resumen de métricas" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start justify-between">
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant">Licitaciones Activas</p>
                <p className="font-headline-lg text-headline-lg text-on-surface mt-2 tabular-nums">3</p>
                <p className="font-body-sm text-body-sm text-on-primary-fixed-variant mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">schedule</span>
                  <span>En curso actualmente</span>
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">gavel</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start justify-between">
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant">Ofertas Ganadas</p>
                <p className="font-headline-lg text-headline-lg text-on-surface mt-2 tabular-nums">2</p>
                <p className="font-body-sm text-body-sm text-on-secondary-container mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check_circle</span>
                  <span>Adjudicaciones confirmadas</span>
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">emoji_events</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start justify-between">
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant">Ahorro Total</p>
                <p className="font-headline-lg text-headline-lg text-on-surface mt-2 tabular-nums">$2,340</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">trending_down</span>
                  <span>Promedio 7.4% bajo presupuesto</span>
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-low text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">savings</span>
              </div>
            </div>
          </section>

          {/* Filter Tabs Bar */}
          <div className="border-b border-outline-variant">
            <div aria-label="Filtrar ofertas por estado" className="flex items-center gap-6 overflow-x-auto" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  aria-selected={activeTab === tab.value}
                  className={`pb-3 whitespace-nowrap transition-colors duration-150 ${
                    activeTab === tab.value
                      ? 'font-label-lg text-label-lg text-primary border-b-2 border-primary'
                      : 'font-body-md text-body-md text-on-surface-variant hover:text-on-surface border-b-2 border-transparent'
                  }`}
                  data-filter={tab.value}
                  role="tab"
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Data Table */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface border-b border-outline-variant">
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant" scope="col">Licitación</th>
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant" scope="col">Estado</th>
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant text-right" scope="col">Mejor Oferta</th>
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant text-right" scope="col">Presupuesto</th>
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant text-right" scope="col">Ahorro</th>
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant" scope="col">Fecha</th>
                    <th className="px-4 py-3.5 font-label-md text-label-md text-on-surface-variant text-right" scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredOffers.map((offer, index) => (
                    <tr key={index} className="hover:bg-surface-container-low transition-colors duration-150" data-status={offer.status}>
                      <td className="px-4 py-4 font-label-lg text-label-lg text-on-surface">{offer.auction}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg font-label-sm text-label-sm ${statusBadgeClasses[offer.status]}`}>
                          {offer.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-body-md text-body-md text-on-surface text-right tabular-nums">{offer.bestBid}</td>
                      <td className="px-4 py-4 font-body-md text-body-md text-on-surface-variant text-right tabular-nums">{offer.budget}</td>
                      <td className="px-4 py-4 font-label-md text-label-md text-on-secondary-container text-right tabular-nums">{offer.savings}</td>
                      <td className="px-4 py-4 font-body-md text-body-md text-on-surface-variant whitespace-nowrap">{offer.date}</td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <button className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container-low transition-colors duration-150" type="button">
                          Ver Detalle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="bg-surface-container-lowest border-t border-outline-variant mt-auto">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              © 2025 Subastas Inversas B2B. Todos los derechos reservados.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Seguridad SOC 2</a>
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Política de Privacidad</a>
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Términos de Servicio</a>
              <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Soporte Empresarial</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}