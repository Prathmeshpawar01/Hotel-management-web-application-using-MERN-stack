import { Link } from 'react-router-dom';
import ImageWithFallback from '../common/ImageWithFallback';
import VegMark from '../common/VegMark';
import { formatCurrency } from '../../utils/format';

/**
 * One menu item. Pass `onAdd` to show an "Add to cart" button
 * (Party Kitchen dishes have no button: they are ordered through a catering request).
 */
export default function FoodCard({ item, onAdd }) {
  return (
    <article className={`flex flex-col overflow-hidden rounded-lg border border-line bg-white ${item.isAvailable ? '' : 'opacity-75'}`}>
      <div className="relative aspect-[3/2]">
        <ImageWithFallback src={item.image} alt={item.name} className="h-full w-full" />
        {!item.isAvailable && (
          <p className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">
            Not available today
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-2">
          <VegMark isVeg={item.isVeg} className="mt-1" />
          <h3 className="font-sans text-base font-semibold leading-snug">
            <Link to={`/menu/${item._id}`} className="hover:text-marigold-deep">{item.name}</Link>
          </h3>
        </div>
        <p className="mt-2 line-clamp-3 text-sm text-muted">{item.description}</p>
        {item.allergens?.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            <span className="font-medium text-ink">Contains:</span> {item.allergens.join(', ')}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <p className="font-display text-xl">{formatCurrency(item.price)}</p>
          {onAdd && (
            <button
              type="button"
              className="btn btn-primary px-4 py-2"
              disabled={!item.isAvailable}
              onClick={() => onAdd(item)}
            >
              Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
