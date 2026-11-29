import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { listBookings, setBookingStatus } from '../../api/adminApi';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import RecordPaymentButton from '../../components/admin/RecordPaymentButton';
import { actionButton, table, tableWrap, td, th } from '../../components/admin/table';
import { formatCurrency, formatDateTime, formatStayDate } from '../../utils/format';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'cancellation-requests', label: 'Cancellation requests' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export default function AdminBookings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('view') === 'cancellation-requests' ? 'cancellation-requests' : searchParams.get('status') || 'all';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const { busyKey, run } = useAction();

  const params = {
    page,
    search: search || undefined,
    ...(tab === 'cancellation-requests' ? { view: 'cancellation-requests' } : tab !== 'all' ? { status: tab } : {}),
  };
  const bookings = useFetch(() => listBookings(params), [tab, search, page]);

  function chooseTab(value) {
    setPage(1);
    if (value === 'all') setSearchParams({});
    else if (value === 'cancellation-requests') setSearchParams({ view: value });
    else setSearchParams({ status: value });
  }

  async function changeStatus(booking, status) {
    const { ok } = await run(`${booking._id}-${status}`, () => setBookingStatus(booking._id, status), `Booking ${booking.bookingCode} ${status.toLowerCase()}.`);
    if (ok) bookings.reload();
    return ok;
  }

  return (
    <>
      <AdminPageHeader title="Bookings" description="Confirm new bookings, handle cancellation requests, and record payments." />
      <FilterBar tabs={TABS} value={tab} onTabChange={chooseTab} searchPlaceholder="Search code, name, or email" onSearch={(v) => { setSearch(v); setPage(1); }} />

      <AsyncContent loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}
        isEmpty={bookings.data?.items.length === 0} empty={{ title: 'No bookings found', message: 'Try another filter or search.' }}>
        <div className={tableWrap}>
          <table className={table}>
            <thead>
              <tr>
                <th className={th}>Guest</th><th className={th}>Stay</th><th className={th}>Room</th>
                <th className={th}>Total</th><th className={th}>Status</th><th className={th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.data?.items.map((b) => (
                <tr key={b._id}>
                  <td className={td}>
                    <p className="font-medium">{b.user?.name}</p>
                    <p className="text-xs text-muted">{b.user?.phone}</p>
                    <p className="text-xs text-muted">{b.bookingCode}</p>
                  </td>
                  <td className={td}>
                    {formatStayDate(b.checkIn)} to {formatStayDate(b.checkOut)}
                    <p className="text-xs text-muted">{b.nights} nights, {b.guests} guests</p>
                    {b.specialRequests && <p className="mt-1 text-xs">Note: {b.specialRequests}</p>}
                  </td>
                  <td className={td}>{b.roomSnapshot.name}<p className="text-xs text-muted">No. {b.roomSnapshot.roomNumber}</p></td>
                  <td className={td}>{formatCurrency(b.pricing.total)}<p className="text-xs text-muted">{b.paymentStatus}</p></td>
                  <td className={td}>
                    <StatusBadge status={b.status} />
                    {b.policy?.cancellationRequested && (
                      <p className="mt-1 text-xs font-medium text-chili">
                        Cancellation requested {formatDateTime(b.cancellation.requestedAt)}
                        {b.cancellation.reason ? `: ${b.cancellation.reason}` : ''}
                      </p>
                    )}
                  </td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      {b.status === 'Pending' && (
                        <button type="button" className={actionButton} disabled={busyKey === `${b._id}-Confirmed`} onClick={() => changeStatus(b, 'Confirmed')}>Confirm</button>
                      )}
                      {b.status === 'Confirmed' && (
                        <button type="button" className={actionButton} disabled={busyKey === `${b._id}-Completed`} onClick={() => changeStatus(b, 'Completed')}>Mark completed</button>
                      )}
                      {['Confirmed', 'Completed'].includes(b.status) && b.paymentStatus === 'Unpaid' && (
                        <RecordPaymentButton refType="RoomBooking" refId={b._id} amount={b.pricing.total} label={`Booking ${b.bookingCode}`} onRecorded={bookings.reload} />
                      )}
                      {['Pending', 'Confirmed'].includes(b.status) && (
                        <button type="button" className={`${actionButton} text-chili`} onClick={() => setCancelTarget(b)}>Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={bookings.data?.page} pages={bookings.data?.pages} total={bookings.data?.total} onChange={setPage} />
      </AsyncContent>

      <ConfirmDialog open={Boolean(cancelTarget)} title="Cancel this booking?" confirmLabel="Cancel booking" cancelLabel="Keep booking" danger
        busy={busyKey === `${cancelTarget?._id}-Cancelled`} onClose={() => setCancelTarget(null)}
        onConfirm={async () => { if (await changeStatus(cancelTarget, 'Cancelled')) setCancelTarget(null); }}>
        {cancelTarget && <>Booking {cancelTarget.bookingCode} for {cancelTarget.user?.name}. The room will be released for these dates.{cancelTarget.paymentStatus === 'Paid' && ' This booking is paid: remember to record a refund on the Payments page if money is returned.'}</>}
      </ConfirmDialog>
    </>
  );
}
