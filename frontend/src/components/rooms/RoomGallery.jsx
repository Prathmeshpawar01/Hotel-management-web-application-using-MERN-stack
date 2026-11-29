import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';

export default function RoomGallery({ images = [], name }) {
  const [index, setIndex] = useState(0);
  const count = images.length;

  if (count === 0) {
    return <ImageWithFallback src="" alt={`${name}: no photos yet`} className="aspect-[16/10] w-full rounded-lg" />;
  }

  const show = (next) => setIndex((next + count) % count);

  return (
    <div>
      <div className="relative overflow-hidden rounded-lg">
        <ImageWithFallback
          key={images[index]}
          src={images[index]}
          alt={`${name}, photo ${index + 1} of ${count}`}
          loading="eager"
          className="aspect-[16/10] w-full"
        />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => show(index - 1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink hover:bg-white"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => show(index + 1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink hover:bg-white"
              aria-label="Next photo"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <p className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-3 py-1 text-xs text-white">
              {index + 1} / {count}
            </p>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                className={`block w-full overflow-hidden rounded-md border-2 ${
                  i === index ? 'border-marigold' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <ImageWithFallback src={src} alt="" className="aspect-[4/3] w-full" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
