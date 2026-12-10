import React, { useState, useEffect } from 'react';

interface Bid {
  supplier: string;
  amount: number;
  time: string;
  rank: number;
}

const initialBids: Bid[] = [
  { supplier: 'ElectroSupply SA', amount: 682.50, time: '10:23 AM', rank: 1 },
  { supplier: 'MicroComponents GmbH', amount: 720.00, time: '10:15 AM', rank: 2 },
  { supplier: 'TechParts International', amount: 750.00, time: '09:45 AM', rank: 3 },
];

const items = [
  { name: 'Resistor 10K 0805', description: 'Resistencia SMD 1% 1/8W', quantity: 5000, unitPrice: 0.05, total: 250.00 },
  { name: 'Capacitor 100nF 0603', description: 'Capacitor cerámico multicapa X7R 50V', quantity: 3000, unitPrice: 0.08, total: 240.00 },
  { name: 'Inductor 100uH 1206', description: 'Inductor de potencia SMD 500mA', quantity: 2000, unitPrice: 0.12, total: 240.00 },
];

export function AuctionDetailPage(): React.ReactElement {
  const [bids, setBids] = useState<Bid[]>(initialBids);
  const [bidAmount, setBidAmount] = useState('');
  const [bidError, setBidError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [countdown, setCountdown] = useState(2 * 3600 + 14 * 60 + 38);

  const baseBudget = 730.00;
  const currentBestBid = bids[0]?.amount ?? baseBudget;

  useEffect(() => {
    const interval = setInterval(() => {
      if (countdown > 0) {
        setCountdown(prev => prev - 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  const formatCountdown = (total: number): string => {
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newBid = parseFloat(bidAmount);

    if (isNaN(newBid) || newBid >= currentBestBid || newBid <= 0) {
      setBidError(`La oferta debe ser menor a $${currentBestBid.toFixed(2)}.`);
      return;
    }

    setBidError(null);
    setFeedback(null);

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const newBidEntry: Bid = { supplier: 'Tu Empresa (Oferta Propia)', amount: newBid, time: timeStr, rank: 1 };
    const updatedBids = [newBidEntry, ...bids.map((b, i) => ({ ...b, rank: i + 2 }))];
    setBids(updatedBids);
    setBidAmount('');

    setFeedback(`Oferta de $${newBid.toFixed(2)} USD registrada en el ranking #1.`);
  };

  const savings = baseBudget - currentBestBid;
  const savingsPct = ((savings / baseBudget) * 100).toFixed(1);

  return (
    <div className="bg-background text-on-surface min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-surface-container-lowest border-r border-outline-variant z-30">
        <div className="flex items-center gap-3 px-6 h-16 border-b border-outline-variant">
          <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">gavel</span>
          </div>
          <span className="font-headline-sm text-headline-sm text-primary tracking-tight leading-tight">Subastas Inversas B2B</span>
        </div>
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            <span>Panel de Control</span>
          </a>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg bg-primary-fixed text-primary font-semibold transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>assignment</span>
            <span>Mis Licitaciones</span>
          </a>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]">gavel</span>
            <span>Licitaciones para Ofertar</span>
          </a>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150" href="#">
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>Publicar Licitación</span>
          </a>
        </nav>
        <div className="p-4 border-t border-outline-variant bg-surface-container-lowest">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md text-label-md shrink-0">CM</div>
            <div className="min-w-0 flex-1">
              <p className="font-label-lg text-label-lg text-on-surface truncate">Carlos Mendoza</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">Director de Compras</p>
            </div>
            <button className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors" title="Configuración" type="button">
              <span className="material-symbols-outlined text-[18px]">settings</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="flex-1 flex flex-col lg:pl-64 min-h-screen">
        {/* TopNavBar */}
        <header className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant">
          <div className="flex justify-between items-center w-full px-6 max-w-7xl mx-auto h-16">
            <div className="flex items-center gap-3">
              <button className="lg:hidden p-2 -ml-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors" type="button" onClick={() => setMobileMenuOpen(true)}>
                <span className="material-symbols-outlined text-[24px]">menu</span>
              </button>
              <div className="flex items-center gap-2 lg:hidden">
                <span className="material-symbols-outlined text-primary text-[22px]">gavel</span>
                <span className="text-headline-sm font-headline-sm text-primary">Subastas Inversas B2B</span>
              </div>
              <div className="hidden lg:flex items-center gap-2 text-body-md font-body-md text-on-surface-variant">
                <a className="hover:text-primary transition-colors" href="#">Mis Licitaciones</a>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                <span className="text-on-surface font-medium">LIC-2024-0089</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                Sesión Empresarial Segura
              </span>
              <button className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors relative" title="Notificaciones" type="button">
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error"></span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)}></div>
            <div className="fixed inset-y-0 left-0 w-64 bg-surface-container-lowest border-r border-outline-variant flex flex-col z-50">
              <div className="flex items-center justify-between px-6 h-16 border-b border-outline-variant">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">gavel</span>
                  <span className="font-headline-sm text-headline-sm text-primary">Subastas Inversas B2B</span>
                </div>
                <button className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low" type="button" onClick={() => setMobileMenuOpen(false)}>
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
              <nav className="flex-1 px-3 py-5 space-y-1">
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low" href="#">
                  <span className="material-symbols-outlined text-[20px]">dashboard</span>
                  <span>Panel de Control</span>
                </a>
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg bg-primary-fixed text-primary font-semibold" href="#">
                  <span className="material-symbols-outlined text-[20px]" style={{ fontFamily: '"Material Symbols Outlined"', fontVariationSettings: "'FILL' 1" }}>assignment</span>
                  <span>Mis Licitaciones</span>
                </a>
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low" href="#">
                  <span className="material-symbols-outlined text-[20px]">gavel</span>
                  <span>Licitaciones para Ofertar</span>
                </a>
                <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low" href="#">
                  <span className="material-symbols-outlined text-[20px]">add_circle</span>
                  <span>Publicar Licitación</span>
                </a>
              </nav>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left Column (2/3) */}
            <div className="lg:col-span-2 space-y-6">
              {/* 1. Info Card */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 ambient-shadow">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">Información de la Licitación</p>
                    <h1 className="font-headline-md text-headline-md text-on-surface">
                      Solicitud de Componentes Electrónicos - LIC-2024-0089
                    </h1>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    Abierta
                  </span>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed mb-5">
                  Adquisición urgente de componentes electrónicos pasivos de grado industrial para la línea de ensamblaje de placas de control automatizado (Serie Q4-2024). Se requiere certificación de calidad ISO 9001, trazabilidad de lote completa y entrega en planta central en un plazo máximo de 10 días hábiles tras la adjudicación.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-outline-variant">
                  <div>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Categoría</p>
                    <p className="font-label-lg text-label-lg text-on-surface mt-0.5">Electrónica Industrial</p>
                  </div>
                  <div>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Moneda</p>
                    <p className="font-label-lg text-label-lg text-on-surface mt-0.5">USD ($)</p>
                  </div>
                  <div>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Incoterms</p>
                    <p className="font-label-lg text-label-lg text-on-surface mt-0.5">DDP Planta Central</p>
                  </div>
                  <div>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Proveedores Invitados</p>
                    <p className="font-label-lg text-label-lg text-on-surface mt-0.5 tabular-nums">12</p>
                  </div>
                </div>
              </section>

              {/* 2. Items Table */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-lg ambient-shadow overflow-hidden">
                <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">Detalle de Ítems Solicitados</h2>
                  <span className="font-label-md text-label-md text-on-surface-variant">{items.length} ítems</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant">
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">Ítem</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">Descripción</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">Cantidad</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">Precio Unitario</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {items.map((item, index) => (
                        <tr key={index} className="hover:bg-surface-container-low transition-colors">
                          <td className="px-6 py-3.5 font-label-lg text-label-lg text-on-surface whitespace-nowrap">{item.name}</td>
                          <td className="px-6 py-3.5 font-body-md text-body-md text-on-surface-variant">{item.description}</td>
                          <td className="px-6 py-3.5 font-body-md text-body-md text-on-surface text-right tabular-nums">{item.quantity.toLocaleString('es-ES')}</td>
                          <td className="px-6 py-3.5 font-body-md text-body-md text-on-surface text-right tabular-nums">${item.unitPrice.toFixed(2)}</td>
                          <td className="px-6 py-3.5 font-label-lg text-label-lg text-on-surface text-right tabular-nums">${item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-surface-container-low border-t border-outline-variant">
                        <td className="px-6 py-3 font-label-lg text-label-lg text-on-surface text-right" colSpan={4}>Presupuesto Base Total</td>
                        <td className="px-6 py-3 font-headline-sm text-headline-sm text-primary text-right tabular-nums">${baseBudget.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>

              {/* 3. Bid History */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-lg ambient-shadow overflow-hidden">
                <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="font-headline-sm text-headline-sm text-on-surface">Historial de Ofertas</h2>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-primary-fixed text-primary font-label-sm text-label-sm">En Vivo</span>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface-variant">{bids.length} ofertas registradas</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant">
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">Proveedor</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">Monto</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">Hora</th>
                        <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-center">Ranking</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {bids.map((bid, index) => (
                        <tr key={index} className={bid.rank === 1 ? 'bg-secondary-container/20 hover:bg-secondary-container/30 transition-colors' : 'hover:bg-surface-container-low transition-colors'}>
                          <td className="px-6 py-3.5 font-label-lg text-label-lg text-on-surface">{bid.supplier}</td>
                          <td className={`px-6 py-3.5 font-label-lg text-label-lg text-right tabular-nums ${bid.rank === 1 ? 'text-secondary' : 'text-on-surface font-body-md text-body-md'}`}>
                            ${bid.amount.toFixed(2)}
                          </td>
                          <td className="px-6 py-3.5 font-body-md text-body-md text-on-surface-variant text-right tabular-nums">{bid.time}</td>
                          <td className="px-6 py-3.5 text-center">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-label-sm text-label-sm ${bid.rank === 1 ? 'bg-secondary text-on-secondary' : 'bg-surface-container-high text-on-surface-variant'}`}>
                              {bid.rank}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* Right Column (1/3) */}
            <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-24">
              <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 ambient-shadow">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">Resumen de Subasta</h2>
                  <span className="material-symbols-outlined text-primary text-[22px]">timer</span>
                </div>

                <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 mb-5 text-center">
                  <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">Tiempo Restante de Cierre</p>
                  <p className="font-headline-lg text-headline-lg text-primary tabular-nums tracking-tight">{formatCountdown(countdown)}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Cierra hoy a las 12:38 PM</p>
                </div>

                <div className="space-y-3.5 mb-6">
                  <div className="flex items-center justify-between py-2 border-b border-outline-variant">
                    <span className="font-body-md text-body-md text-on-surface-variant">Mejor Oferta Actual</span>
                    <span className="font-headline-sm text-headline-sm text-secondary tabular-nums">${currentBestBid.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-outline-variant">
                    <span className="font-body-md text-body-md text-on-surface-variant">Presupuesto Base</span>
                    <span className="font-label-lg text-label-lg text-on-surface tabular-nums">${baseBudget.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="font-body-md text-body-md text-on-surface-variant">Ahorro Estimado</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-secondary-container text-on-secondary-container font-label-md text-label-md tabular-nums">
                      ${savings.toFixed(2)} ({savingsPct}%)
                    </span>
                  </div>
                </div>

                <form className="space-y-4 pt-4 border-t border-outline-variant" onSubmit={handleSubmit}>
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface mb-1.5" htmlFor="bid-amount">
                      Nueva Oferta Inversa (USD)
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 font-label-lg text-label-lg text-on-surface-variant pointer-events-none">$</span>
                      <input
                        className="w-full h-10 pl-7 pr-14 rounded-lg border border-outline bg-surface-container-lowest font-body-md text-body-md text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container transition-shadow"
                        id="bid-amount"
                        max={((currentBestBid - 0.01) >= 0 ? (currentBestBid - 0.01).toFixed(2) : '0')}
                        min="1"
                        placeholder="675.00"
                        required
                        step="0.50"
                        type="number"
                        value={bidAmount}
                        onChange={(e) => { setBidAmount(e.target.value); setBidError(null); setFeedback(null); }}
                      />
                      <span className="absolute right-3 font-label-sm text-label-sm text-on-surface-variant pointer-events-none">USD</span>
                    </div>
                    <p className={`font-body-sm text-body-sm mt-1.5 ${bidError ? 'text-error' : 'text-on-surface-variant'}`}>
                      {bidError ?? `Debe ser menor a la mejor oferta actual ($${currentBestBid.toFixed(2)}).`}
                    </p>
                  </div>
                  <button className="w-full h-10 px-4 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer" type="submit">
                    <span className="material-symbols-outlined text-[18px]">gavel</span>
                    <span>Enviar Oferta Inversa</span>
                  </button>
                </form>

                {feedback && (
                  <div className="mt-4 p-3 rounded-lg bg-secondary-container text-on-secondary-container font-body-sm text-body-sm flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                    <span>{feedback}</span>
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-surface-container-lowest border-t border-outline-variant mt-auto">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              © 2025 Subastas Inversas B2B. Todos los derechos reservados.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <a className="text-label-sm font-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Seguridad SOC 2</a>
              <a className="text-label-sm font-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Política de Privacidad</a>
              <a className="text-label-sm font-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Términos de Servicio</a>
              <a className="text-label-sm font-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150" href="#">Soporte Empresarial</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}