import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useHotel } from '../../context/HotelContext';
import { updateHotel } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import FormField from '../../components/forms/FormField';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import ImageField from '../../components/admin/ImageField';
import ListEditor from '../../components/admin/ListEditor';

/** Turns the hotel document into form state (strings for inputs). */
function toForm(h) {
  return {
    name: h.name || '', tagline: h.tagline || '', description: h.description || '', heroImage: h.heroImage || '',
    photos: (h.photos || []).map((p) => p.url), captions: (h.photos || []).map((p) => p.caption || ''),
    address: { line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', ...h.address },
    phone: h.phone || '', email: h.email || '', checkInTime: h.checkInTime || '', checkOutTime: h.checkOutTime || '',
    policies: h.policies || [], offers: h.offers || [],
    restaurant: { name: '', cuisine: '', hours: '', description: '', ...h.restaurant },
    charges: { roomTaxPercent: 12, foodTaxPercent: 5, roomDeliveryCharge: 30, ...h.charges },
    cancellationFreeHours: h.cancellationFreeHours ?? 24,
  };
}

export default function AdminHotel() {
  const { hotel, loading, error, reload } = useHotel();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (hotel) setForm(toForm(hotel));
    else if (!loading && error) setForm((current) => current || toForm({})); // not set up yet: start with an empty form
  }, [hotel, loading, error]);

  if (loading && !form) return <LoadingState />;
  if (!form) return <ErrorState message={error} onRetry={reload} />;

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  const setIn = (group, name) => (e) => setForm((f) => ({ ...f, [group]: { ...f[group], [name]: e.target.value } }));
  const err = (path) => errors[path];

  async function save(event) {
    event.preventDefault();
    const payload = {
      name: form.name.trim(), tagline: form.tagline.trim(), description: form.description.trim(), heroImage: form.heroImage || '',
      photos: form.photos.map((url, i) => ({ url, caption: (form.captions[i] || '').trim() })),
      address: { ...form.address, line2: form.address.line2 || undefined },
      phone: form.phone.trim(), email: form.email.trim(), checkInTime: form.checkInTime.trim(), checkOutTime: form.checkOutTime.trim(),
      policies: form.policies.filter((p) => p.title.trim() && p.text.trim()),
      offers: form.offers.filter((o) => o.title.trim() && o.description.trim()),
      restaurant: form.restaurant,
      charges: { roomTaxPercent: Number(form.charges.roomTaxPercent), foodTaxPercent: Number(form.charges.foodTaxPercent), roomDeliveryCharge: Number(form.charges.roomDeliveryCharge) },
      cancellationFreeHours: Number(form.cancellationFreeHours),
    };
    setSaving(true);
    try {
      await updateHotel(payload);
      toast.success('Hotel information saved.');
      setErrors({});
      reload(); // refresh the navbar, footer, and public pages
    } catch (e) {
      setErrors(getFieldErrors(e));
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const section = 'rounded-lg border border-line bg-white p-6 space-y-5';

  return (
    <form onSubmit={save} noValidate>
      <AdminPageHeader title="Hotel information" description="Shown on the Home and About pages, used by the hotel assistant, and used to calculate prices."
        actions={<button type="submit" className="btn btn-dark" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>} />

      <div className="space-y-6">
        <section className={section} aria-labelledby="h-general">
          <h2 id="h-general" className="text-2xl">General</h2>
          <FormField id="h-name" label="Hotel name" value={form.name} onChange={set('name')} error={err('name')} />
          <FormField id="h-tagline" label="Tagline" value={form.tagline} onChange={set('tagline')} error={err('tagline')} maxLength={160} />
          <div>
            <label htmlFor="h-desc" className="label">Description</label>
            <textarea id="h-desc" rows={4} value={form.description} onChange={set('description')} className="field" maxLength={2000} />
          </div>
          <ImageField label="Home page banner photo" value={form.heroImage} onChange={(heroImage) => setForm((f) => ({ ...f, heroImage }))} error={err('heroImage')} />
          <ImageField label="About page photos" value={form.photos} multiple max={12}
            onChange={(photos) => setForm((f) => ({ ...f, photos, captions: photos.map((url) => f.captions[f.photos.indexOf(url)] || '') }))} />
          {form.photos.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {form.photos.map((url, i) => (
                <FormField key={url} id={`h-cap-${i}`} label={`Caption for photo ${i + 1}`} value={form.captions[i] || ''}
                  onChange={(e) => setForm((f) => ({ ...f, captions: f.captions.map((c, j) => (j === i ? e.target.value : c)) }))} />
              ))}
            </div>
          )}
        </section>

        <section className={section} aria-labelledby="h-contact">
          <h2 id="h-contact" className="text-2xl">Contact and address</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="h-phone" label="Phone" value={form.phone} onChange={set('phone')} error={err('phone')} />
            <FormField id="h-email" label="Email" type="email" value={form.email} onChange={set('email')} error={err('email')} />
            <FormField id="h-line1" label="Address line 1" value={form.address.line1} onChange={setIn('address', 'line1')} error={err('address.line1')} />
            <FormField id="h-line2" label="Address line 2 (optional)" value={form.address.line2 || ''} onChange={setIn('address', 'line2')} />
            <FormField id="h-city" label="City" value={form.address.city} onChange={setIn('address', 'city')} error={err('address.city')} />
            <FormField id="h-state" label="State" value={form.address.state} onChange={setIn('address', 'state')} error={err('address.state')} />
            <FormField id="h-pin" label="PIN code" value={form.address.pincode} onChange={setIn('address', 'pincode')} error={err('address.pincode')} inputMode="numeric" />
            <FormField id="h-country" label="Country" value={form.address.country} onChange={setIn('address', 'country')} error={err('address.country')} />
          </div>
        </section>

        <section className={section} aria-labelledby="h-policies">
          <h2 id="h-policies" className="text-2xl">Stay policies</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField id="h-in" label="Check-in time" value={form.checkInTime} onChange={set('checkInTime')} hint="e.g. 12:00 PM" error={err('checkInTime')} />
            <FormField id="h-out" label="Check-out time" value={form.checkOutTime} onChange={set('checkOutTime')} hint="e.g. 11:00 AM" error={err('checkOutTime')} />
            <FormField id="h-cancel" label="Free cancellation (hours before check-in)" type="number" min="0" max="168"
              value={form.cancellationFreeHours} onChange={set('cancellationFreeHours')} error={err('cancellationFreeHours')} />
          </div>
          <ListEditor label="Policies" items={form.policies} onChange={(policies) => setForm((f) => ({ ...f, policies }))} addLabel="Add policy"
            fields={[{ name: 'title', label: 'Title' }, { name: 'text', label: 'Text', multiline: true }]} />
        </section>

        <section className={section} aria-labelledby="h-restaurant">
          <h2 id="h-restaurant" className="text-2xl">Restaurant</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="h-rname" label="Restaurant name" value={form.restaurant.name} onChange={setIn('restaurant', 'name')} error={err('restaurant.name')} />
            <FormField id="h-rhours" label="Opening hours" value={form.restaurant.hours} onChange={setIn('restaurant', 'hours')} />
          </div>
          <FormField id="h-rcuisine" label="Cuisine" value={form.restaurant.cuisine} onChange={setIn('restaurant', 'cuisine')} />
          <div>
            <label htmlFor="h-rdesc" className="label">Description</label>
            <textarea id="h-rdesc" rows={3} value={form.restaurant.description} onChange={setIn('restaurant', 'description')} className="field" />
          </div>
        </section>

        <section className={section} aria-labelledby="h-offers">
          <h2 id="h-offers" className="text-2xl">Offers</h2>
          <p className="text-sm text-muted">Shown on the home page. Offers are applied by staff at the hotel, not to online prices.</p>
          <ListEditor label="Current offers" items={form.offers} onChange={(offers) => setForm((f) => ({ ...f, offers }))} addLabel="Add offer" max={10}
            fields={[{ name: 'title', label: 'Title' }, { name: 'description', label: 'Description', multiline: true }]} />
        </section>

        <section className={section} aria-labelledby="h-charges">
          <h2 id="h-charges" className="text-2xl">Taxes and charges</h2>
          <p className="text-sm text-muted">Used by the server for every new booking and order. Existing bookings and orders keep the rates they were made with. Check the GST rates that apply to your hotel.</p>
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField id="h-rtax" label="Room tax (%)" type="number" min="0" max="28" step="0.5" value={form.charges.roomTaxPercent} onChange={setIn('charges', 'roomTaxPercent')} error={err('charges.roomTaxPercent')} />
            <FormField id="h-ftax" label="Food tax (%)" type="number" min="0" max="28" step="0.5" value={form.charges.foodTaxPercent} onChange={setIn('charges', 'foodTaxPercent')} error={err('charges.foodTaxPercent')} />
            <FormField id="h-dc" label="Room delivery charge (₹)" type="number" min="0" max="1000" value={form.charges.roomDeliveryCharge} onChange={setIn('charges', 'roomDeliveryCharge')} error={err('charges.roomDeliveryCharge')} />
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" className="btn btn-dark" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </div>
    </form>
  );
}
