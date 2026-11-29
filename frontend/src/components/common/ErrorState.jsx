import { CircleAlert } from 'lucide-react';

export default function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-lg border border-chili/30 bg-chili/5 p-6 text-center">
      <CircleAlert className="mx-auto h-6 w-6 text-chili" aria-hidden="true" />
      <p className="mt-2 text-sm text-ink">{message || 'This section could not be loaded.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline mt-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
