import { formatCurrency } from '../../utils/format';

/** Totals as calculated by the server. */
export default function OrderSummary({ pricing }) {
  const row = (label, amount) => (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd>{formatCurrency(amount)}</dd>
    </div>
  );

  return (
    <dl className="space-y-2 text-sm">
      {row('Subtotal', pricing.subtotal)}
      {row(`Taxes (${pricing.taxPercent}%)`, pricing.tax)}
      {pricing.deliveryCharge > 0 && row('Room delivery charge', pricing.deliveryCharge)}
      <div className="flex justify-between gap-4 border-t border-line pt-2 text-base font-semibold">
        <dt>Total</dt>
        <dd>{formatCurrency(pricing.total)}</dd>
      </div>
    </dl>
  );
}
