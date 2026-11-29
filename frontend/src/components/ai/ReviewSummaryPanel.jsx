import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { generateReviewSummary, getLatestReviewSummary } from '../../api/aiApi';
import { getErrorMessage } from '../../api/axiosClient';
import LoadingState from '../common/LoadingState';
import { formatDateTime } from '../../utils/format';

const SECTIONS = [
  { key: 'positives', title: 'What guests like' },
  { key: 'complaints', title: 'Common complaints' },
  { key: 'mentionedFacilities', title: 'Facilities mentioned most' },
  { key: 'improvements', title: 'Suggested improvements' },
];

/** Admin: create and read an AI summary of customer reviews. */
export default function ReviewSummaryPanel({ onGenerated }) {
  const latest = useFetch(getLatestReviewSummary, []);
  const [scope, setScope] = useState('all');
  const [busy, setBusy] = useState(false);
  const summary = latest.data;

  async function generate() {
    setBusy(true);
    try {
      const result = await generateReviewSummary(scope);
      toast.success(result.message);
      latest.reload();
      onGenerated?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6 rounded-lg border border-line bg-white p-6" aria-labelledby="summary-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-marigold-deep" aria-hidden="true" />
          <h2 id="summary-heading" className="text-2xl">Review summary</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sum-scope" className="sr-only">Reviews to include</label>
          <select id="sum-scope" value={scope} onChange={(e) => setScope(e.target.value)} className="field w-auto">
            <option value="all">All reviews</option>
            <option value="approved">Published reviews only</option>
          </select>
          <button type="button" className="btn btn-dark" onClick={generate} disabled={busy}>{busy ? 'Summarizing…' : 'Create new summary'}</button>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">Only star ratings and review text are sent to the AI provider, never names or email addresses. Without an AI key, a simpler summary is made with built-in rules.</p>

      <div className="mt-5">
        {latest.loading ? (
          <LoadingState className="py-6" />
        ) : !summary ? (
          <p className="text-sm text-muted">No summary yet. Create one to see common praise and complaints.</p>
        ) : (
          <>
            <p className="text-sm text-muted">
              {summary.reviewCount} reviews, average {summary.averageRating} of 5. Created {formatDateTime(summary.createdAt)}
              {summary.generatedBy?.name ? ` by ${summary.generatedBy.name}` : ''}, {summary.source === 'ai' ? `using AI (${summary.aiModel})` : 'using built-in rules'}.
            </p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {SECTIONS.map(({ key, title }) => (
                <div key={key}>
                  <h3 className="font-sans text-sm font-semibold">{title}</h3>
                  {summary[key]?.length ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{summary[key].map((point, i) => <li key={i}>{point}</li>)}</ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted">Nothing noted.</p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
