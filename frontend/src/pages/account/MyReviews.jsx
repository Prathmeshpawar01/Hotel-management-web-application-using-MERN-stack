import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { createReview, getMyReviews } from '../../api/reviewApi';
import { getMyBookings } from '../../api/bookingApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AsyncContent from '../../components/common/AsyncContent';
import StarRating from '../../components/common/StarRating';
import FormAlert from '../../components/forms/FormAlert';
import { formatDate, formatStayDate } from '../../utils/format';

/** Star picker built from radio buttons, so it works with a keyboard and screen readers. */
function RatingInput({ value, onChange }) {
  return (
    <fieldset>
      <legend className="label">Your rating</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer rounded p-1 focus-within:outline focus-within:outline-2 focus-within:outline-marigold">
            <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
            <Star aria-hidden="true" className={`h-7 w-7 ${n <= value ? 'fill-marigold text-marigold' : 'text-line'}`} />
            <span className="sr-only">{n} {n === 1 ? 'star' : 'stars'}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function MyReviews() {
  const [searchParams] = useSearchParams();
  const reviews = useFetch(getMyReviews, []);
  const completed = useFetch(() => getMyBookings({ view: 'past', limit: 50 }), []);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [booking, setBooking] = useState(searchParams.get('booking') || '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);

  const reviewedBookings = new Set((reviews.data || []).map((r) => r.booking).filter(Boolean));
  const reviewable = (completed.data?.items || []).filter((b) => b.status === 'Completed' && !reviewedBookings.has(b._id));

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = {};
    if (!rating) found.rating = 'Choose a rating from 1 to 5 stars.';
    if (comment.trim().length < 10) found.comment = 'Please write at least 10 characters.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    try {
      const result = await createReview({ rating, comment: comment.trim(), booking: booking || undefined });
      toast.success(result.message);
      setRating(0);
      setComment('');
      setBooking('');
      reviews.reload();
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="container-page py-12">
      <Link to="/account" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My account
      </Link>
      <h1 className="mt-4 text-4xl sm:text-5xl">My reviews</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-lg border border-line bg-white p-6">
          <h2 className="text-2xl">Write a review</h2>
          <FormAlert message={formError} />
          <RatingInput value={rating} onChange={(n) => { setRating(n); setErrors((e) => ({ ...e, rating: '' })); }} />
          {errors.rating && <p className="-mt-3 text-xs text-chili">{errors.rating}</p>}

          {reviewable.length > 0 && (
            <div>
              <label htmlFor="rv-booking" className="label">Which stay is this about? (optional)</label>
              <select id="rv-booking" value={booking} onChange={(e) => setBooking(e.target.value)} className="field">
                <option value="">General review</option>
                {reviewable.map((b) => (
                  <option key={b._id} value={b._id}>{b.roomSnapshot.name}, {formatStayDate(b.checkIn)}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="rv-comment" className="label">Your review</label>
            <textarea id="rv-comment" rows={5} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)}
              className={`field ${errors.comment ? 'border-chili' : ''}`} placeholder="What did you enjoy? What could be better?" />
            <p className={`mt-1 text-xs ${errors.comment ? 'text-chili' : 'text-muted'}`}>{errors.comment || `${comment.length}/1000`}</p>
          </div>
          <p className="text-xs text-muted">Reviews appear on the website after the hotel approves them, with your first name and last initial.</p>
          <button type="submit" className="btn btn-dark" disabled={sending}>{sending ? 'Sending…' : 'Send review'}</button>
        </form>

        <section aria-labelledby="past-reviews">
          <h2 id="past-reviews" className="text-2xl">Your reviews</h2>
          <div className="mt-4">
            <AsyncContent loading={reviews.loading} error={reviews.error} onRetry={reviews.reload}
              isEmpty={reviews.data?.length === 0} empty={{ title: 'No reviews yet', message: 'Share your experience after a stay or a meal.' }}>
              <ul className="space-y-4">
                {reviews.data?.map((r) => (
                  <li key={r._id} className="rounded-lg border border-line bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <StarRating value={r.rating} />
                      <span className={`text-xs font-semibold ${r.isApproved ? 'text-leaf' : 'text-marigold-deep'}`}>
                        {r.isApproved ? 'Published' : 'Waiting for approval'}
                      </span>
                    </div>
                    <p className="mt-3 text-sm">{r.comment}</p>
                    <p className="mt-2 text-xs text-muted">{formatDate(r.createdAt)}</p>
                  </li>
                ))}
              </ul>
            </AsyncContent>
          </div>
        </section>
      </div>
    </div>
  );
}
