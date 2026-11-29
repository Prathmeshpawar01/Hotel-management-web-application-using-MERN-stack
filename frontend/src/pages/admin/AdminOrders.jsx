import { useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { listOrders, setOrderStatus } from '../../api/adminApi';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import VegMark from '../../components/common/VegMark';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import RecordPaymentButton from '../../components/admin/RecordPaymentButton';
import { formatCurrency, formatDateTime } from '../../utils/format';

const TABS = [
  { value: 'active', label: 'In progress' },
  { value: 'Placed', label: 'New' },
  { value: 'Preparing', label: 'Preparing' },
  { value: 'Ready', label: 'Ready' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
];
const NEXT = { Placed: 'Preparing', Preparing: 'Ready', Ready: 'Delivered' };
const NEXT_LABEL = { Preparing: 'Start preparing', Ready: 'Mark ready', Delivered: 'Mark delivered' };

/** The kitchen queue. Refreshes every 30 seconds so new orders appear without reloading. */
export default function AdminOrders() {
  const [tab, setTab] = useState('active');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const { busyKey, run } = useAction();

  const params = { page, search: search || undefined, ...(tab === 'active' || tab === 'all' ? { view: tab } : { status: tab }) };
  const orders = useFetch(() => listOrders(params), [tab, search, page]);

  useEffect(() => {
    const timer = setInterval(orders.reload, 30000);
    return () => clearInterval(timer);
  }, [orders.reload]);

  async function move(order, status) {
    const { ok } = await run(`${order._id}-${status}`, () => setOrderStatus(order._id, status), `Order ${order.orderCode}: ${status}.`);
    if (ok) orders.reload();
    return ok;
  }

  return (
    <>
      <AdminPageHeader title="Food orders" description="Move orders through the kitchen and record payments. This list refreshes every 30 seconds." />
      <FilterBar tabs={TABS} value={tab} onTabChange={(v) => { setTab(v); setPage(1); }} searchPlaceholder="Search code, name, or email" onSearch={(v) => { setSearch(v); setPage(1); }} />

      <AsyncContent loading={orders.loading && !orders.data} error={orders.error} onRetry={orders.reload}
        isEmpty={orders.data?.items.length === 0} empty={{ title: 'No orders here', message: tab === 'active' ? 'The kitchen is clear.' : 'Try another filter.' }}>
        <ul className="grid gap-4 xl:grid-cols-2">
          {orders.data?.items.map((o) => (
            <li key={o._id} className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{o.orderCode}, {o.serviceType}{o.contact?.roomNumber ? `, room ${o.contact.roomNumber}` : ''}</p>
                  <p className="text-xs text-muted">{formatDateTime(o.createdAt)}, {o.contact?.name}, {o.contact?.phone}</p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {o.items.map((item) => (
                  <li key={item.foodItem} className="flex items-center gap-2"><VegMark isVeg={item.isVeg} /> {item.quantity} × {item.name}</li>
                ))}
              </ul>
              {o.notes && <p className="mt-2 rounded bg-marigold/10 px-2 py-1 text-sm">Note: {o.notes}</p>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                <p className="text-sm">{formatCurrency(o.pricing.total)}, {o.paymentMethod}, <span className="text-muted">{o.paymentStatus}</span></p>
                <div className="flex flex-wrap gap-2">
                  {NEXT[o.status] && (
                    <button type="button" className="btn btn-dark px-3 py-1.5 text-xs" disabled={busyKey === `${o._id}-${NEXT[o.status]}`} onClick={() => move(o, NEXT[o.status])}>
                      {NEXT_LABEL[NEXT[o.status]]}
                    </button>
                  )}
                  {o.status !== 'Cancelled' && o.paymentStatus === 'Unpaid' && (
                    <RecordPaymentButton refType="FoodOrder" refId={o._id} amount={o.pricing.total} label={`Order ${o.orderCode}`} onRecorded={orders.reload} />
                  )}
                  {['Placed', 'Preparing'].includes(o.status) && (
                    <button type="button" className="btn btn-outline px-3 py-1.5 text-xs text-chili" onClick={() => setCancelTarget(o)}>Cancel</button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Pagination page={orders.data?.page} pages={orders.data?.pages} total={orders.data?.total} onChange={setPage} />
      </AsyncContent>

      <ConfirmDialog open={Boolean(cancelTarget)} title="Cancel this order?" confirmLabel="Cancel order" cancelLabel="Keep order" danger
        busy={busyKey === `${cancelTarget?._id}-Cancelled`} onClose={() => setCancelTarget(null)}
        onConfirm={async () => { if (await move(cancelTarget, 'Cancelled')) setCancelTarget(null); }}>
        {cancelTarget && `Order ${cancelTarget.orderCode} for ${cancelTarget.contact?.name}.`}
      </ConfirmDialog>
    </>
  );
}
