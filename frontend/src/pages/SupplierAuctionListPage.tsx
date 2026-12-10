import React, { useState, useEffect } from 'react';

const auctionsData: AuctionCardData[] = [
  {
    id: 'LIC-2024-0089', title: 'Solicitud de Componentes Electrónicos - LIC-2024-0089',
    description: 'Suministro de microcontroladores, sensores industriales y placas de circuito impreso para línea de ensamblaje.',
    status: 'Abierta', countdown: 'Cierra en 02h 14m', bestBid: '$682.50 USD',
    itemsCount: 3, bidsCount: 5, suppliersCount: 12,
  },
  {
    id: 'LIC-2024-0092', title: 'Adquisición de Equipos de Cómputo - LIC-2024-0092',
    description: 'Renovación de estaciones de trabajo corporativas, monitores 4K y periféricos con garantía extendida de 3 años.',
    status: 'Abierta', countdown: 'Cierra en 05h 40m', bestBid: '$28,400.00 USD',
    itemsCount: 4, bidsCount: 9, suppliersCount: 18,
  },
  {
    id: 'LIC-2024-0095', title: 'Servicios de Logística Nacional - LIC-2024-0095',
    description: 'Transporte de carga consolidada y distribución refrigerada entre centros logísticos principales durante el Q3.',
    status: 'Abierta', countdown: 'Cierra en 14h 05m', bestBid: '$14,250.00 USD',
    itemsCount: 2, bidsCount: 7, suppliersCount: 9,
  },
  {
    id: 'LIC-2024-0101', title: 'Materiales de Oficina Q3 - LIC-2024-0101',
    description: 'Abastecimiento trimestral de papelería corporativa, tóneres originales y suministros generales para 5 sedes.',
    status: 'Programada', startIn: 'Inicia en 2 días', budget: '$8,500.00 USD',
    itemsCount: 12, bidsCount: 0, suppliersCount: 15,
  },
  {
    id: 'LIC-2024-0104', title: 'Mobiliario Corporativo Ergonómico - LIC-2024-0104',
    description: 'Sillas ergonómicas certificadas, escritorios ajustables en altura y mamparas acústicas para nuevas oficinas.',
    status: 'Programada', startIn: 'Inicia en 4 días', budget: '$45,000.00 USD',
    itemsCount: 5, bidsCount: 0, suppliersCount: 11,
  },
  {
    id: 'LIC-2024-0108', title: 'Licencias de Software Empresarial - LIC-2024-0108',
    description: 'Renovación anual de licenciamiento para suite de productividad, ciberseguridad endpoint y respaldo en la nube.',
    status: 'Programada', startIn: 'Inicia en 6 días', budget: '$62,000.00 USD',
    itemsCount: 3, bidsCount: 0, suppliersCount: 7,
  },
];

interface AuctionCardData {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly status: 'Abierta' | 'Programada';
  readonly countdown?: string;
  readonly startIn?: string;
  readonly bestBid?: string;
  readonly budget?: string;
  readonly itemsCount: number;
  readonly bidsCount: number;
  readonly suppliersCount: number;
}

