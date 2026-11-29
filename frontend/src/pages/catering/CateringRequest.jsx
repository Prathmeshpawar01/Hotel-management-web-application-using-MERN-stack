import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { getFoodItems } from '../../api/foodApi';
import { createCateringRequest } from '../../api/orderApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AsyncContent from '../../components/common/AsyncContent';
import PageHeader from '../../components/common/PageHeader';
import VegMark from '../../components/common/VegMark';
import FormAlert from '../../components/forms/FormAlert';
import FormField from '../../components/forms/FormField';
import { addDaysISO, formatCurrency, todayISO } from '../../utils/format';
import { compactErrors, validatePhone } from '../../utils/validators';

const EVENT_TYPES = ['Birthday', 'Wedding', 'Anniversary', 'Corporate', 'Religious function', 'Other'];
const PREFERENCES = ['Veg', 'Non-Veg', 'Mixed'];
const MIN_NOTICE_DAYS = 3;

export default function CateringRequest() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const earliest = addDaysISO(todayISO(), MIN_NOTICE_DAYS);
  const dishes = useFetch(() => getFoodItems({ category: 'party-kitchen', available: 'true' }), []);

  const [form, setForm] = useState({
    eventDate: '',
    eventType: 'Birthday',
    guestCount: '25',
    foodPreference: 'Mixed',
    estimatedBudget: '',
    specialRequests: '',
    contactPhone: user.phone,
  });
  const [selected, setSelected] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);

  if (isAdmin) {
    return <div className="container-page py-20 text-center text-muted">Admin accounts cannot send catering requests.</div>;
  }

  const visibleDishes = (dishes.data?.items || []).filter((d) => form.foodPreference !== 'Veg' || d.isVeg);

  function update(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
    // A vegetarian event cannot include non-veg dishes: drop them from the selection.
    if (name === 'foodPreference' && value === 'Veg') {
      const vegIds = new Set((dishes.data?.items || []).filter((d) => d.isVeg).map((d) => d._id));
      setSelected((ids) => ids.filter((id) => vegIds.has(id)));
    }
  }

  function toggleDish(id) {
    setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function validate() {
    const guests = Number(form.guestCount);
    return compactErrors({
      eventDate: !form.eventDate ? 'Choose the event date.' : form.eventDate < earliest ? `Please give us at least ${MIN_NOTICE_DAYS} days of notice.` : '',
      guestCount: !Number.isInteger(guests) || guests < 10 ? 'Catering starts at 10 guests.' : guests > 1000 ? 'For more than 1000 guests, please call us.' : '',
      estimatedBudget: form.estimatedBudget && Number(form.estimatedBudget) < 0 ? 'Budget cannot be negative.' : '',
      contactPhone: validatePhone(form.contactPhone),
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    try {
      const created = await createCateringRequest({
        eventDate: form.eventDate,
        eventType: form.eventType,
        guestCount: Number(form.guestCount),
        foodPreference: form.foodPreference,
        selectedItems: selected,
        estimatedBudget: form.estimatedBudget ? Number(form.estimatedBudget) : undefined,
        specialRequests: form.specialRequests.trim() || undefined,
        contactPhone: form.contactPhone.trim(),
      });
      toast.success('Catering request sent.');
      navigate(`/account/catering/${created._id}`, { state: { justSent: true } });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
      setSending(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Party Kitchen catering"
        intro="Tell us about your event. Our catering team will reply with a menu and a quote, usually within a day."
        image="https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1600&q=70"
      />
      <div className="container-page py-12">
        <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-3xl space-y-8">
          <FormAlert message={formError} />

          <fieldset className="rounded-lg border border-line bg-white p-6">
            <legend className="px-1 font-display text-2xl">Event details</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <FormField id="ct-date" label="Event date" type="date" min={earliest} value={form.eventDate}
                onChange={(e) => update('eventDate', e.target.value)} error={errors.eventDate} hint={`At least ${MIN_NOTICE_DAYS} days from today`} />
              <FormField id="ct-type" label="Event type" error={errors.eventType}>
                <select id="ct-type" value={form.eventType} onChange={(e) => update('eventType', e.target.value)} className="field">
                  {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField id="ct-guests" label="Number of guests" type="number" min="10" max="1000" inputMode="numeric"
                value={form.guestCount} onChange={(e) => update('guestCount', e.target.value)} error={errors.guestCount} />
              <FormField id="ct-budget" label="Estimated budget in ₹ (optional)" type="number" min="0" step="500" inputMode="numeric"
                value={form.estimatedBudget} onChange={(e) => update('estimatedBudget', e.target.value)} error={errors.estimatedBudget} />
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-line bg-white p-6">
            <legend className="px-1 font-display text-2xl">Food</legend>
            <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Food preference">
              {PREFERENCES.map((p) => (
                <label key={p} className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium ${form.foodPreference === p ? 'bg-ink text-white' : 'bg-white ring-1 ring-line'}`}>
                  <input type="radio" name="foodPreference" value={p} checked={form.foodPreference === p} onChange={() => update('foodPreference', p)} className="sr-only" />
                  {p}
                </label>
              ))}
            </div>

            <p className="mt-6 text-sm font-medium">Dishes you are interested in (optional)</p>
            <div className="mt-3">
              <AsyncContent loading={dishes.loading} error={dishes.error} onRetry={dishes.reload}
                isEmpty={visibleDishes.length === 0} empty={{ title: 'No Party Kitchen dishes listed', message: 'Describe what you would like in the special requests box.' }}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {visibleDishes.map((dish) => (
                    <li key={dish._id}>
                      <label className={`flex cursor-pointer gap-3 rounded-md border p-4 ${selected.includes(dish._id) ? 'border-ink ring-1 ring-ink' : 'border-line'}`}>
                        <input type="checkbox" checked={selected.includes(dish._id)} onChange={() => toggleDish(dish._id)} className="mt-1 accent-ink" />
                        <span>
                          <span className="flex items-center gap-2 font-semibold"><VegMark isVeg={dish.isVeg} /> {dish.name}</span>
                          <span className="mt-1 block text-xs text-muted">{dish.description}</span>
                          <span className="mt-1 block text-sm">{formatCurrency(dish.price)}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </AsyncContent>
            </div>
            {errors.selectedItems && <p className="mt-2 text-xs text-chili">{errors.selectedItems}</p>}
            <p className="mt-4 text-xs text-muted">Listed prices are a guide. The final quote comes from our catering team.</p>
          </fieldset>

          <fieldset className="rounded-lg border border-line bg-white p-6">
            <legend className="px-1 font-display text-2xl">Anything else</legend>
            <div className="mt-4 space-y-5">
              <div>
                <label htmlFor="ct-requests" className="label">Special requests (optional)</label>
                <textarea id="ct-requests" rows={4} maxLength={1000} value={form.specialRequests} className="field"
                  onChange={(e) => update('specialRequests', e.target.value)} placeholder="Jain food for 10 guests, a cake counter, serving staff…" />
              </div>
              <FormField id="ct-phone" label="Phone number for our team" type="tel" value={form.contactPhone}
                onChange={(e) => update('contactPhone', e.target.value)} error={errors.contactPhone} />
            </div>
          </fieldset>

          <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={sending}>
            {sending ? 'Sending…' : 'Send catering request'}
          </button>
        </form>
      </div>
    </>
  );
}
