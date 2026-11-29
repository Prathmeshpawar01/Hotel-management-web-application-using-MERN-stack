import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getMyOrders } from '../../api/orderApi';
import AsyncContent from '../../components/common/AsyncContent';
import OrderCard from '../../components/orders/OrderCard';

const VIEWS = [
  { value: 'active', label: 'In progress' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
];

export default function MyOrders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = VIEWS.some((v) => v.value === searchParams.get('view')) ? searchParams.get('view') : 'all';
  const orders = useFetch(() => getMyOrders({ view }), [view]);

  const tabClass = (active) =>
    `rounded-full px-4 py-2 text-sm font-medium ${active ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'}`;

  return (
    <div className="container-page py-12">
      <Link to="/account" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My account
      </Link>
      <h1 className="mt-4 text-4xl sm:text-5xl">My food orders</h1>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter orders">
        {VIEWS.map((v) => (
          <button key={v.value} type="button" aria-pressed={view === v.value} className={tabClass(view === v.value)}
            onClick={() => setSearchParams({ view: v.value }, { replace: true })}>
            {v.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        <AsyncContent
          loading={orders.loading}
          loadingLabel="Loading your orders…"
          error={orders.error}
          onRetry={orders.reload}
          isEmpty={orders.data?.items.length === 0}
          empty={{ title: 'No orders here', message: 'Orders you place from the menu will appear here.', action: { to: '/menu', label: 'View the menu' } }}
        >
          <ul className="space-y-4">
            {orders.data?.items.map((order) => (
              <li key={order._id}><OrderCard order={order} /></li>
            ))}
          </ul>
        </AsyncContent>
      </div>
    </div>
  );
}
