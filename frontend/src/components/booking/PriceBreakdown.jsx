import { formatCurrency } from '../../utils/format';

/** Shows a server-calculated price. The browser never calculates totals itself. */
export default function PriceBreakdown({ pricePerNight, nights, pricing }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted">
          {formatCurrency(pricePerNight)} × {nights} {nights === 1 ? 'night' : 'nights'}
        </dt>
        <dd>{formatCurrency(pricing.subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Taxes ({pricing.taxPercent}%)</dt>
        <dd>{formatCurrency(pricing.tax)}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-line pt-2 text-base font-semibold">
        <dt>Total</dt>
        <dd>{formatCurrency(pricing.total)}</dd>
      </div>
    </dl>
  );
}
