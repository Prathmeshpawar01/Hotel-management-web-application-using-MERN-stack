import { Check } from 'lucide-react';
import { formatDateTime } from '../../utils/format';

const STEPS = ['Placed', 'Preparing', 'Ready', 'Delivered'];
const STEP_TEXT = {
  Placed: 'Order received',
  Preparing: 'Kitchen is preparing',
  Ready: 'Ready',
  Delivered: 'Delivered',
};

/** A step-by-step view of a food order's progress. These steps are a real sequence. */
export default function OrderTracker({ order }) {
  if (order.status === 'Cancelled') {
    return <p className="rounded-md bg-chili/5 p-4 text-sm text-chili">This order was cancelled.</p>;
  }

  const currentIndex = STEPS.indexOf(order.status);
  const timeOf = (status) => order.statusHistory?.find((h) => h.status === status)?.at;

  return (
    <ol className="grid gap-4 sm:grid-cols-4">
      {STEPS.map((step, index) => {
        const done = index <= currentIndex;
        return (
          <li key={step} className="flex gap-3 sm:flex-col sm:gap-2" aria-current={index === currentIndex ? 'step' : undefined}>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                done ? 'bg-leaf text-white' : 'bg-mist text-muted ring-1 ring-line'
              }`}
            >
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
            </span>
            <span>
              <span className={`block text-sm font-semibold ${done ? 'text-ink' : 'text-muted'}`}>
                {step === 'Ready' && order.serviceType === 'Room Delivery' ? 'On its way' : STEP_TEXT[step]}
              </span>
              {timeOf(step) && <span className="block text-xs text-muted">{formatDateTime(timeOf(step))}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
