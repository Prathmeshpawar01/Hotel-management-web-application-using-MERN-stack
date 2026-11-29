import StarRating from '../common/StarRating';
import { formatDate } from '../../utils/format';

export default function ReviewCard({ review }) {
  return (
    <figure className="flex h-full flex-col rounded-lg bg-white p-6">
      <StarRating value={review.rating} />
      <blockquote className="mt-4 flex-1 font-display text-lg leading-relaxed text-ink">
        “{review.comment}”
      </blockquote>
      <figcaption className="mt-5 text-sm text-muted">
        <span className="font-semibold text-ink">{review.authorName}</span>, {formatDate(review.createdAt)}
      </figcaption>
    </figure>
  );
}
