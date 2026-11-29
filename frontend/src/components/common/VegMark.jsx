/**
 * The standard Indian food marking: a green square with a dot for vegetarian,
 * a brown square with a triangle for non-vegetarian.
 */
export default function VegMark({ isVeg, className = '' }) {
  const label = isVeg ? 'Vegetarian' : 'Non-vegetarian';
  const color = isVeg ? 'var(--color-leaf)' : 'var(--color-chili)';

  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 ${className}`} role="img" aria-label={label}>
      <title>{label}</title>
      <rect x="1" y="1" width="14" height="14" rx="1.5" fill="white" stroke={color} strokeWidth="1.6" />
      {isVeg ? <circle cx="8" cy="8" r="3.6" fill={color} /> : <path d="M8 4.2 12 11.4H4Z" fill={color} />}
    </svg>
  );
}
