import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function OrderCard({ order }) {
  const summary = order.items.map((i) => `${i.quantity} × ${i.name}`).join(', ');
  return (
    <Link
      to={`/account/orders/${order._id}`}
      className="flex flex-col gap-3 rounded-lg border border-line bg-white p-5 transition-colors hover:border-marigold sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-xl">{order.serviceType}</h3>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 truncate text-sm text-muted">{summary}</p>
        <p className="mt-1 text-xs text-muted">{order.orderCode}, placed {formatDateTime(order.createdAt)}</p>
      </div>
      <p className="font-display text-2xl">{formatCurrency(order.pricing.total)}</p>
    </Link>
  );
}
