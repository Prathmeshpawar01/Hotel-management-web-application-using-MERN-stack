import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/** An <img> that shows a neutral placeholder if the photo fails to load. */
export default function ImageWithFallback({ src, alt, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-ink-soft to-ink text-white/60 ${className}`}
      >
        <ImageOff className="h-8 w-8" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img src={src} alt={alt} loading={loading} onError={() => setFailed(true)} className={`object-cover ${className}`} />
  );
}
