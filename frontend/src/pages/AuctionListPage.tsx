import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Spinner } from '../components/ui/Spinner.tsx';

interface AuctionRow {
  id: string;
  title: string;
  createdAt: string;
  status: 'Abierta' | 'Programada' | 'Cerrada' | 'Borrador';
  basePrice: number;
}

const mockAuctions: AuctionRow[] = [
  { id: '1', title: 'Suministro de Equipos de Cómputo', createdAt: '14 May 2025', status: 'Abierta', basePrice: 45000 },
  { id: '2', title: 'Servicios de Logística Nacional', createdAt: '18 May 2025', status: 'Programada', basePrice: 18500 },
  { id: '3', title: 'Materiales de Oficina Q3', createdAt: '10 May 2025', status: 'Abierta', basePrice: 6200 },
  { id: '4', title: 'Mobiliario Corporativo', createdAt: '02 May 2025', status: 'Cerrada', basePrice: 32000 },
  { id: '5', title: 'Licencias de Software Empresarial', createdAt: '25 Abr 2025', status: 'Cerrada', basePrice: 12000 },
  { id: '6', title: 'Servicios de Consultoría TI', createdAt: '28 Abr 2025', status: 'Borrador', basePrice: 25000 },
];

interface FilterState {
  query: string;
  status: string;
  dateRange: string;
}

