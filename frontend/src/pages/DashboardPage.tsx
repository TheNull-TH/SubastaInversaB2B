import { useCallback, useEffect, useState } from 'react';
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
  status: 'Abierta' | 'Programada' | 'Cerrada';
  basePrice: number;
}

const mockAuctions: AuctionRow[] = [
  { id: '1', title: 'Suministro de Equipos de Cómputo', createdAt: '14 May 2025', status: 'Abierta', basePrice: 45000 },
  { id: '2', title: 'Servicios de Logística Nacional', createdAt: '18 May 2025', status: 'Programada', basePrice: 18500 },
  { id: '3', title: 'Materiales de Oficina Q3', createdAt: '10 May 2025', status: 'Abierta', basePrice: 6200 },
  { id: '4', title: 'Mobiliario Corporativo', createdAt: '02 May 2025', status: 'Cerrada', basePrice: 32000 },
];

export function DashboardPage(): React.ReactElement {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [auctions, setAuctions] = useState<AuctionRow[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAuctions(mockAuctions);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const handleSidebarToggle = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

  const statusColor: Record<string, 'success' | 'warning' | 'slate'> = {
    Abierta: 'success',
    Programada: 'warning',
    Cerrada: 'slate',
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0d1c2e] font-sans flex flex-col lg:flex-row">
      {/* ── Mobile Sidebar Backdrop ──────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#0d1c2e]/40 z-30 lg:hidden transition-opacity"
          onClick={handleSidebarToggle}
        />
      )}

      {/* ── Left Sidebar ─────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#ffffff] border-r border-[#c4c5d5] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Logo */}
          <div className="h-16 px-6 flex items-center justify-between border-b border-[#c4c5d5]">
            <a className="flex items-center gap-3" href="#">
              <span className="w-8 h-8 rounded-lg bg-[#00288e] flex items-center justify-center text-white">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M2 8l10-6 10 6-10 6L2 8z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 16l10 6 10-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.5"
                  />
                </svg>
              </span>
              <span className="text-sm font-semibold text-[#00288e] tracking-tight">Subastas Inversas</span>
            </a>
            <button
              className="lg:hidden text-[#64748b] hover:text-[#0d1c2e] p-1 hover:bg-[#eff4ff] rounded transition-colors"
              onClick={handleSidebarToggle}
              type="button"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-1">
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#dde1ff] text-[#00288e] font-semibold transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
              </svg>
              Panel
            </a>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#444653] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Crear Licitación
            </a>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#444653] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Mis Licitaciones
            </a>
          </nav>
        </div>

        {/* User Profile */}
        <div className="p-4 border-t border-[#c4c5d5]">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-10 h-10 rounded-full bg-[#00288e] flex items-center justify-center text-white font-semibold">
              CM
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-[#0d1c2e] truncate">Carlos Mendoza</p>
              <p className="text-xs text-[#64748b] truncate">Solicitante (Compra)</p>
            </div>
          </div>
          <button
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[#64748b] hover:bg-[#ffdad6] hover:text-[#930009] transition-colors"
            type="button"
            onClick={handleLogout}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Main Content ────────────────────────────────────────── */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-20 h-16 bg-[#ffffff] border-b border-[#c4c5d5] px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors"
              onClick={handleSidebarToggle}
              type="button"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <h1 className="text-lg font-semibold text-[#0d1c2e]">Panel de Control</h1>
          </div>
          <button
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00288e] text-white font-semibold hover:bg-[#3a42b0] transition-colors"
            onClick={() => navigate('/auctions/create')}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Crear Licitación
          </button>
        </header>

        {/* Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {loading ? (
            <Spinner size="lg" />
          ) : (
            <>
              {/* 4 KPI Cards */}
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-semibold text-[#64748b]">Licitaciones activas</span>
                    <svg className="w-5 h-5 text-[#00288e]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                    </svg>
                  </div>
                  <p className="text-3xl font-bold text-[#00288e]">5</p>
                </Card>

                <Card className="flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-semibold text-[#64748b]">Total licitaciones</span>
                    <svg className="w-5 h-5 text-[#64748b]" viewBox="0 0 24 24" fill="none">
                      <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <p className="text-3xl font-bold text-[#0d1c2e]">23</p>
                </Card>

                <Card className="flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-semibold text-[#64748b]">Mejor ahorro del mes</span>
                    <svg className="w-5 h-5 text-[#006a63]" viewBox="0 0 24 24" fill="none">
                      <path d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <p className="text-3xl font-bold text-[#006a63]">S/ 12,450</p>
                </Card>

                <Card className="flex flex-col justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#0d1c2e] mb-2">Hola, Carlos</p>
                    <p className="text-xs text-[#64748b]">Bienvenido a tu espacio de compras.</p>
                  </div>
                  <div className="mt-4">
                    <Badge variant="secondary" size="md">
                      Solicitante (Compra)
                    </Badge>
                  </div>
                </Card>
              </section>

              {/* Recent Auctions Table */}
              <section className="rounded-xl border border-[#c4c5d5] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#c4c5d5] flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0d1c2e]">Licitaciones recientes</h2>
                  <a className="text-sm font-semibold text-[#00288e] hover:underline transition-colors" href="#">
                    Ver todas
                  </a>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#eff4ff] border-b border-[#c4c5d5]">
                        <th className="px-6 py-3 text-sm font-semibold text-[#64748b]">Título</th>
                        <th className="px-6 py-3 text-sm font-semibold text-[#64748b]">Fecha</th>
                        <th className="px-6 py-3 text-sm font-semibold text-[#64748b]">Estado</th>
                        <th className="px-6 py-3 text-sm font-semibold text-[#64748b] text-right">Precio base</th>
                        <th className="px-6 py-3 text-sm font-semibold text-[#64748b] text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#c4c5d5]">
                      {auctions.map((auction) => (
                        <tr key={auction.id} className="hover:bg-[#eff4ff] transition-colors">
                          <td className="px-6 py-4 font-semibold text-[#0d1c2e]">{auction.title}</td>
                          <td className="px-6 py-4 text-sm text-[#444653]">{auction.createdAt}</td>
                          <td className="px-6 py-4">
                            <Badge variant={statusColor[auction.status]}>
                              {auction.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-[#0d1c2e] text-right">
                            S/ {auction.basePrice.toLocaleString('es-PE')}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <a
                              className="inline-flex items-center gap-1 text-sm font-semibold text-[#00288e] hover:text-[#3755c3] transition-colors"
                              href="#"
                            >
                              Ver detalle
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                                <path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                <path d="M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-[#ffffff] border-t border-[#c4c5d5] mt-auto">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
            <p className="text-xs text-[#64748b]">
              © 2025 Subastas Inversas B2B
              <span className="hidden sm:inline ml-1">· Todos los derechos reservados.</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">
                Seguridad SOC 2
              </a>
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">
                Política de Privacidad
              </a>
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">
                Términos de Servicio
              </a>
              <a className="text-xs text-[#64748b] hover:text-[#00288e] transition-colors" href="#">
                Soporte Empresarial
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}