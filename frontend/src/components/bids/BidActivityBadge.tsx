interface BidActivityBadgeProps {
  count: number;
}

export function BidActivityBadge({ count }: BidActivityBadgeProps): React.ReactElement {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-100 px-3 py-1.5">
      <span className={`h-2 w-2 rounded-full ${count > 0 ? 'bg-second-default' : 'bg-neutral-400'}`} />
      <span className="text-xs font-semibold text-neutral-700">
        {count} {count === 1 ? 'oferta' : 'ofertas'}
      </span>
    </span>
  );
}
