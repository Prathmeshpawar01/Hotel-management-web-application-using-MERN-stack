import { useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { getRooms } from '../api/roomApi';
import { searchAvailability } from '../api/bookingApi';
import AsyncContent from '../components/common/AsyncContent';
import PageHeader from '../components/common/PageHeader';
import RoomCard from '../components/rooms/RoomCard';
import RoomSearchBar from '../components/rooms/RoomSearchBar';
import RoomRecommender from '../components/ai/RoomRecommender';
import { formatStayDate } from '../utils/format';

export default function Rooms() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(searchParams.entries());
  const { checkIn, checkOut, guests, type, maxPrice } = filters;
  const hasDates = Boolean(checkIn && checkOut);

  // With dates: ask the server which rooms are free for those nights.
  // Without dates: just list rooms that match guests, type, and budget.
  const rooms = useFetch(() => {
    const common = { guests: guests || undefined, type: type || undefined, maxPrice: maxPrice || undefined };
    return hasDates ? searchAvailability({ ...common, checkIn, checkOut }) : getRooms(common);
  }, [checkIn, checkOut, guests, type, maxPrice]);

  const items = rooms.data?.items || [];
  const linkSearch = hasDates ? `?${new URLSearchParams({ checkIn, checkOut, guests: guests || '1' })}` : '';

  return (
    <>
      <PageHeader
        title="Rooms and booking"
        intro="Choose your dates and party size to see which rooms are free. Prices are per room, per night."
        image="https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1600&q=70"
      />

      <div className="container-page relative z-10 -mt-8">
        <h2 className="sr-only">Search rooms</h2>
        {/* key resets the form when the URL changes, e.g. after pressing the browser Back button */}
        <RoomSearchBar key={searchParams.toString()} initial={filters} onSearch={(params) => setSearchParams(params)} />
      </div>

      <section className="section pt-10">
        <div className="container-page">
          <RoomRecommender key={`${checkIn}-${checkOut}-${guests}`} initial={{ checkIn, checkOut, guests }} />
          <AsyncContent
            loading={rooms.loading}
            loadingLabel={hasDates ? 'Checking availability…' : 'Finding rooms…'}
            error={rooms.error}
            onRetry={rooms.reload}
            isEmpty={items.length === 0}
            empty={{
              title: 'No rooms match these filters',
              message: 'Try fewer guests, a different room type, or a higher budget.',
              action: { label: 'Show all rooms', onClick: () => setSearchParams({}) },
            }}
          >
            <p className="mb-4 text-sm text-muted" aria-live="polite">
              {hasDates
                ? `${rooms.data?.availableCount} of ${items.length} matching ${items.length === 1 ? 'room is' : 'rooms are'} available from ${formatStayDate(checkIn)} to ${formatStayDate(checkOut)} (${rooms.data?.nights} ${rooms.data?.nights === 1 ? 'night' : 'nights'}).`
                : `${rooms.data?.total} ${rooms.data?.total === 1 ? 'room' : 'rooms'} found. Add dates to check availability.`}
            </p>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((room) => (
                <RoomCard key={room._id} room={room} linkSearch={linkSearch} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>
    </>
  );
}
