import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { listPayments, refundPayment } from '../../api/adminApi';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import { actionButton, table, tableWrap, td, th } from '../../components/admin/table';
import { formatCurrency, formatDateTime } from '../../utils/format';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'RoomBooking', label: 'Rooms' },
  { value: 'FoodOrder', label: 'Food' },
  { value: 'CateringRequest', label: 'Catering' },
];
const TYPE_LABEL = { RoomBooking: 'Room booking', FoodOrder: 'Food order', CateringRequest: 'Catering' };

export default function AdminPayments() {
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [refundTarget, setRefundTarget] = useState(null);
  const { busyKey, run } = useAction();
  const payments = useFetch(() => listPayments({ page, refType: tab === 'all' ? undefined : tab }), [tab, page]);
  const revenue = payments.data?.revenue;

  async function doRefund() {
    const { ok } = await run(refundTarget._id, () => refundPayment(refundTarget._id), 'Payment marked as refunded.');
    if (ok) {
      setRefundTarget(null);
      payments.reload();
    }
  }

  return (
    <>
      <AdminPageHeader title="Payments" description="Money recorded as received at the hotel. Record payments from the Bookings, Food orders, and Catering pages." />

      {revenue && (
        <dl className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-white p-5"><dt className="text-sm text-muted">Verified revenue</dt><dd className="font-display text-3xl">{formatCurrency(revenue.total)}</dd></div>
          <div className="rounded-lg border border-line bg-white p-5"><dt className="text-sm text-muted">Last 30 days</dt><dd className="font-display text-3xl">{formatCurrency(revenue.last30Days)}</dd></div>
          <div className="rounded-lg border border-line bg-white p-5"><dt className="text-sm text-muted">Paid records</dt><dd className="font-display text-3xl">{revenue.payments}</dd></div>
        </dl>
      )}

      <FilterBar tabs={TABS} value={tab} onTabChange={(v) => { setTab(v); setPage(1); }} />

      <AsyncContent loading={payments.loading} error={payments.error} onRetry={payments.reload}
        isEmpty={payments.data?.items.length === 0} empty={{ title: 'No payments recorded yet', message: 'Use "Record payment" on a confirmed booking, an order, or a confirmed catering request.' }}>
        <div className={tableWrap}>
          <table className={table}>
            <thead>
              <tr><th className={th}>Date</th><th className={th}>For</th><th className={th}>Customer</th><th className={th}>Amount</th><th className={th}>Method</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
            </thead>
            <tbody>
              {payments.data?.items.map((p) => (
                <tr key={p._id}>
                  <td className={td}>{formatDateTime(p.createdAt)}<p className="text-xs text-muted">by {p.recordedBy?.name || 'staff'}</p></td>
                  <td className={td}>{TYPE_LABEL[p.refType]}<p className="text-xs text-muted">{p.refId?.bookingCode || p.refId?.orderCode || p.refId?.requestCode}</p></td>
                  <td className={td}>{p.user?.name}<p className="text-xs text-muted">{p.user?.email}</p></td>
                  <td className={td}>{formatCurrency(p.amount)}</td>
                  <td className={td}>{p.method}{p.notes && <p className="text-xs text-muted">{p.notes}</p>}</td>
                  <td className={td}><span className={p.status === 'paid' ? 'font-medium text-leaf' : 'text-chili'}>{p.status === 'paid' ? 'Paid' : 'Refunded'}</span></td>
                  <td className={td}>
                    {p.status === 'paid' && <button type="button" className={actionButton} onClick={() => setRefundTarget(p)}>Mark refunded</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={payments.data?.page} pages={payments.data?.pages} total={payments.data?.total} onChange={setPage} />
      </AsyncContent>

      <ConfirmDialog open={Boolean(refundTarget)} title="Mark this payment as refunded?" confirmLabel="Mark refunded" danger
        busy={busyKey === refundTarget?._id} onClose={() => setRefundTarget(null)} onConfirm={doRefund}>
        {refundTarget && `${formatCurrency(refundTarget.amount)} will be removed from revenue. Only do this after the money has been returned.`}
      </ConfirmDialog>
    </>
  );
}
