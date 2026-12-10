import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

import { Badge } from '../components/ui/Badge.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Spinner } from '../components/ui/Spinner.tsx';

interface ItemRow {
  id: string;
  name: string;
  quantity: number;
  price: number;
  description: string;
}

interface BudgetSummary {
  subtotal: number;
  tax: number;
  total: number;
}

export function CreateAuctionPage(): React.ReactElement {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [auctionType, setAuctionType] = useState<'standard' | 'sealed'>('standard');
  const [currency, setCurrency] = useState<string>('PEN');
  const [minIncrement, setMinIncrement] = useState<string>('100');
  const [deadline, setDeadline] = useState('');

  // Items
  const [items, setItems] = useState<ItemRow[]>([
    { id: '1', name: 'Laptop Dell Precision 5570', quantity: 10, price: 2150.00, description: 'Intel Core i7-12800H, 32GB RAM DDR5, SSD NVMe 1TB, ProSupport 3 años' },
    { id: '2', name: 'Monitores 27 pulgadas', quantity: 20, price: 380.00, description: 'Panel IPS QHD 2560x1440, USB-C 65W, base ergonómica' },
  ]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const toggleSidebar = useCallback(() => setSidebarOpen((p) => !p), []);
  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

  const handleAddItem = useCallback(() => {
    const id = String(items.length + 1);
    setItems((prev) => [
      ...prev,
      { id, name: '', quantity: 1, price: 0, description: '' },
    ]);
  }, [items.length]);

  const handleUpdateItem = useCallback((id: string, field: keyof ItemRow, value: string | number) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  }, []);

  const handleDeleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const summary: BudgetSummary = useMemo(() => {
    const subtotal = items.reduce((sum, it) => sum + it.quantity * it.price, 0);
    const tax = subtotal * 0.18;
    return { subtotal, tax, total: subtotal + tax };
  }, [items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!title || !description || !deadline) {
        setError('Completa los campos marcados con *');
        setLoading(false);
        return;
      }
      const hasEmptyItems = items.some((i) => !i.name);
      if (hasEmptyItems) {
        setError('Todos los items deben tener nombre');
        setLoading(false);
        return;
      }
      await new Promise<void>((resolve) => {
        console.log({ auction: { title, description, type: auctionType, currency, minIncrement: parseFloat(minIncrement) || 100, deadline }, items });
        setTimeout(resolve, 300);
      });
      navigate('/auctions');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al crear la licitación');
    } finally {
      setLoading(false);
    }
  };

  const currencySymbol: Record<string, string> = {
    USD: '$',
    EUR: '€',
    MXN: '$',
    PEN: 'S/',
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0d1c2e] font-sans flex">
      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#c4c5d5] flex flex-col justify-between transition-transform duration-200 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div>
          {/* Logo */}
          <div className="h-16 px-6 flex items-center gap-3 border-b border-[#c4c5d5]">
            <a className="flex items-center gap-2.5 text-[#00288e]" href="#">
              <span className="w-8 h-8 rounded-lg bg-[#00288e] flex items-center justify-center text-white">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="text-base font-semibold tracking-tight">Subastas Inversas</span>
            </a>
          </div>

          {/* Nav */}
          <nav className="p-4 space-y-1.5">
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" /></svg>
              Panel
            </a>
            <a aria-current="page" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#dde1ff] text-[#00288e] font-semibold" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              Crear Licitación
            </a>
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#64748b] hover:bg-[#eff4ff] hover:text-[#0d1c2e] transition-colors" href="#">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Mis Licitaciones
            </a>
          </nav>
        </div>

        {/* User profile */}
        <div className="p-4 border-t border-[#c4c5d5] space-y-3">
          <div className="flex items-center gap-3 px-2">
            <span className="w-9 h-9 rounded-full bg-[#dde1ff] flex items-center justify-center font-semibold text-[#00288e] shrink-0">CM</span>
            <div className="min-w-0">
              <p className="font-semibold text-[#0d1c2e] truncate">Carlos Mendoza</p>
              <p className="text-xs text-[#64748b] truncate">Solicitante (Compra)</p>
            </div>
          </div>
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#64748b] hover:bg-[#ffdad6] hover:text-[#930009] transition-colors" onClick={handleLogout} type="button">
            <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden h-16 bg-white border-b border-[#c4c5d5] px-4 flex items-center justify-between sticky top-0 z-20">
          <button className="p-2 -ml-2 rounded-lg text-[#64748b] hover:bg-[#eff4ff]" onClick={toggleSidebar} type="button">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          <span className="text-base font-semibold text-[#00288e]">Subastas Inversas</span>
          <div className="w-8" />
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 max-w-5xl w-full mx-auto">
          {/* Header */}
          <header className="mb-8">
            <h1 className="text-lg font-semibold text-[#0d1c2e]">Crear Licitación</h1>
            <p className="text-sm text-[#64748b] mt-1">Completa los campos para iniciar una nueva subasta inversa</p>
          </header>

          {/* ── Form ──────────────────────────────────────────────────── */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error alert */}
            {error && <Alert type="error" className="mb-2">{error}</Alert>}

            {/* ── Section 1: Informacíon General ── */}
            <Card>
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-[#c4c5d5]">
                <svg className="w-5 h-5 text-[#00288e]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <path d="M12 16v-4m0-4h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <h2 className="text-sm font-semibold text-[#0d1c2e]">Informacíon General</h2>
              </div>

              <div className="space-y-5">
                {/* Title */}
                <div>
                  <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">
                    Títlulo de la Licitación <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    className="w-full h-10 px-3 border border-[#c4c5d5] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                    placeholder="Ej. Adquisición de equipamiento informático Q2 2025"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">
                    Descripción y Alcance <span className="text-[#dc2626]">*</span>
                  </label>
                  <textarea
                    className="w-full p-3 border border-[#c4c5d5] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e] resize-none"
                    placeholder="Detalla las especificaciones técnicas, condiciones de entrega y requisitos de cumplimiento..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    rows={3}
                  />
                </div>

                {/* Grid: Auction Type, Currency, Increment, Deadline */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Auction type */}
                  <div>
                    <span className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">Tipo de Subasta</span>
                    <div className="inline-flex w-full p-1 rounded-lg bg-[#eff4ff] border border-[#c4c5d5]">
                      {(['standard', 'sealed'] as const).map((type) => (
                        <button
                          key={type}
                          className={`flex-1 py-1.5 px-3 rounded-lg text-sm font-semibold transition-all ${
                            auctionType === type
                              ? 'bg-white text-[#00288e] shadow-sm'
                              : 'text-[#64748b] hover:text-[#0d1c2e]'
                          }`}
                          onClick={() => setAuctionType(type)}
                          type="button"
                        >
                          {type === 'standard' ? 'Subasta Estándar' : 'Subasta Sellada'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Currency */}
                  <div>
                    <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">Moneda</label>
                    <select
                      className="w-full h-10 px-3 border border-[#c4c5d5] rounded-lg text-sm focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      <option value="USD">USD - Dólar Estadounidense ($)</option>
                      <option value="EUR">EUR - Euro (€)</option>
                      <option value="MXN">MXN - Peso Mexicano ($)</option>
                      <option value="PEN">PEN - Sol Peruano (S/)</option>
                    </select>
                  </div>

                  {/* Increment */}
                  <div>
                    <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">Incremento Mínimo de Puja</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-sm text-[#64748b]">{currencySymbol[currency] || '$'}</span>
                      <input
                        className="w-full h-10 pl-7 pr-14 border border-[#c4c5d5] rounded-lg text-sm tabular-nums focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                        type="number"
                        min="1"
                        step="1"
                        value={minIncrement}
                        onChange={(e) => setMinIncrement(e.target.value)}
                      />
                      <span className="absolute right-3 text-xs font-semibold text-[#64748b]">{currency}</span>
                    </div>
                  </div>

                  {/* Deadline */}
                  <div>
                    <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">
                      Fecha y Hora Límite <span className="text-[#dc2626]">*</span>
                    </label>
                    <input
                      className="w-full h-10 px-3 border border-[#c4c5d5] rounded-lg text-sm focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                      type="datetime-local"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* ── Section 2: Ítems de Compra ── */}
            <Card>
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#c4c5d5]">
                <div className="flex items-center gap-2.5">
                  <svg className="w-5 h-5 text-[#00288e]" viewBox="0 0 24 24" fill="none">
                    <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <h2 className="text-sm font-semibold text-[#0d1c2e]">Ítems de Compra</h2>
                </div>
                <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#c4c5d5] bg-white font-semibold text-xs text-[#00288e] hover:bg-[#eff4ff] transition-colors" onClick={handleAddItem} type="button">
                  + Agregar Ítem
                </button>
              </div>

              <div className="space-y-4">
                {items.map((item, index) => (
                  <div key={item.id} className="p-4 rounded-xl border border-[#c4c5d5] bg-[#eff4ff]/20 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#00288e]">Ítem #{index + 1}</span>
                      {items.length > 1 && (
                        <button type="button" className="text-xs text-[#dc2626] hover:underline" onClick={() => handleDeleteItem(item.id)} type="button">
                          Eliminar
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-5">
                        <label className="block text-xs font-semibold text-[#64748b] mb-1">Nombre del Ítem</label>
                        <input
                          className="w-full h-9 px-3 border border-[#c4c5d5] rounded-lg text-sm focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                          placeholder="Nombre del producto o servicio"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-[#64748b] mb-1">Cantidad</label>
                        <input
                          className="w-full h-9 px-3 border border-[#c4c5d5] rounded-lg text-sm tabular-nums focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                          min="1"
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleUpdateItem(item.id, 'quantity', Number(e.target.value))}
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-[#64748b] mb-1">Precio Unitario ({currency})</label>
                        <input
                          className="w-full h-9 px-3 border border-[#c4c5d5] rounded-lg text-sm tabular-nums focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                          min="0"
                          step="0.01"
                          type="number"
                          value={item.price}
                          onChange={(e) => handleUpdateItem(item.id, 'price', Number(e.target.value))}
                        />
                      </div>
                      <div className="md:col-span-12">
                        <label className="block text-xs font-semibold text-[#64748b] mb-1">Descripción / Especificaciones</label>
                        <input
                          className="w-full h-9 px-3 border border-[#c4c5d5] rounded-lg text-sm focus:ring-2 focus:ring-[#00288e] focus:border-[#00288e]"
                          type="text"
                          value={item.description}
                          onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                          placeholder="Especificaciones técnicas requeridas"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* ── Section 3: Presupuesto ── */}
            <Card>
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-[#c4c5d5]">
                <svg className="w-5 h-5 text-[#00288e]" viewBox="0 0 24 24" fill="none">
                  <path d="M4 4h16v16H4z" stroke="currentColor" strokeWidth="2" />
                  <path d="M4 10h16M10 4v16" stroke="currentColor" strokeWidth="2" />
                </svg>
                <h2 className="text-sm font-semibold text-[#0d1c2e]">Resumen de Presupuesto</h2>
              </div>
              <div className="max-w-sm ml-auto space-y-2.5">
                <div className="flex items-center justify-between text-sm text-[#64748b]">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-semibold text-[#0d1c2e]">
                    {currencySymbol[currency] || '$'}{summary.subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm text-[#64748b]">
                  <span>Impuestos (18%)</span>
                  <span className="tabular-nums font-semibold text-[#0d1c2e]">
                    {currencySymbol[currency] || '$'}{summary.tax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="border-t border-[#c4c5d5] pt-2.5 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0d1c2e]">Total</span>
                  <span className="text-sm font-semibold text-[#00288e] tabular-nums">
                    {currencySymbol[currency] || '$'}{summary.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </Card>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 pb-8">
              <Button variant="secondary" type="button" onClick={() => navigate('/auctions')}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Spinner size="sm" className="mr-1" />
                    Creando…
                  </span>
                ) : (
                  'Crear Licitación'
                )}
              </Button>
            </div>
          </form>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-[#c4c5d5] mt-auto">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
            <p className="text-xs text-[#64748b]">© 2025 Subastas Inversas B2B. Todos los derechos reservados.</p>
            <div className="flex flex-wrap items-center gap-6">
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