export function SupplierAuctionListPage(): React.ReactElement {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('Todas');
  const [filteredAuctions, setFilteredAuctions] = useState<AuctionCardData[]>([...auctionsData]);
  const [visibleCount, setVisibleCount] = useState(auctionsData.length);

  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();
    let filtered: AuctionCardData[] = auctionsData;
    if (activeFilter !== 'Todas') {
      filtered = filtered.filter(a => a.status === activeFilter);
    }
    if (query) {
      filtered = filtered.filter(a => a.title.toLowerCase().includes(query) || a.description.toLowerCase().includes(query));
    }
    setFilteredAuctions(filtered);
    setVisibleCount(filtered.length);
  }, [searchQuery, activeFilter]);

  const handleFilterClick = (filter: string) => {
    setActiveFilter(filter);
  };

  return (
    <div className="bg-background text-on-surface min-h-screen flex flex-col">
      {/* Mobile Top Header */}
      <header className="lg:hidden bg-surface-container-lowest border-b border-outline-variant px-4 h-16 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">gavel</span>
          </div>
          <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight">Subastas Inversas B2B</span>
        </div>
        <button aria-label="Abrir menú" className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low transition-colors" type="button" onClick={() => setMobileMenuOpen(true)}>
          <span className="material-symbols-outlined">menu</span>
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-on-surface/40 z-40 lg:hidden">
          {/* Sidebar */}
          <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-surface-container-lowest border-r border-outline-variant flex flex-col justify-between transform -translate-x-0 transition-transform duration-200 ease-in-out">
            <div>
              <div className="h-16 px-5 flex items-center gap-3 border-b border-outline-variant">
                <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">gavel</span>
                </div>
                <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight leading-tight">Subastas Inversas B2B</span>
              </div>
              <nav aria-label="Navegación principal" className="p-4 space-y-1.5">
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label-lg text-label-lg transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-[20px]">dashboard</span>
                  <span>Panel de Control</span>
                </a>
                <a aria-current="page" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary-fixed text-primary font-label-lg text-label-lg transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-[20px]" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>gavel</span>
                  <span>Licitaciones para Ofertar</span>
                </a>
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label-lg text-label-lg transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-[20px]">description</span>
                  <span>Mis Ofertas</span>
                </a>
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label-lg text-label-lg transition-colors duration-150" href="#">
                  <span className="material-symbols-outlined text-[20px]">history</span>
                  <span>Historial</span>
                </a>
              </nav>
            </div>
            <div className="p-4 border-t border-outline-variant bg-surface-container-lowest">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-lg text-label-lg shrink-0">AT</div>
                  <div className="min-w-0">
                    <p className="font-label-lg text-label-lg text-on-surface truncate">Ana Torres</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant truncate">Proveedor</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors" title="Configuración" type="button">
                    <span className="material-symbols-outlined text-[18px]">settings</span>
                  </button>
                  <button className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors" title="Cerrar sesión" type="button">
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
          <div className="fixed inset-0 bg-on-surface/40" onClick={() => setMobileMenuOpen(false)}></div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 hidden lg:flex lg:w-64 bg-surface-container-lowest border-r border-outline-variant flex-col">
        <div>
          <div className="h-16 px-5 flex items-center gap-3 border-b border-outline-variant">
            <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">gavel</span>
            </div>
            <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight leading-tight">Subastas Inversas B2B</span>
          </div>
          <nav aria-label="Navegación principal" className="p-4 space-y-1.5">
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label-lg text-label-lg transition-colors duration-150" href="#">
              <span className="material-symbols-outlined text-[20px]">dashboard</span>
              <span>Panel de Control</span>
            </a>
            <a aria-current="page" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary-fixed text-primary font-label-lg text-label-lg transition-colors duration-150" href="#">
              <span className="material-symbols-outlined text-[20px]" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>gavel</span>
              <span>Licitaciones para Ofertar</span>
            </a>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label-lg text-label-lg transition-colors duration-150" href="#">
              <span className="material-symbols-outlined text-[20px]">description</span>
              <span>Mis Ofertas</span>
            </a>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label-lg text-label-lg transition-colors duration-150" href="#">
              <span className="material-symbols-outlined text-[20px]">history</span>
              <span>Historial</span>
            </a>
          </nav>
        </div>
        <div className="p-4 border-t border-outline-variant bg-surface-container-lowest">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-lg text-label-lg shrink-0">AT</div>
              <div className="min-w-0">
                <p className="font-label-lg text-label-lg text-on-surface truncate">Ana Torres</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate">Proveedor</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors" title="Configuración" type="button">
                <span className="material-symbols-outlined text-[18px]">settings</span>
              </button>
              <button className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors" title="Cerrar sesión" type="button">
                <span className="material-symbols-outlined text-[18px]">logout</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64 flex-1 flex flex-col min-h-screen">
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {/* Top Section: Title, Search & Filters */}
          <div className="mb-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight">Licitaciones para Ofertar</h1>
                <p className="font-body-md text-body-md text-on-surface-variant mt-1">Explore las subastas inversas activas y programadas disponibles para su empresa.</p>
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant">
              <div className="relative flex-1 max-w-md">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
                <input
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-outline-variant bg-surface-container-lowest font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container transition-shadow"
                  id="search-input"
                  placeholder="Buscar licitaciones..."
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div aria-label="Filtrar por estado" className="flex items-center gap-2" role="group">
                {['Todas', 'Abierta', 'Programada'].map((filter) => (
                  <button
                    key={filter}
                    className={`px-4 h-10 rounded-lg font-label-lg text-label-lg transition-colors duration-150 ${
                      activeFilter === filter
                        ? 'bg-primary-container text-on-primary'
                        : 'bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low'
                    }`}
                    data-filter={filter}
                    type="button"
                    onClick={() => handleFilterClick(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Auction Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[24px]" id="auctions-grid" ref={(el) => {
            if (el && visibleCount === 0) {
              // empty state logic handled by visibleCount
            }
          }}>
            {filteredAuctions.map((auction) => (
              <article
                key={auction.id}
                className="auction-card bg-surface-container-lowest border border-outline-variant rounded-xl p-[24px] flex flex-col justify-between hover:border-primary-fixed-dim transition-colors duration-150"
                data-status={auction.status}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                      {auction.status}
                    </span>
                    <span className="inline-flex items-center gap-1 font-label-md text-label-md text-tertiary tabular-nums">
                      <span className="material-symbols-outlined text-[16px]">timer</span>
                      {auction.countdown ?? auction.startIn}
                    </span>
                  </div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface mb-2">{auction.title}</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-5 line-clamp-2">{auction.description}</p>
                </div>
                <div className="pt-4 border-t border-outline-variant space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">{auction.status === 'Abierta' ? 'Mejor oferta actual' : 'Presupuesto referencial'}</p>
                      <p className="font-headline-sm text-headline-sm text-on-surface tabular-nums">{auction.bestBid ?? auction.budget}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-body-sm text-body-sm text-on-surface-variant">{auction.itemsCount} ítems &middot; {auction.bidsCount} ofertas</p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center justify-end gap-1 mt-0.5">
                        <span className="material-symbols-outlined text-[14px]">group</span>
                        {auction.suppliersCount} proveedores
                      </p>
                    </div>
                  </div>
                  <button className="w-full h-10 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150 flex items-center justify-center gap-2" type="button">
                    <span>Unirse a Licitación</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Empty State */}
          {visibleCount === 0 && (
            <div className="hidden bg-surface-container-lowest border border-outline-variant rounded-xl p-12 text-center mt-6" >
              <span className="material-symbols-outlined text-[40px] text-on-surface-variant mb-3">search_off</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">No se encontraron licitaciones</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">Intente ajustar los filtros o el término de búsqueda.</p>
            </div>
          )}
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