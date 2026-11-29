import { Link } from 'react-router-dom';
import { CircleAlert, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import useQuote from '../../hooks/useQuote';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import LoadingState from '../../components/common/LoadingState';
import VegMark from '../../components/common/VegMark';
import OrderSummary from '../../components/orders/OrderSummary';
import QuantityStepper from '../../components/orders/QuantityStepper';
import { formatCurrency } from '../../utils/format';

export default function Cart() {
  const { lines, requestItems, setQuantity, removeItem } = useCart();
  const { quote, loading, error, reload } = useQuote(requestItems, 'Dine-in');

  if (lines.length === 0) {
    return (
      <div className="container-page py-20">
        <EmptyState title="Your cart is empty" message="Browse the menu and add something you like." action={{ to: '/menu', label: 'View the menu' }} />
      </div>
    );
  }

  // Server answers, looked up by dish id
  const serverLine = new Map((quote?.lines || []).map((l) => [String(l.foodItem), l]));
  const problem = new Map((quote?.problems || []).map((p) => [String(p.foodItem), p]));
  const hasProblems = (quote?.problems || []).length > 0;

  return (
    <div className="container-page py-12">
      <h1 className="text-4xl sm:text-5xl">Your cart</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <ul className="space-y-4 lg:col-span-2">
          {lines.map((line) => {
            const priced = serverLine.get(line.foodItem);
            const issue = problem.get(line.foodItem);
            return (
              <li key={line.foodItem} className={`flex gap-4 rounded-lg border bg-white p-4 ${issue ? 'border-chili/40' : 'border-line'}`}>
                <ImageWithFallback src={line.image} alt="" className="h-20 w-20 shrink-0 rounded-md" />
                <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="flex items-center gap-2 font-semibold">
                      <VegMark isVeg={line.isVeg} />
                      <Link to={`/menu/${line.foodItem}`} className="hover:text-marigold-deep">{line.name}</Link>
                    </p>
                    <p className="mt-1 text-sm text-muted">{formatCurrency(priced?.unitPrice ?? line.price)} each</p>
                    {issue && (
                      <p className="mt-2 flex items-center gap-1 text-sm text-chili">
                        <CircleAlert className="h-4 w-4" aria-hidden="true" /> {issue.message}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <QuantityStepper value={line.quantity} onChange={(q) => setQuantity(line.foodItem, q)} label={line.name} />
                    <p className="w-20 text-right font-semibold">{priced ? formatCurrency(priced.lineTotal) : '—'}</p>
                    <button type="button" onClick={() => removeItem(line.foodItem)} className="rounded-full p-2 text-muted hover:bg-mist hover:text-chili" aria-label={`Remove ${line.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6">
            <h2 className="text-2xl">Summary</h2>
            <div className="mt-5" aria-live="polite">
              {error ? (
                <ErrorState message={error} onRetry={reload} />
              ) : !quote ? (
                <LoadingState label="Calculating…" className="py-6" />
              ) : (
                <OrderSummary pricing={quote.pricing} />
              )}
            </div>
            <p className="mt-4 text-xs text-muted">Prices are confirmed by the hotel. A room delivery charge is added at checkout if you choose delivery to your room.</p>
            {hasProblems && <p className="mt-4 text-sm text-chili">Remove the highlighted dishes to continue.</p>}
            <Link
              to="/checkout"
              aria-disabled={hasProblems || loading || !quote}
              className={`btn btn-dark mt-5 w-full ${hasProblems || loading || !quote ? 'pointer-events-none opacity-60' : ''}`}
            >
              Continue to checkout
            </Link>
            <Link to="/menu" className="mt-3 block text-center text-sm font-semibold text-marigold-deep hover:underline">Add more dishes</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
