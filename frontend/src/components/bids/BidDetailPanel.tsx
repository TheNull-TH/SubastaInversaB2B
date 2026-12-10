import { BidPriceLine } from '../charts/BidPriceLine.tsx';
import { BidCountdownTimer } from './BidCountdownTimer.tsx';
import type { Auction, AuctionBid } from '../../types/auth.ts';
import { formatMinorCurrency, minorToMajor } from '../../utils/money.ts';

interface BidDetailPanelProps {
  auction: Auction;
  bids: AuctionBid[];
}

export function BidDetailPanel({ auction, bids }: BidDetailPanelProps): React.ReactElement {
  const chartData = bids.map((bid, index) => ({
    x: index,
    amount: minorToMajor(bid.amountMinor, bid.currencyCode),
    supplier: `Proveedor #${bid.anonymousNumber}`,
    time: new Date(bid.createdAt).toLocaleTimeString('es-PE'),
  }));
  const currentLowest = auction.currentLowestOfferMinor ?? auction.ceilingPriceMinor;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="font-semibold text-neutral-900">{auction.title}</h2>
        <p className="mt-2 text-sm text-neutral-600">{auction.description}</p>
        <div className="mt-4">
          <BidPriceLine
            data={chartData}
            baseBudget={minorToMajor(auction.ceilingPriceMinor, auction.currencyCode)}
            bestOffer={minorToMajor(currentLowest, auction.currencyCode)}
          />
        </div>
      </section>
      <aside className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
        <div>
          <p className="text-xs text-neutral-500">Tiempo restante</p>
          <BidCountdownTimer deadline={Date.parse(auction.endsAt)} />
        </div>
        <div>
          <p className="text-xs text-neutral-500">Oferta más baja</p>
          <p className="mt-1 font-semibold">
            {formatMinorCurrency(auction.currentLowestOfferMinor, auction.currencyCode)}
          </p>
        </div>
        <p className="text-sm text-neutral-600">{bids.length} ofertas anónimas recibidas.</p>
      </aside>
    </div>
  );
}
