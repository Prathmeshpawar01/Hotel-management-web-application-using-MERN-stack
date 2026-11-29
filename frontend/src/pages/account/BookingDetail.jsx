import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { cancelBooking, getBooking } from '../../api/bookingApi';
import { getErrorMessage } from '../../api/axiosClient';
import { useHotel } from '../../context/HotelContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import StatusBadge from '../../components/common/StatusBadge';
import PriceBreakdown from '../../components/booking/PriceBreakdown';
import { formatDateTime, formatStayDate } from '../../utils/format';

const STATUS_HELP = {
  Pending: 'The hotel has received your booking and will confirm it shortly.',
  Confirmed: 'Your room is confirmed. See you soon.',
  Completed: 'Thank you for staying with us.',
  Cancelled: 'This booking was cancelled. The room has been released.',
};

export default function BookingDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { hotel } = useHotel();
  const justBooked = Boolean(location.state?.justBooked);
  const loaded = useFetch(() => getBooking(id), [id]);

  const [booking, setBooking] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (loaded.data) setBooking(loaded.data);
  }, [loaded.data]);

  if (loaded.loading && !booking) return <LoadingState label="Loading booking…" className="min-h-[50vh]" />;
  if (loaded.error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={loaded.error} onRetry={loaded.reload} />
        <p className="mt-6 text-center">
          <Link to="/account/bookings" className="font-semibold text-marigold-deep hover:underline">Back to my bookings</Link>
        </p>
      </div>
    );
  }
  if (!booking) return null;

  const { policy } = booking;
  const isRequest = policy.canRequestCancellation;

  async function handleCancel() {
    setCancelling(true);
    try {
      const result = await cancelBooking(booking._id, reason.trim());
      setBooking(result.booking);
      toast.success(result.message);
      setDialogOpen(false);
      setReason('');
    } catch (error) {
      toast.error(getErrorMessage(error));
      loaded.reload();
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="container-page py-12">
      <Link to="/account/bookings" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My bookings
      </Link>

      {justBooked && booking.status === 'Pending' && (
        <div className="mt-6 flex gap-3 rounded-lg border border-leaf/30 bg-leaf/5 p-5" role="status">
          <CircleCheck className="h-6 w-6 shrink-0 text-leaf" aria-hidden="true" />
          <div>
            <p className="font-semibold">Booking received</p>
            <p className="mt-1 text-sm text-muted">
              Your booking code is <strong className="text-ink">{booking.bookingCode}</strong>. Show it at the front desk when you arrive.
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <h1 className="text-4xl sm:text-5xl">{booking.roomSnapshot.name}</h1>
        <StatusBadge status={booking.status} />
      </div>
      <p className="mt-2 text-muted">{STATUS_HELP[booking.status]}</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <section className="rounded-lg border border-line bg-white p-6 lg:col-span-2" aria-labelledby="stay-heading">
          <h2 id="stay-heading" className="text-2xl">Your stay</h2>
          <dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Check-in</dt>
              <dd className="font-medium">
                {formatStayDate(booking.checkIn, { weekday: true })}, from {hotel?.checkInTime || '12:00 PM'}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Check-out</dt>
              <dd className="font-medium">
                {formatStayDate(booking.checkOut, { weekday: true })}, by {hotel?.checkOutTime || '11:00 AM'}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Room</dt>
              <dd className="font-medium">
                {booking.roomSnapshot.type} room, number {booking.roomSnapshot.roomNumber}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Guests</dt>
              <dd className="font-medium">{booking.guests}</dd>
            </div>
            <div>
              <dt className="text-muted">Booking code</dt>
              <dd className="font-medium">{booking.bookingCode}</dd>
            </div>
            <div>
              <dt className="text-muted">Booked on</dt>
              <dd className="font-medium">{formatDateTime(booking.createdAt)}</dd>
            </div>
            {booking.specialRequests && (
              <div className="sm:col-span-2">
                <dt className="text-muted">Special requests</dt>
                <dd className="font-medium">{booking.specialRequests}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="price-heading">
          <h2 id="price-heading" className="text-2xl">Price</h2>
          <div className="mt-5">
            <PriceBreakdown pricePerNight={booking.roomSnapshot.pricePerNight} nights={booking.nights} pricing={booking.pricing} />
          </div>
          <p className="mt-4 text-sm text-muted">
            {booking.paymentMethod}. Payment status: <span className="font-medium text-ink">{booking.paymentStatus}</span>
          </p>
        </section>
      </div>

      <section className="mt-8 rounded-lg border border-line bg-white p-6" aria-labelledby="cancel-heading">
        <h2 id="cancel-heading" className="text-2xl">Cancellation</h2>
        {booking.status === 'Cancelled' && (
          <p className="mt-3 text-sm text-muted">
            Cancelled on {formatDateTime(booking.cancellation?.cancelledAt)}
            {booking.cancellation?.reason ? `. Reason: ${booking.cancellation.reason}` : '.'}
          </p>
        )}
        {booking.status === 'Completed' && (
          <p className="mt-3 text-sm text-muted">
            This stay is complete.{' '}
            <Link to={`/account/reviews?booking=${booking._id}`} className="font-semibold text-marigold-deep hover:underline">Write a review</Link>
          </p>
        )}
        {policy.canCancelNow && (
          <>
            <p className="mt-3 text-sm">
              Free cancellation until <strong>{formatDateTime(policy.freeCancellationUntil)}</strong>.
            </p>
            <button type="button" className="btn btn-outline mt-4" onClick={() => setDialogOpen(true)}>Cancel booking</button>
          </>
        )}
        {isRequest && (
          <>
            <p className="mt-3 text-sm">
              Free cancellation ended on {formatDateTime(policy.freeCancellationUntil)}. You can still ask the hotel to cancel; staff will review your request.
            </p>
            <button type="button" className="btn btn-outline mt-4" onClick={() => setDialogOpen(true)}>Request cancellation</button>
          </>
        )}
        {policy.cancellationRequested && (
          <p className="mt-3 text-sm">
            You requested cancellation on {formatDateTime(booking.cancellation.requestedAt)}. The hotel will review it.
          </p>
        )}
        {['Pending', 'Confirmed'].includes(booking.status) && !policy.canCancelNow && !isRequest && !policy.cancellationRequested && (
          <p className="mt-3 text-sm text-muted">This booking can no longer be cancelled online. Please contact the hotel.</p>
        )}
      </section>

      <ConfirmDialog
        open={dialogOpen}
        title={isRequest ? 'Request cancellation?' : 'Cancel this booking?'}
        confirmLabel={isRequest ? 'Send request' : 'Cancel booking'}
        cancelLabel="Keep booking"
        danger
        busy={cancelling}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleCancel}
      >
        <p>
          {isRequest
            ? 'The free cancellation period has passed. The hotel will decide whether to cancel.'
            : 'Your room will be released right away. This cannot be undone.'}
        </p>
        <label htmlFor="cancel-reason" className="label mt-4">Reason (optional)</label>
        <textarea id="cancel-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="field" />
      </ConfirmDialog>
    </div>
  );
}
