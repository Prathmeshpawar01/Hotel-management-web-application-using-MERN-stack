import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { deleteReview, listReviewsAdmin, moderateReview } from '../../api/adminApi';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ReviewSummaryPanel from '../../components/ai/ReviewSummaryPanel';
import StarRating from '../../components/common/StarRating';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import { formatDateTime } from '../../utils/format';

const TABS = [
  { value: 'pending', label: 'Waiting for approval' },
  { value: 'approved', label: 'Published' },
  { value: 'all', label: 'All' },
];

export default function AdminReviews() {
  const [tab, setTab] = useState('pending');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { busyKey, run } = useAction();
  const reviews = useFetch(() => listReviewsAdmin({ status: tab, page }), [tab, page]);

  async function setApproved(review, isApproved) {
    const { ok } = await run(review._id, () => moderateReview(review._id, isApproved), isApproved ? 'Review published.' : 'Review hidden.');
    if (ok) reviews.reload();
  }

  return (
    <>
      <AdminPageHeader title="Reviews" description="New reviews stay hidden until you publish them. Guests see only the first name and last initial." />
      <ReviewSummaryPanel />
      <FilterBar tabs={TABS} value={tab} onTabChange={(v) => { setTab(v); setPage(1); }} />

      <AsyncContent loading={reviews.loading} error={reviews.error} onRetry={reviews.reload}
        isEmpty={reviews.data?.items.length === 0} empty={{ title: tab === 'pending' ? 'No reviews waiting' : 'No reviews here' }}>
        <ul className="space-y-4">
          {reviews.data?.items.map((r) => (
            <li key={r._id} className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <StarRating value={r.rating} />
                  <span className="text-sm font-medium">{r.user?.name || 'Deleted user'}</span>
                  <span className="text-xs text-muted">{formatDateTime(r.createdAt)}</span>
                </div>
                <span className={`text-xs font-semibold ${r.isApproved ? 'text-leaf' : 'text-marigold-deep'}`}>{r.isApproved ? 'Published' : 'Waiting'}</span>
              </div>
              <p className="mt-3 text-sm">{r.comment}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {r.isApproved ? (
                  <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" disabled={busyKey === r._id} onClick={() => setApproved(r, false)}>Hide</button>
                ) : (
                  <button type="button" className="btn btn-dark px-3 py-1.5 text-xs" disabled={busyKey === r._id} onClick={() => setApproved(r, true)}>Publish</button>
                )}
                <button type="button" className="btn btn-outline px-3 py-1.5 text-xs text-chili" onClick={() => setDeleteTarget(r)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
        <Pagination page={reviews.data?.page} pages={reviews.data?.pages} total={reviews.data?.total} onChange={setPage} />
      </AsyncContent>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete this review?" confirmLabel="Delete review" danger
        busy={busyKey === `delete-${deleteTarget?._id}`} onClose={() => setDeleteTarget(null)}
        onConfirm={async () => { const { ok } = await run(`delete-${deleteTarget._id}`, () => deleteReview(deleteTarget._id), 'Review deleted.'); if (ok) reviews.reload(); setDeleteTarget(null); }}>
        This cannot be undone. To keep it private instead, use Hide.
      </ConfirmDialog>
    </>
  );
}
