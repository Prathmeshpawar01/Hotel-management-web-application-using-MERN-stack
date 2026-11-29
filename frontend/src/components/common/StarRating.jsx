import { Star } from 'lucide-react';

export default function StarRating({ value, size = 'h-4 w-4' }) {
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-0.5" role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={`${size} ${n <= rounded ? 'fill-marigold text-marigold' : 'text-line'}`}
        />
      ))}
    </div>
  );
}
