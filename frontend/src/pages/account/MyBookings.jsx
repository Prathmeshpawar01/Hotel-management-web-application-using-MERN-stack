import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getMyBookings } from '../../api/bookingApi';
import AsyncContent from '../../components/common/AsyncContent';
import BookingCard from '../../components/booking/BookingCard';

const VIEWS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
];

const EMPTY_MESSAGES = {
  upcoming: 'You have no upcoming stays.',
  past: 'Your past stays will appear here.',
  cancelled: 'You have no cancelled bookings.',
  all: 'You have not booked a room yet.',
};

export default function MyBookings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = VIEWS.some((v) => v.value === searchParams.get('view')) ? searchParams.get('view') : 'upcoming';
  const bookings = useFetch(() => getMyBookings({ view }), [view]);

  const tabClass = (active) =>
    `rounded-full px-4 py-2 text-sm font-medium ${active ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'}`;

  return (
    <div className="container-page py-12">
      <Link to="/account" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My account
      </Link>
      <h1 className="mt-4 text-4xl sm:text-5xl">My bookings</h1>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter bookings">
        {VIEWS.map((v) => (
          <button key={v.value} type="button" aria-pressed={view === v.value} className={tabClass(view === v.value)}
            onClick={() => setSearchParams({ view: v.value }, { replace: true })}>
            {v.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        <AsyncContent
          loading={bookings.loading}
          loadingLabel="Loading your bookings…"
          error={bookings.error}
          onRetry={bookings.reload}
          isEmpty={bookings.data?.items.length === 0}
          empty={{ title: 'Nothing here yet', message: EMPTY_MESSAGES[view], action: { to: '/rooms', label: 'Find a room' } }}
        >
          <ul className="space-y-4">
            {bookings.data?.items.map((booking) => (
              <li key={booking._id}>
                <BookingCard booking={booking} />
              </li>
            ))}
          </ul>
        </AsyncContent>
      </div>
    </div>
  );
}
