import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { cancelOrder, getOrder } from '../../api/orderApi';
import { getErrorMessage } from '../../api/axiosClient';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import StatusBadge from '../../components/common/StatusBadge';
import VegMark from '../../components/common/VegMark';
import OrderSummary from '../../components/orders/OrderSummary';
import OrderTracker from '../../components/orders/OrderTracker';
import { formatCurrency, formatDateTime } from '../../utils/format';

const ACTIVE = ['Placed', 'Preparing', 'Ready'];
const REFRESH_MS = 20000;

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const loaded = useFetch(() => getOrder(id), [id]);
  const [order, setOrder] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (loaded.data) setOrder(loaded.data);
  }, [loaded.data]);

  // While the order is in progress, check for status updates every 20 seconds (quietly, no spinner).
  const isActive = order && ACTIVE.includes(order.status);
  useEffect(() => {
    if (!isActive) return undefined;
    const timer = setInterval(() => {
      getOrder(id).then(setOrder).catch(() => {});
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [id, isActive]);

  if (loaded.loading && !order) return <LoadingState label="Loading order…" className="min-h-[50vh]" />;
  if (loaded.error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={loaded.error} onRetry={loaded.reload} />
        <p className="mt-6 text-center">
          <Link to="/account/orders" className="font-semibold text-marigold-deep hover:underline">Back to my orders</Link>
        </p>
      </div>
    );
  }
  if (!order) return null;

  async function handleCancel() {
    setCancelling(true);
    try {
      setOrder(await cancelOrder(order._id));
      toast.success('Your order has been cancelled.');
      setDialogOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
      getOrder(id).then(setOrder).catch(() => {});
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="container-page py-12">
      <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My orders
      </Link>

      {location.state?.justOrdered && order.status === 'Placed' && (
        <div className="mt-6 flex gap-3 rounded-lg border border-leaf/30 bg-leaf/5 p-5" role="status">
          <CircleCheck className="h-6 w-6 shrink-0 text-leaf" aria-hidden="true" />
          <div>
            <p className="font-semibold">Order placed</p>
            <p className="mt-1 text-sm text-muted">The kitchen has your order {order.orderCode}. This page updates as it progresses.</p>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <h1 className="text-4xl sm:text-5xl">Order {order.orderCode}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-sm text-muted">Placed {formatDateTime(order.createdAt)}</p>

      <section className="mt-8 rounded-lg border border-line bg-white p-6" aria-labelledby="track-heading">
        <h2 id="track-heading" className="sr-only">Order progress</h2>
        <OrderTracker order={order} />
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <section className="rounded-lg border border-line bg-white p-6 lg:col-span-2" aria-labelledby="items-heading">
          <h2 id="items-heading" className="text-2xl">Items</h2>
          <ul className="mt-5 divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.foodItem} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="flex items-center gap-2">
                  <VegMark isVeg={item.isVeg} /> {item.quantity} × {item.name}
                  <span className="text-muted">({formatCurrency(item.unitPrice)} each)</span>
                </span>
                <span className="font-medium">{formatCurrency(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          {order.notes && <p className="mt-4 text-sm"><span className="font-semibold">Notes:</span> {order.notes}</p>}
        </section>

        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="pay-heading">
          <h2 id="pay-heading" className="text-2xl">Payment</h2>
          <div className="mt-5"><OrderSummary pricing={order.pricing} /></div>
          <dl className="mt-5 space-y-2 text-sm">
            <div><dt className="inline text-muted">Method: </dt><dd className="inline">{order.paymentMethod}</dd></div>
            <div><dt className="inline text-muted">Status: </dt><dd className="inline">{order.paymentStatus}</dd></div>
            <div><dt className="inline text-muted">Service: </dt><dd className="inline">{order.serviceType}{order.contact?.roomNumber ? `, room ${order.contact.roomNumber}` : ''}</dd></div>
            <div><dt className="inline text-muted">Contact: </dt><dd className="inline">{order.contact?.name}, {order.contact?.phone}</dd></div>
          </dl>
          {order.status === 'Placed' && (
            <button type="button" className="btn btn-outline mt-6 w-full" onClick={() => setDialogOpen(true)}>Cancel order</button>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={dialogOpen}
        title="Cancel this order?"
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        danger
        busy={cancelling}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleCancel}
      >
        You can cancel until the kitchen starts preparing it.
      </ConfirmDialog>
    </div>
  );
}
