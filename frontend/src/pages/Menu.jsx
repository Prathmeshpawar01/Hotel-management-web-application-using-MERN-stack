import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChefHat, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { getFoodCategories, getFoodItems } from '../api/foodApi';
import AsyncContent from '../components/common/AsyncContent';
import PageHeader from '../components/common/PageHeader';
import FoodCard from '../components/menu/FoodCard';
import FoodRecommender from '../components/ai/FoodRecommender';

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const vegOnly = searchParams.get('veg') === 'true';
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const { addItem } = useCart();

  function handleAdd(item) {
    addItem(item);
    toast.success(`${item.name} added to your cart.`);
  }
  const debouncedSearch = useDebounce(search);

  const categories = useFetch(getFoodCategories, []);
  const items = useFetch(
    () =>
      getFoodItems({
        category: category || undefined,
        veg: vegOnly ? 'true' : undefined,
        search: debouncedSearch.trim() || undefined,
      }),
    [category, vegOnly, debouncedSearch]
  );

  // Store filters in the URL so a filtered menu can be shared or bookmarked.
  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearch('');
    setSearchParams({}, { replace: true });
  }

  const tabClass = (active) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      active ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'
    }`;

  return (
    <>
      <PageHeader
        title="Menu and food order"
        intro="Everything on this menu is cooked in our kitchen. Delivered to your room or served at Saffron Table."
        image="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1600&q=70"
      />

      <section className="section pt-10">
        <div className="container-page">
          <FoodRecommender categories={categories.data || []} />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="-mx-4 overflow-x-auto px-4 pb-1">
              <div className="flex gap-2" role="group" aria-label="Food categories">
                <button type="button" className={tabClass(!category)} aria-pressed={!category} onClick={() => updateParam('category', '')}>
                  All
                </button>
                {categories.data?.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    className={tabClass(category === c.slug)}
                    aria-pressed={category === c.slug}
                    onClick={() => updateParam('category', c.slug)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative sm:w-72">
                <label htmlFor="menu-search" className="sr-only">Search the menu</label>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="menu-search"
                  type="search"
                  value={search}
                  maxLength={60}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dishes, e.g. biryani"
                  className="field pl-9"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={vegOnly}
                  onChange={(e) => updateParam('veg', e.target.checked ? 'true' : '')}
                  className="h-4 w-4 accent-leaf"
                />
                Veg only
              </label>
            </div>
          </div>

          {category === 'party-kitchen' && (
            <div className="mt-6 flex flex-col gap-4 rounded-lg bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <ChefHat className="h-6 w-6 shrink-0 text-marigold" aria-hidden="true" />
                <p>
                  <span className="block font-semibold">Party Kitchen dishes are made to order for events.</span>
                  <span className="mt-1 block text-sm text-white/80">Tell us your date, guest count, and budget, and our team will send a quote.</span>
                </p>
              </div>
              <Link to="/catering" className="btn btn-primary shrink-0">Request catering</Link>
            </div>
          )}

          <div className="mt-8" aria-live="polite">
            <AsyncContent
              loading={items.loading}
              loadingLabel="Loading the menu…"
              error={items.error}
              onRetry={items.reload}
              isEmpty={items.data?.items.length === 0}
              empty={{
                title: 'No dishes match',
                message: 'Try a different search word or category.',
                action: { label: 'Clear filters', onClick: clearFilters },
              }}
            >
              <p className="mb-4 text-sm text-muted">
                {items.data?.total} {items.data?.total === 1 ? 'dish' : 'dishes'}
              </p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.data?.items.map((item) => (
                  <FoodCard
                    key={item._id}
                    item={item}
                    onAdd={item.category?.slug === 'party-kitchen' ? undefined : handleAdd}
                  />
                ))}
              </div>
            </AsyncContent>
          </div>
        </div>
      </section>
    </>
  );
}