export function AuctionListPage(): React.ReactElement {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>({ query: '', status: 'Todos', dateRange: 'Todos los períodos' });
  const [auctions, setAuctions] = useState<AuctionRow[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAuctions(mockAuctions);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const filteredAuctions = useMemo(() => {
    return auctions.filter((a) => {
      const matchesQuery = !filters.query || a.title.toLowerCase().includes(filters.query.toLowerCase());
      const matchesStatus = filters.status === 'Todos' || a.status === filters.status;
      return matchesQuery && matchesStatus;
    });
  }, [auctions, filters]);

  const handleSidebarToggle = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

  const totalRecords = 23;
  const itemsShowing = filteredAuctions.length;

  const statusColors: Record<string, { class: string; textClass: string }> = {
    Abierta: { class: 'bg-[#006a63]/10 text-[#0f766e]' },
    Programada: { class: 'bg-[#ffb59a]/30 text-[#872d00]' },
    Cerrada: { class: 'bg-[#dce9ff]/60 text-[#444653]' },
    Borrador: { class: 'bg-[#dde1ff] text-[#00288e]' },
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0d1c2e] font-sans flex flex-col">
      {/* Mobile Sideba�� Backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-[#233144]/40 z-30 lg:hidden" onClick={handleSidebarToggle} />
      )}

      {/* Left Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#c4c5d5] flex flex-col justify-between transition-transform duration-200 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-[#c4c5d5]">
            <a className="flex items-center gap-2.5 text-[#00288e]" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-base font-semibold tracking-tight">Subastas Inversas</span>
            </a>
            <button className="lg:hidden text-[#64748b] hover:text-[#0d1c2e] p-1 hover:bg-[#eff4ff] rounded transition-colors" onClick={handleSidebarToggle} type="button">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>

          <nav className="p-4 space-y-1.5">
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" /></svg>
              Panel
            </a>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              Crear Licitación
            </a>
            <a aria-current="page" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#dde1ff] text-[#00288e] font-semibold" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Mis Licitaciones
            </a>
          </nav>
        </div>

        {/* User Profile */}
        <div className="p-4 border-t border-[#c4c5d5]">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-10 h-10 rounded-full bg-[#00288e] flex items-center justify-center text-white font-semibold shrink-0">CM</span>
            <div className="min-w-0">
              <p className="font-semibold text-[#0d1c2e] truncate">Carlos Mendoza</p>
              <p className="text-xs text-[#64748b] truncate">Solicitante (Compra)</p>
            </div>
          </div>
          <button className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#dc2626] transition-colors" onClick={handleLogout} type="button">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64 flex flex-col min-h-screen flex-1">
        {/* Mobile Top Bar */}
        <header className="lg:hidden h-16 bg-white border-b border-[#c4c5d5] px-4 flex items-center justify-between sticky top-0 z-20">
          <button className="p-2 -ml-2 rounded-lg text-[#64748b] hover:bg-[#eff4ff]" onClick={handleSidebarToggle} type="button">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          <span className="text-base font-semibold text-[#00288e]">Subastas Inversas</span>
          <div className="w-8" />
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-lg font-semibold text-[#0d1c2e]">Mis Licitaciones</h1>
              <p className="text-sm text-[#64748b] mt-1">Administra, monitorea y audita tus procesos de subasta inversa.</p>
            </div>
            <div className="flex items-center gap-3">
              <select className="appearance-none bg-white border border-[#c4c5d5] text-[#0d1c2e] font-semibold rounded-lg pl-3 pr-9 py-2 focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e] cursor-pointer" onChange={(e) => {}} value="">
                <option value="">Todas las vistas</option>
                <option value="active">Solo activas</option>
                <option value="recent">Últimos 30 días</option>
              </select>
              <button className="inline-flex items-center gap-2 bg-[#00288e] hover:bg-[#3a42b0] text-white font-semibold px-5 py-2 rounded-full transition-colors" onClick={() => navigate('/auctions/create')}>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                Crear Licitación
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <Card className="mb-6 pb-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 relative">
                <svg className="w-5 h-5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <input
                  className="w-full pl-10 pr-4 py-2 border border-[#c4c5d5] rounded-lg text-sm placeholder:text-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                  placeholder="Buscar licitaciones..."
                  type="text"
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                />
              </div>
              <div className="md:col-span-3 relative">
                <select
                  className="w-full appearance-none bg-white border border-[#c4c5d5] rounded-lg pl-3 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e] cursor-pointer"
                  value={filters.status}
                  onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                >
                  <option value="Todos">Estado: Todos</option>
                  <option value="Abierta">Abierta</option>
                  <option value="Programada">Programada</option>
                  <option value="Cerrada">Cerrada</option>
                  <option value="Borrador">Borrador</option>
                </select>
                <svg className="w-4.5 h-4.5 text-[#64748b] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none"><path d="M19 9l-7 7-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <div className="md:col-span-4 relative">
                <svg className="w-4.5 h-4.5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <select
                  className="w-full appearance-none bg-white border border-[#c4c5d5] rounded-lg pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00288e] cursor-pointer"
                  value={filters.dateRange}
                  onChange={(e) => setFilters((prev) => ({ ...prev, dateRange: e.target.value }))}
                >
                  <option value="Todos los períodos">Últimos 60 días</option>
                  <option value="may">Mayo 2025</option>
                  <option value="apr">Abril 2025</option>
                </select>
                <svg className="w-4.5 h-4.5 text-[#64748b] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none"><path d="M19 9l-7 7-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            </div>
          </Card>

          {/* Table */}
          <Card className="overflow-hidden">
            {loading ? (
              <div className="px-6 py-12 flex justify-center"><Spinner size="lg" /></div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#eff4ff] border-b border-[#c4c5d5]">
                        <th className="px-6 py-3.5 text-sm font-semibold text-[#64748b]">Título</th>
                        <th className="px-6 py-3.5 text-sm font-semibold text-[#64748b]">Fecha</th>
                        <th className="px-6 py-3.5 text-sm font-semibold text-[#64748b]">Estado</th>
                        <th className="px-6 py-3.5 text-sm font-semibold text-[#64748b] text-right">Presupuesto</th>
                        <th className="px-6 py-3.5 text-sm font-semibold text-[#64748b] text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#c4c5d5]">
                      {filteredAuctions.map((auction) => (
                        <tr key={auction.id} className="hover:bg-[#eff4ff]/40 transition-colors">
                          <td className="px-6 py-4 font-semibold text-[#0d1c2e]">{auction.title}</td>
                          <td className="px-6 py-4 text-sm text-[#64748b] font-mono">{auction.createdAt}</td>
                          <td className="px-6 py-4">
                            {(() => {
                              const c = statusColors[auction.status] || statusColors.Cerrada;
                              return <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${c.class}`}>{auction.status}</span>;
                            })()}
                          </td>
                          <td className="px-6 py-4 font-semibold text-[#0d1c2e] text-right font-mono">
                            S/ {auction.basePrice.toLocaleString('es-PE')}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center justify-end gap-3">
                              <a className="inline-flex items-center gap-1 text-sm font-semibold text-[#00288e] hover:text-[#3755c3] transition-colors" href="#">
                                Ver detalle
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                              </a>
                              <button className="p-1 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors">
                                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="currentColor">
                                  <circle cx="12" cy="5" r="1.5" />
                                  <circle cx="12" cy="12" r="1.5" />
                                  <circle cx="12" cy="19" r="1.5" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredAuctions.length === 0 && (
                  <div className="px-6 py-12 text-center">
                    <svg className="w-9 h-9 text-[#64748b] mx-auto mb-2" viewBox="0 0 24 24" fill="none">
                      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" /><path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M8 11h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <p className="font-semibold text-[#0d1c2e]">No se encontraron licitaciones</p>
                    <p className="text-sm text-[#64748b] mt-1">Intenta ajustar los filtros o términos de búsqueda.</p>
                  </div>
                )}

                {/* Pagination */}
                <div className="px-6 py-3.5 border-t border-[#c4c5d5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs text-[#64748b]">
                    Mostrando <span className="font-semibold text-[#0d1c2e]">1-{itemsShowing}</span> de <span className="font-semibold text-[#0d1c2e]">{totalRecords}</span>
                  </p>
                  <div className="inline-flex items-center gap-2">
                    <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#c4c5d5] bg-white text-xs font-semibold text-[#64748b] opacity-50 cursor-not-allowed" disabled type="button">
                      Anterior
                    </button>
                    <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#c4c5d5] bg-white text-xs font-semibold text-[#64748b] hover:bg-[#eff4ff] transition-colors" type="button">
                      Siguiente
                    </button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-[#c4c5d5] mt-auto">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
            <p className="text-xs text-[#64748b]">© 2025 Subastas Inversas B2B · Todos los derechos reservados.</p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">Seguridad SOC 2</a>
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">Política de Privacidad</a>
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">Términos de Servicio</a>
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">Soporte Empresarial</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}