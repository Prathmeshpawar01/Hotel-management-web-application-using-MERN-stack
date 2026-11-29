import { Minus, Plus } from 'lucide-react';
import { MAX_QUANTITY } from '../../context/CartContext';

export default function QuantityStepper({ value, onChange, label, min = 1 }) {
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-white" role="group" aria-label={`Quantity of ${label}`}>
      <button
        type="button"
        className="rounded-full p-2 text-ink hover:bg-mist disabled:opacity-40"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button
        type="button"
        className="rounded-full p-2 text-ink hover:bg-mist disabled:opacity-40"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QUANTITY}
        aria-label={`Increase ${label}`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
