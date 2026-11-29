import { Sparkles } from 'lucide-react';

/** Tells the guest honestly whether suggestions came from AI or from simple matching rules. */
export default function SourceBadge({ source }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-1 text-xs text-muted">
      <Sparkles className="h-3.5 w-3.5 text-marigold-deep" aria-hidden="true" />
      {source === 'ai' ? 'Suggested by AI from our live data' : 'Suggested by matching your filters'}
    </span>
  );
}
