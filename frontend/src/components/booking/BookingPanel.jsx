import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CircleCheck, CircleX } from 'lucide-react';
import toast from 'react-hot-toast';
import { checkRoomAvailability, createBooking } from '../../api/bookingApi';
import { getErrorMessage } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import FormAlert from '../forms/FormAlert';
import PriceBreakdown from './PriceBreakdown';
import { addDaysISO, formatCurrency, todayISO } from '../../utils/format';
import { validateStayDates } from '../../utils/validators';

/**
 * Booking form on the room page:
 * 1. Choose dates and guests, then check availability (the server checks live bookings).
 * 2. If available, see the server-calculated price and book.
 * The server checks everything again when the booking is created.
 */
export default function BookingPanel({ room }) {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayISO();

  const [form, setForm] = useState({
    checkIn: searchParams.get('checkIn') || '',
    checkOut: searchParams.get('checkOut') || '',
    guests: searchParams.get('guests') || '1',
  });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null); // availability answer from the server
  const [checking, setChecking] = useState(false);
  const [specialRequests, setSpecialRequests] = useState('');
  const [booking, setBooking] = useState(false);
  const [formError, setFormError] = useState('');

  async function runCheck(values) {
    const found = validateStayDates(values.checkIn, values.checkOut, today);
    const guests = Number(values.guests);
    if (!Number.isInteger(guests) || guests < 1) found.guests = 'Enter at least 1 guest.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setChecking(true);
    setFormError('');
    try {
      const answer = await checkRoomAvailability(room._id, values);
      setResult(answer);
      // Keep the dates in the URL so they survive a login redirect or a page refresh.
      setSearchParams(values, { replace: true });
    } catch (error) {
      setResult(null);
      setFormError(getErrorMessage(error));
    } finally {
      setChecking(false);
    }
  }

  // If the page was opened with dates (e.g. from the Rooms search), check right away.
  useEffect(() => {
    if (form.checkIn && form.checkOut) runCheck(form);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room._id]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      if (name === 'checkIn' && value && (!next.checkOut || next.checkOut <= value)) next.checkOut = addDaysISO(value, 1);
      return next;
    });
    setErrors((e) => ({ ...e, [name]: '' }));
    setResult(null); // an old answer no longer applies
  }

  async function handleBook() {
    if (!user) {
      navigate('/login', { state: { from: { pathname: location.pathname, search: `?${new URLSearchParams(form)}` } } });
      return;
    }
    setBooking(true);
    setFormError('');
    try {
      const created = await createBooking({
        room: room._id,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: Number(form.guests),
        specialRequests: specialRequests.trim() || undefined,
      });
      toast.success('Booking received.');
      navigate(`/account/bookings/${created._id}`, { state: { justBooked: true } });
    } catch (error) {
      setFormError(getErrorMessage(error));
      if (error.response?.data?.code === 'ROOM_UNAVAILABLE') {
        setResult((r) => (r ? { ...r, available: false, reason: 'BOOKED', message: 'This room was just booked for some of these nights.' } : r));
      }
      setBooking(false);
    }
  }

  const fieldClass = (name) => `field ${errors[name] ? 'border-chili' : ''}`;
  const otherRoomsLink = `/rooms?${new URLSearchParams(form)}`;

  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <p>
        <span className="font-display text-3xl">{formatCurrency(room.pricePerNight)}</span>
        <span className="text-muted"> per night</span>
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCheck(form);
        }}
        noValidate
        className="mt-5 grid grid-cols-2 gap-3"
      >
        <div>
          <label htmlFor="bp-checkIn" className="label">Check-in</label>
          <input id="bp-checkIn" name="checkIn" type="date" min={today} value={form.checkIn} onChange={handleChange}
            className={fieldClass('checkIn')} aria-invalid={errors.checkIn ? 'true' : undefined}
            aria-describedby={errors.checkIn ? 'bp-checkIn-error' : undefined} />
        </div>
        <div>
          <label htmlFor="bp-checkOut" className="label">Check-out</label>
          <input id="bp-checkOut" name="checkOut" type="date" min={form.checkIn ? addDaysISO(form.checkIn, 1) : today}
            value={form.checkOut} onChange={handleChange} className={fieldClass('checkOut')}
            aria-invalid={errors.checkOut ? 'true' : undefined} aria-describedby={errors.checkOut ? 'bp-checkOut-error' : undefined} />
        </div>
        {(errors.checkIn || errors.checkOut) && (
          <div className="col-span-2 space-y-1 text-xs text-chili">
            {errors.checkIn && <p id="bp-checkIn-error">{errors.checkIn}</p>}
            {errors.checkOut && <p id="bp-checkOut-error">{errors.checkOut}</p>}
          </div>
        )}
        <div className="col-span-2">
          <label htmlFor="bp-guests" className="label">Guests</label>
          <select id="bp-guests" name="guests" value={form.guests} onChange={handleChange} className={fieldClass('guests')}>
            {Array.from({ length: Math.max(room.maxOccupancy, Number(form.guests) || 1) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n} {n === 1 ? 'guest' : 'guests'}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">This room fits up to {room.maxOccupancy} guests.</p>
        </div>
        <button type="submit" className="btn btn-outline col-span-2" disabled={checking}>
          {checking ? 'Checking…' : 'Check availability'}
        </button>
      </form>

      <div className="mt-5 space-y-4" aria-live="polite">
        <FormAlert message={formError} />

        {result && !result.available && (
          <div className="rounded-md bg-chili/5 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-chili">
              <CircleX className="h-4 w-4" aria-hidden="true" /> Not available
            </p>
            <p className="mt-1 text-ink">{result.message}</p>
            <Link to={otherRoomsLink} className="mt-2 inline-block font-semibold text-marigold-deep hover:underline">
              See other rooms for these dates
            </Link>
          </div>
        )}

        {result?.available && (
          <>
            <p className="flex items-center gap-2 text-sm font-semibold text-leaf">
              <CircleCheck className="h-4 w-4" aria-hidden="true" /> Available for your dates
            </p>
            <PriceBreakdown pricePerNight={room.pricePerNight} nights={result.nights} pricing={result.pricing} />

            {user && !isAdmin && (
              <div>
                <label htmlFor="bp-requests" className="label">Special requests (optional)</label>
                <textarea id="bp-requests" rows={3} maxLength={500} value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)} className="field" placeholder="Late arrival, extra pillows…" />
              </div>
            )}

            {isAdmin ? (
              <p className="text-sm text-muted">Admin accounts cannot make bookings. Log in with a customer account to book.</p>
            ) : (
              <button type="button" className="btn btn-primary w-full" onClick={handleBook} disabled={booking}>
                {booking ? 'Booking…' : user ? 'Book now' : 'Log in to book'}
              </button>
            )}
            <p className="text-xs text-muted">Pay at the hotel. No payment is taken online.</p>
          </>
        )}
      </div>
    </div>
  );
}
