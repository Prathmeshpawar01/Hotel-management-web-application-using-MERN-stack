import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BedDouble, Check, Users } from 'lucide-react';
import BookingPanel from '../components/booking/BookingPanel';
import useFetch from '../hooks/useFetch';
import { getRoom } from '../api/roomApi';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import RoomGallery from '../components/rooms/RoomGallery';

export default function RoomDetail() {
  const { id } = useParams();
  const { data: room, loading, error, reload } = useFetch(() => getRoom(id), [id]);

  if (loading) return <LoadingState label="Loading room…" className="min-h-[50vh]" />;

  if (error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={error} onRetry={reload} />
        <p className="mt-6 text-center">
          <Link to="/rooms" className="font-semibold text-marigold-deep hover:underline">Back to all rooms</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <Link to="/rooms" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All rooms
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RoomGallery images={room.images} name={room.name} />

          <p className="mt-8 text-sm text-muted">{room.type} room, number {room.roomNumber}</p>
          <h1 className="mt-1 text-4xl sm:text-5xl">{room.name}</h1>
          <p className="mt-4 max-w-prose leading-relaxed text-muted">{room.description}</p>

          <h2 className="mt-10 text-2xl">Amenities</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {room.facilities.map((facility) => (
              <li key={facility} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-leaf" aria-hidden="true" />
                {facility}
              </li>
            ))}
          </ul>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingPanel room={room} />
          <dl className="mt-4 space-y-2 px-1 text-sm text-muted">
            <div className="flex items-center gap-2">
              <dt><Users className="h-4 w-4 text-marigold-deep" aria-label="Capacity" /></dt>
              <dd>Up to {room.maxOccupancy} guests</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt><BedDouble className="h-4 w-4 text-marigold-deep" aria-label="Bed type" /></dt>
              <dd>{room.bedType}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
