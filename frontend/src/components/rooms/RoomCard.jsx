import { Link } from 'react-router-dom';
import { BedDouble, Users } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';
import { formatCurrency } from '../../utils/format';

/**
 * `room.available` and `room.pricing` are present only when the list came from a
 * date search (GET /api/availability). Then the card shows availability and the stay total.
 */
export default function RoomCard({ room, linkSearch = '' }) {
  const href = `/rooms/${room._id}${linkSearch}`;
  const hasAvailability = typeof room.available === 'boolean';

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
      <div className="relative">
        <Link to={href} className="block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden="true">
          <ImageWithFallback src={room.images?.[0]} alt="" className="h-full w-full" />
        </Link>
        {hasAvailability && (
          <p
            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
              room.available ? 'bg-leaf text-white' : 'bg-ink text-white'
            }`}
          >
            {room.available ? 'Available' : 'Not available'}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm text-muted">{room.type} room</p>
        <h3 className="mt-1 text-2xl">
          <Link to={href} className="hover:text-marigold-deep">
            {room.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{room.description}</p>
        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <div className="flex items-center gap-1.5">
            <dt>
              <Users className="h-4 w-4 text-marigold-deep" aria-label="Guests" />
            </dt>
            <dd>Up to {room.maxOccupancy}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt>
              <BedDouble className="h-4 w-4 text-marigold-deep" aria-label="Bed" />
            </dt>
            <dd>{room.bedType}</dd>
          </div>
        </dl>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p>
              <span className="font-display text-2xl">{formatCurrency(room.pricePerNight)}</span>
              <span className="text-sm text-muted"> per night</span>
            </p>
            {room.pricing && (
              <p className="text-xs text-muted">
                {formatCurrency(room.pricing.total)} for {room.pricing.nights} {room.pricing.nights === 1 ? 'night' : 'nights'}, incl. taxes
              </p>
            )}
          </div>
          <Link to={href} className="btn btn-dark">
            View room
          </Link>
        </div>
      </div>
    </article>
  );
}
