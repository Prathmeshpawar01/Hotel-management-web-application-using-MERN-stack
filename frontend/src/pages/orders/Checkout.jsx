import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import useQuote from '../../hooks/useQuote';
import { placeOrder } from '../../api/orderApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import FormAlert from '../../components/forms/FormAlert';
import FormField from '../../components/forms/FormField';
import OrderSummary from '../../components/orders/OrderSummary';
import { compactErrors, validateName, validatePhone } from '../../utils/validators';
import { formatCurrency } from '../../utils/format';

const SERVICE_TYPES = [
  { value: 'Dine-in', label: 'Dine-in', help: 'Served at the restaurant.' },
  { value: 'Takeaway', label: 'Takeaway', help: 'Collect from the restaurant counter.' },
  { value: 'Room Delivery', label: 'Room delivery', help: 'For guests staying with us today.' },
];

export default function Checkout() {
  const { user, isAdmin } = useAuth();
  const { lines, requestItems, clearCart } = useCart();
  const navigate = useNavigate();

  const [serviceType, setServiceType] = useState('Dine-in');
  const [paymentMethod, setPaymentMethod] = useState('Pay at Hotel');
  const [contact, setContact] = useState({ contactName: user.name, contactPhone: user.phone, notes: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [placing, setPlacing] = useState(false);
  const { quote, loading, error, reload } = useQuote(requestItems, serviceType);

  if (lines.length === 0 && !placing) return <Navigate to="/cart" replace />;
  if (isAdmin) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-muted">Admin accounts cannot place food orders. Log in with a customer account.</p>
      </div>
    );
  }

  const roomDelivery = quote?.roomDelivery;
  const hasProblems = (quote?.problems || []).length > 0;

  function chooseService(value) {
    setServiceType(value);
    if (value !== 'Room Delivery') setPaymentMethod('Pay at Hotel'); // cash on delivery is room delivery only
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = compactErrors({ contactName: validateName(contact.contactName), contactPhone: validatePhone(contact.contactPhone) });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPlacing(true);
    try {
      const order = await placeOrder({
        items: requestItems,
        serviceType,
        paymentMethod,
        contactName: contact.contactName.trim(),
        contactPhone: contact.contactPhone.trim(),
        notes: contact.notes.trim() || undefined,
      });
      clearCart();
      toast.success('Order placed.');
      navigate(`/account/orders/${order._id}`, { state: { justOrdered: true } });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      if (err.response?.data?.code === 'CART_PROBLEMS') reload();
      setPlacing(false);
    }
  }

  return (
    <div className="container-page py-12">
      <h1 className="text-4xl sm:text-5xl">Checkout</h1>

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <FormAlert message={formError} />

          <fieldset className="rounded-lg border border-line bg-white p-6">
            <legend className="px-1 font-display text-2xl">How would you like it?</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {SERVICE_TYPES.map((option) => {
                const disabled = option.value === 'Room Delivery' && roomDelivery && !roomDelivery.eligible;
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer flex-col rounded-md border p-4 ${serviceType === option.value ? 'border-ink ring-1 ring-ink' : 'border-line'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input type="radio" name="serviceType" value={option.value} checked={serviceType === option.value}
                        disabled={disabled} onChange={() => chooseService(option.value)} className="accent-ink" />
                      {option.label}
                    </span>
                    <span className="mt-1 text-xs text-muted">
                      {option.value === 'Room Delivery' && roomDelivery?.eligible ? `To room ${roomDelivery.roomNumber}.` : option.help}
                    </span>
                  </label>
                );
              })}
            </div>
            {roomDelivery && !roomDelivery.eligible && (
              <p className="mt-3 text-xs text-muted">Room delivery appears when you have a confirmed stay that includes today.</p>
            )}
            {errors.serviceType && <p className="mt-2 text-xs text-chili">{errors.serviceType}</p>}
          </fieldset>

          <fieldset className="rounded-lg border border-line bg-white p-6">
            <legend className="px-1 font-display text-2xl">Contact details</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <FormField id="co-name" label="Name" value={contact.contactName} error={errors.contactName}
                onChange={(e) => setContact((c) => ({ ...c, contactName: e.target.value }))} autoComplete="name" />
              <FormField id="co-phone" label="Phone" type="tel" value={contact.contactPhone} error={errors.contactPhone}
                onChange={(e) => setContact((c) => ({ ...c, contactPhone: e.target.value }))} autoComplete="tel" />
              <div className="sm:col-span-2">
                <label htmlFor="co-notes" className="label">Notes for the kitchen (optional)</label>
                <textarea id="co-notes" rows={3} maxLength={300} value={contact.notes} className="field"
                  onChange={(e) => setContact((c) => ({ ...c, notes: e.target.value }))} placeholder="Less spicy, no onion…" />
              </div>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-line bg-white p-6">
            <legend className="px-1 font-display text-2xl">Payment</legend>
            <div className="mt-4 space-y-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="payment" checked={paymentMethod === 'Pay at Hotel'} onChange={() => setPaymentMethod('Pay at Hotel')} className="accent-ink" />
                Pay at the hotel (cash, card, or UPI)
              </label>
              {serviceType === 'Room Delivery' && (
                <label className="flex items-center gap-2">
                  <input type="radio" name="payment" checked={paymentMethod === 'Cash on Delivery'} onChange={() => setPaymentMethod('Cash on Delivery')} className="accent-ink" />
                  Cash on delivery to your room
                </label>
              )}
              <p className="text-xs text-muted">No payment is taken online.</p>
            </div>
          </fieldset>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6">
            <h2 className="text-2xl">Your order</h2>
            {error ? (
              <div className="mt-5"><ErrorState message={error} onRetry={reload} /></div>
            ) : !quote ? (
              <LoadingState label="Calculating…" className="py-6" />
            ) : (
              <>
                <ul className="mt-5 space-y-2 text-sm">
                  {quote.lines.map((line) => (
                    <li key={line.foodItem} className="flex justify-between gap-4">
                      <span>{line.quantity} × {line.name}</span>
                      <span>{formatCurrency(line.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 border-t border-line pt-4" aria-live="polite">
                  <OrderSummary pricing={quote.pricing} />
                </div>
                {hasProblems && (
                  <p className="mt-4 text-sm text-chili">
                    Some dishes are no longer available. <Link to="/cart" className="font-semibold underline">Review your cart</Link>.
                  </p>
                )}
              </>
            )}
            <button type="submit" className="btn btn-primary mt-6 w-full" disabled={placing || loading || !quote || hasProblems}>
              {placing ? 'Placing order…' : quote ? `Place order, ${formatCurrency(quote.pricing.total)}` : 'Place order'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
