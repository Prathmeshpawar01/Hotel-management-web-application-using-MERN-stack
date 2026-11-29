import LoadingState from './LoadingState';
import ErrorState from './ErrorState';
import EmptyState from './EmptyState';

/**
 * Shows the right state for data loaded from the API:
 * loading -> spinner, error -> message + retry, empty -> helpful empty state, otherwise children.
 */
export default function AsyncContent({ loading, error, onRetry, isEmpty, empty, loadingLabel, children }) {
  if (loading) return <LoadingState label={loadingLabel} />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (isEmpty) return <EmptyState {...empty} />;
  return children;
}
