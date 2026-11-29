import { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { recommendFood } from '../../api/aiApi';
import { getErrorMessage } from '../../api/axiosClient';
import { useCart } from '../../context/CartContext';
import FormAlert from '../forms/FormAlert';
import VegMark from '../common/VegMark';
import SourceBadge from './SourceBadge';
import { formatCurrency } from '../../utils/format';

const ALLERGENS = ['Dairy', 'Nuts', 'Peanuts', 'Gluten', 'Egg', 'Fish', 'Shellfish', 'Soy'];

/** "What should I eat?": suggestions only from dishes that are on the menu and available now. */
export default function FoodRecommender({ categories = [] }) {
  const { addItem } = useCart();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ preference: 'Any', budget: '', category: '', partySize: '1', notes: '' });
  const [avoid, setAvoid] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (form.budget && Number(form.budget) <= 0) {
      setError('Enter a budget above zero.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      setResult(await recommendFood({
        preference: form.preference,
        budget: form.budget ? Number(form.budget) : undefined,
        category: form.category || undefined,
        partySize: Number(form.partySize) || 1,
        avoidAllergens: avoid,
        notes: form.notes.trim() || undefined,
      }));
    } catch (err) {
      setResult(null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function addAll() {
    result.items.forEach(({ dish }) => addItem(dish));
    toast.success('Suggested dishes added to your cart.');
  }

  return (
    <section className="mb-8 rounded-lg border border-line bg-white" aria-labelledby="food-help-heading">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="food-help"
        className="flex w-full items-center justify-between gap-3 p-5 text-left">
        <span className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-marigold-deep" aria-hidden="true" />
          <span>
            <span id="food-help-heading" className="block font-semibold">Not sure what to order?</span>
            <span className="block text-sm text-muted">Get suggestions that fit your diet, budget, and allergies.</span>
          </span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div id="food-help" className="border-t border-line p-5">
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="fr-pref" className="label">Food preference</label>
              <select id="fr-pref" value={form.preference} onChange={set('preference')} className="field">
                <option value="Any">Any</option><option value="Veg">Vegetarian</option><option value="Non-Veg">Non-vegetarian</option>
              </select>
            </div>
            <div>
              <label htmlFor="fr-cat" className="label">Category</label>
              <select id="fr-cat" value={form.category} onChange={set('category')} className="field">
                <option value="">Any category</option>
                {categories.filter((c) => c.slug !== 'party-kitchen').map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fr-budget" className="label">Total budget (optional)</label>
              <input id="fr-budget" type="number" min="1" step="50" value={form.budget} onChange={set('budget')} className="field" placeholder="₹" />
            </div>
            <div>
              <label htmlFor="fr-size" className="label">People eating</label>
              <input id="fr-size" type="number" min="1" max="20" value={form.partySize} onChange={set('partySize')} className="field" />
            </div>
            <fieldset className="sm:col-span-2 lg:col-span-4">
              <legend className="label">Avoid these allergens</legend>
              <div className="flex flex-wrap gap-2">
                {ALLERGENS.map((a) => {
                  const on = avoid.includes(a);
                  return (
                    <label key={a} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ${on ? 'bg-chili text-white' : 'bg-white ring-1 ring-line'}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => setAvoid((list) => (on ? list.filter((x) => x !== a) : [...list, a]))} />
                      {a}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="fr-notes" className="label">Anything else? (optional)</label>
              <input id="fr-notes" maxLength={300} value={form.notes} onChange={set('notes')} className="field" placeholder="Not too spicy, something light…" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>{loading ? 'Thinking…' : 'Suggest dishes'}</button>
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
                {result.items.length > 0 && (
                  <>
                    <ul className="divide-y divide-line rounded-lg border border-line">
                      {result.items.map(({ dish, reason }) => (
                        <li key={dish._id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="flex items-center gap-2 font-semibold"><VegMark isVeg={dish.isVeg} /> {dish.name} <span className="font-normal text-muted">{formatCurrency(dish.price)}</span></p>
                            <p className="mt-1 text-sm text-muted">{reason}</p>
                            <p className="mt-1 text-xs">{dish.allergens?.length ? `Contains: ${dish.allergens.join(', ')}` : 'No allergens listed'}</p>
                          </div>
                          <button type="button" className="btn btn-outline shrink-0 px-4 py-1.5" onClick={() => { addItem(dish); toast.success(`${dish.name} added to your cart.`); }}>Add</button>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm">About {formatCurrency(result.estimatedTotal)} before taxes, one of each.</p>
                      <button type="button" className="btn btn-dark" onClick={addAll}>Add all to cart</button>
                    </div>
                  </>
                )}
                {result.note && <p className="text-xs text-muted">{result.note}</p>}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
