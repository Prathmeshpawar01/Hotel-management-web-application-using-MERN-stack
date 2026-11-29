import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Sparkles } from 'lucide-react';
import { recommendRooms } from '../../api/aiApi';
import { getErrorMessage } from '../../api/axiosClient';
import FormAlert from '../forms/FormAlert';
import ImageWithFallback from '../common/ImageWithFallback';
import SourceBadge from './SourceBadge';
import { addDaysISO, formatCurrency, todayISO } from '../../utils/format';
import { validateStayDates } from '../../utils/validators';

const FACILITIES = ['Wi-Fi', 'Balcony', 'Bathtub', 'Work desk', 'Smart TV', 'Mini fridge', 'Sofa bed', 'Separate lounge'];

/**
 * "Help me choose": the server finds rooms that are really available, and the AI
 * (or simple rules, if AI is off) suggests the best fits with a short reason.
 */
export default function RoomRecommender({ initial = {} }) {
  const today = todayISO();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    checkIn: initial.checkIn || '', checkOut: initial.checkOut || '', guests: initial.guests || '2', budget: '', notes: '',
  });
  const [facilities, setFacilities] = useState([]);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(name, value) {
    setForm((f) => {
      const next = { ...f, [name]: value };
      if (name === 'checkIn' && value && (!next.checkOut || next.checkOut <= value)) next.checkOut = addDaysISO(value, 1);
      return next;
    });
    setErrors((e) => ({ ...e, [name]: '' }));
  }

  async function submit(event) {
    event.preventDefault();
    const found = validateStayDates(form.checkIn, form.checkOut, today);
    if (form.budget && Number(form.budget) <= 0) found.budget = 'Enter a budget above zero.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    setError('');
    try {
      setResult(await recommendRooms({
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: Number(form.guests),
        budget: form.budget ? Number(form.budget) : undefined,
        facilities,
        notes: form.notes.trim() || undefined,
      }));
    } catch (err) {
      setResult(null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const stayQuery = result ? `?${new URLSearchParams({ checkIn: result.checkIn, checkOut: result.checkOut, guests: form.guests })}` : '';

  return (
    <section className="mb-8 rounded-lg border border-line bg-white" aria-labelledby="room-help-heading">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="room-help"
        className="flex w-full items-center justify-between gap-3 p-5 text-left">
        <span className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-marigold-deep" aria-hidden="true" />
          <span>
            <span id="room-help-heading" className="block font-semibold">Help me choose a room</span>
            <span className="block text-sm text-muted">Tell us what matters and get suggestions from rooms that are free for your dates.</span>
          </span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div id="room-help" className="border-t border-line p-5">
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="rr-in" className="label">Check-in</label>
              <input id="rr-in" type="date" min={today} value={form.checkIn} onChange={(e) => update('checkIn', e.target.value)} className={`field ${errors.checkIn ? 'border-chili' : ''}`} />
              {errors.checkIn && <p className="mt-1 text-xs text-chili">{errors.checkIn}</p>}
            </div>
            <div>
              <label htmlFor="rr-out" className="label">Check-out</label>
              <input id="rr-out" type="date" min={form.checkIn ? addDaysISO(form.checkIn, 1) : today} value={form.checkOut} onChange={(e) => update('checkOut', e.target.value)} className={`field ${errors.checkOut ? 'border-chili' : ''}`} />
              {errors.checkOut && <p className="mt-1 text-xs text-chili">{errors.checkOut}</p>}
            </div>
            <div>
              <label htmlFor="rr-guests" className="label">Guests</label>
              <input id="rr-guests" type="number" min="1" max="10" value={form.guests} onChange={(e) => update('guests', e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="rr-budget" className="label">Budget per night (optional)</label>
              <input id="rr-budget" type="number" min="1" step="100" value={form.budget} onChange={(e) => update('budget', e.target.value)} className={`field ${errors.budget ? 'border-chili' : ''}`} placeholder="₹" />
              {errors.budget && <p className="mt-1 text-xs text-chili">{errors.budget}</p>}
            </div>
            <fieldset className="sm:col-span-2 lg:col-span-4">
              <legend className="label">Nice to have</legend>
              <div className="flex flex-wrap gap-2">
                {FACILITIES.map((f) => {
                  const on = facilities.includes(f);
                  return (
                    <label key={f} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ${on ? 'bg-ink text-white' : 'bg-white ring-1 ring-line'}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => setFacilities((list) => (on ? list.filter((x) => x !== f) : [...list, f]))} />
                      {f}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="rr-notes" className="label">Anything else? (optional)</label>
              <input id="rr-notes" maxLength={300} value={form.notes} onChange={(e) => update('notes', e.target.value)} className="field" placeholder="Travelling with a toddler, need a quiet room…" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>{loading ? 'Finding rooms…' : 'Suggest rooms'}</button>
            </div>
          </form>

          <div className="mt-5 space-y-4" aria-live="polite">
            <FormAlert message={error} />
            {result && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">{result.summary}</p>
                  <SourceBadge source={result.source} />
                </div>
                <ul className="grid gap-4 md:grid-cols-3">
                  {result.items.map(({ room, reason }) => (
                    <li key={room._id} className="overflow-hidden rounded-lg border border-line">
                      <ImageWithFallback src={room.images?.[0]} alt="" className="aspect-[16/10] w-full" />
                      <div className="p-4">
                        <p className="font-semibold">{room.name}</p>
                        <p className="mt-1 text-sm text-muted">{reason}</p>
                        <p className="mt-2 text-sm">{formatCurrency(room.pricing.total)} for {room.pricing.nights} {room.pricing.nights === 1 ? 'night' : 'nights'}, incl. taxes</p>
                        <Link to={`/rooms/${room._id}${stayQuery}`} className="btn btn-dark mt-3 w-full">View and book</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
