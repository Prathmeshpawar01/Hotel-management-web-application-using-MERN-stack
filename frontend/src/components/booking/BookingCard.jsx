import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency, formatStayDate } from '../../utils/format';

export default function BookingCard({ booking }) {
  return (
    <Link
      to={`/account/bookings/${booking._id}`}
      className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5 transition-colors hover:border-marigold sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-xl">{booking.roomSnapshot.name}</h3>
          <StatusBadge status={booking.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          {formatStayDate(booking.checkIn)} to {formatStayDate(booking.checkOut)}, {booking.nights}{' '}
          {booking.nights === 1 ? 'night' : 'nights'}, {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}
        </p>
        <p className="mt-1 text-xs text-muted">Booking code {booking.bookingCode}</p>
        {booking.policy?.cancellationRequested && (
          <p className="mt-2 text-xs font-medium text-marigold-deep">Cancellation requested</p>
        )}
      </div>
      <p className="font-display text-2xl">{formatCurrency(booking.pricing.total)}</p>
    </Link>
  );
}
