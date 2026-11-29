import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../hooks/useFetch';
import { getFoodItem } from '../api/foodApi';
import { useCart } from '../context/CartContext';
import ErrorState from '../components/common/ErrorState';
import ImageWithFallback from '../components/common/ImageWithFallback';
import LoadingState from '../components/common/LoadingState';
import VegMark from '../components/common/VegMark';
import QuantityStepper from '../components/orders/QuantityStepper';
import { formatCurrency } from '../utils/format';

export default function FoodItemDetail() {
  const { id } = useParams();
  const { data: item, loading, error, reload } = useFetch(() => getFoodItem(id), [id]);
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);

  if (loading) return <LoadingState label="Loading dish…" className="min-h-[50vh]" />;
  if (error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={error} onRetry={reload} />
        <p className="mt-6 text-center">
          <Link to="/menu" className="font-semibold text-marigold-deep hover:underline">Back to the menu</Link>
        </p>
      </div>
    );
  }

  const isParty = item.category?.slug === 'party-kitchen';

  function handleAdd() {
    addItem(item, quantity);
    toast.success(`${quantity} × ${item.name} added to your cart.`);
    setQuantity(1);
  }

  return (
    <div className="container-page py-10">
      <Link to={`/menu?category=${item.category?.slug || ''}`} className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {item.category?.name || 'Menu'}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-start">
        <ImageWithFallback src={item.image} alt={item.name} loading="eager" className="aspect-[4/3] w-full rounded-lg" />

        <div>
          <p className="flex items-center gap-2 text-sm text-muted">
            <VegMark isVeg={item.isVeg} /> {item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
          </p>
          <h1 className="mt-2 text-4xl sm:text-5xl">{item.name}</h1>
          <p className="mt-4 max-w-prose leading-relaxed text-muted">{item.description}</p>
          <p className="mt-6 font-display text-3xl">{formatCurrency(item.price)}</p>

          <dl className="mt-6 space-y-3 text-sm">
            <div>
              <dt className="font-semibold">Allergens</dt>
              <dd className="text-muted">{item.allergens?.length ? item.allergens.join(', ') : 'None listed. Ask our staff if you have a severe allergy.'}</dd>
            </div>
            {item.dietaryTags?.length > 0 && (
              <div>
                <dt className="font-semibold">Dietary notes</dt>
                <dd className="text-muted">{item.dietaryTags.join(', ')}</dd>
              </div>
            )}
          </dl>

          <div className="mt-8">
            {isParty ? (
              <>
                <p className="text-sm text-muted">This Party Kitchen dish is prepared for events.</p>
                <Link to="/catering" className="btn btn-dark mt-3">Request catering</Link>
              </>
            ) : item.isAvailable ? (
              <div className="flex flex-wrap items-center gap-4">
                <QuantityStepper value={quantity} onChange={setQuantity} label={item.name} />
                <button type="button" className="btn btn-primary" onClick={handleAdd}>
                  Add to cart, {formatCurrency(item.price * quantity)}
                </button>
              </div>
            ) : (
              <p className="rounded-md bg-mist p-4 text-sm">This dish is not available today.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
