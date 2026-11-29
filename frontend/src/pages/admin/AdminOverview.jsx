import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import { getStats, listBookings, listOrders } from '../../api/adminApi';
import AsyncContent from '../../components/common/AsyncContent';
import StatusBadge from '../../components/common/StatusBadge';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { formatCurrency, formatDateTime, formatStayDate } from '../../utils/format';

function Stat({ label, value, note, to, highlight }) {
  const content = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </>
  );
  const classes = `block rounded-lg border bg-white p-5 ${highlight ? 'border-marigold' : 'border-line'} ${to ? 'hover:border-ink' : ''}`;
  return to ? <Link to={to} className={classes}>{content}</Link> : <div className={classes}>{content}</div>;
}

export default function AdminOverview() {
  const stats = useFetch(getStats, []);
  const pendingBookings = useFetch(() => listBookings({ status: 'Pending', view: 'upcoming', limit: 5 }), []);
  const kitchen = useFetch(() => listOrders({ view: 'active', limit: 5 }), []);
  const s = stats.data;

  return (
    <>
      <AdminPageHeader title="Overview" description="What needs attention today." />

      <AsyncContent loading={stats.loading} error={stats.error} onRetry={stats.reload}>
        {s && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Pending bookings" value={s.bookings.pending} note="Waiting for confirmation" to="/admin/bookings?status=Pending" highlight={s.bookings.pending > 0} />
              <Stat label="New food orders" value={s.orders.pending} note={`${s.orders.inKitchen} in the kitchen`} to="/admin/orders" highlight={s.orders.pending > 0} />
              <Stat label="Cancellation requests" value={s.bookings.cancellationRequests} to="/admin/bookings?view=cancellation-requests" highlight={s.bookings.cancellationRequests > 0} />
              <Stat label="Open catering requests" value={s.catering.open} to="/admin/catering" highlight={s.catering.open > 0} />
              <Stat label="Check-ins today" value={s.bookings.checkInsToday} />
              <Stat label="Total bookings" value={s.bookings.total} />
              <Stat label="Total food orders" value={s.orders.total} />
              <Stat label="Customers" value={s.customers} note="Excludes sample accounts" to="/admin/customers" />
              <Stat label="Rooms" value={s.rooms.active} note={`${s.rooms.total - s.rooms.active} inactive`} to="/admin/rooms" />
              <Stat label="Reviews to moderate" value={s.reviews.pending} to="/admin/reviews" highlight={s.reviews.pending > 0} />
            </div>

            <section className="mt-6 rounded-lg border border-line bg-white p-6" aria-labelledby="revenue-heading">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <h2 id="revenue-heading" className="text-2xl">Verified revenue</h2>
                <Link to="/admin/payments" className="text-sm font-semibold text-marigold-deep hover:underline">See payments</Link>
              </div>
              <p className="mt-1 text-xs text-muted">Only payments recorded as received. Unpaid, cancelled, and refunded amounts are not included.</p>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                <div><dt className="text-sm text-muted">All time</dt><dd className="font-display text-3xl">{formatCurrency(s.revenue.total)}</dd></div>
                <div><dt className="text-sm text-muted">Last 30 days</dt><dd className="font-display text-2xl">{formatCurrency(s.revenue.last30Days)}</dd></div>
                <div><dt className="text-sm text-muted">Rooms</dt><dd className="text-xl">{formatCurrency(s.revenue.byType.RoomBooking)}</dd></div>
                <div><dt className="text-sm text-muted">Food</dt><dd className="text-xl">{formatCurrency(s.revenue.byType.FoodOrder)}</dd></div>
                <div><dt className="text-sm text-muted">Catering</dt><dd className="text-xl">{formatCurrency(s.revenue.byType.CateringRequest)}</dd></div>
              </dl>
            </section>
          </>
        )}
      </AsyncContent>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="pb-heading">
          <h2 id="pb-heading" className="text-2xl">Bookings to confirm</h2>
          <div className="mt-4">
            <AsyncContent loading={pendingBookings.loading} error={pendingBookings.error} onRetry={pendingBookings.reload}
              isEmpty={pendingBookings.data?.items.length === 0} empty={{ title: 'All caught up', message: 'No upcoming bookings are waiting.' }}>
              <ul className="divide-y divide-line">
                {pendingBookings.data?.items.map((b) => (
                  <li key={b._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="block font-medium">{b.user?.name}, {b.roomSnapshot.name}</span>
                      <span className="text-muted">{formatStayDate(b.checkIn)} to {formatStayDate(b.checkOut)}</span>
                    </span>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
              <Link to="/admin/bookings?status=Pending" className="mt-3 inline-block text-sm font-semibold text-marigold-deep hover:underline">Manage bookings</Link>
            </AsyncContent>
          </div>
        </section>

        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="kq-heading">
          <h2 id="kq-heading" className="text-2xl">Kitchen queue</h2>
          <div className="mt-4">
            <AsyncContent loading={kitchen.loading} error={kitchen.error} onRetry={kitchen.reload}
              isEmpty={kitchen.data?.items.length === 0} empty={{ title: 'Kitchen is clear', message: 'No food orders in progress.' }}>
              <ul className="divide-y divide-line">
                {kitchen.data?.items.map((o) => (
                  <li key={o._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="block font-medium">{o.orderCode}, {o.serviceType}{o.contact?.roomNumber ? `, room ${o.contact.roomNumber}` : ''}</span>
                      <span className="text-muted">{formatDateTime(o.createdAt)}</span>
                    </span>
                    <StatusBadge status={o.status} />
                  </li>
                ))}
              </ul>
              <Link to="/admin/orders" className="mt-3 inline-block text-sm font-semibold text-marigold-deep hover:underline">Open the kitchen queue</Link>
            </AsyncContent>
          </div>
        </section>
      </div>
    </>
  );
}
