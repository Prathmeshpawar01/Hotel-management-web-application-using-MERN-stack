import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import useFetch from '../hooks/useFetch';
import { getRooms } from '../api/roomApi';
import { getFoodItems } from '../api/foodApi';
import { getServices } from '../api/serviceApi';
import { getReviews } from '../api/reviewApi';
import AsyncContent from '../components/common/AsyncContent';
import ImageWithFallback from '../components/common/ImageWithFallback';
import SectionHeading from '../components/common/SectionHeading';
import StarRating from '../components/common/StarRating';
import RoomCard from '../components/rooms/RoomCard';
import RoomSearchBar from '../components/rooms/RoomSearchBar';
import FoodCard from '../components/menu/FoodCard';
import ServiceCard from '../components/services/ServiceCard';
import ReviewCard from '../components/reviews/ReviewCard';

export default function Home() {
  const { hotel } = useHotel();
  const rooms = useFetch(() => getRooms({ featured: true, limit: 3 }), []);
  const food = useFetch(() => getFoodItems({ popular: 'true', available: 'true', limit: 4 }), []);
  const services = useFetch(getServices, []);
  const reviews = useFetch(() => getReviews({ limit: 3 }), []);

  return (
    <>
      {/* Hero: the hotel itself, with the room search as the first thing to do */}
      <section className="relative bg-ink text-white">
        <ImageWithFallback
          src={hotel?.heroImage}
          alt=""
          loading="eager"
          className="absolute inset-0 h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-ink/10" aria-hidden="true" />
        <div className="container-page relative pb-36 pt-20 sm:pb-40 sm:pt-28 lg:pb-44 lg:pt-36">
          <div className="max-w-2xl motion-safe:animate-rise">
            <p className="font-display text-xl text-marigold">{hotel?.name || 'Aurora Grand Hotel'}</p>
            <h1 className="mt-4 text-4xl leading-[1.1] sm:text-6xl">
              {hotel?.tagline || 'Rooms, food, and service, all in one place.'}
            </h1>
            {hotel?.description && <p className="mt-6 max-w-xl text-white/85 sm:text-lg">{hotel.description}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/rooms" className="btn btn-primary">
                Explore rooms
              </Link>
              <Link to="/menu" className="btn btn-light-outline">
                Order food
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-24">
        <h2 className="sr-only">Find a room</h2>
        <RoomSearchBar />
      </div>

      <section className="section">
        <div className="container-page">
          <SectionHeading
            title="Rooms our guests book most"
            intro="Every room has free Wi-Fi, air conditioning, and daily housekeeping."
            action={{ to: '/rooms', label: 'See all rooms' }}
          />
          <AsyncContent
            loading={rooms.loading}
            error={rooms.error}
            onRetry={rooms.reload}
            isEmpty={rooms.data?.items.length === 0}
            empty={{ title: 'No featured rooms yet', message: 'Browse every room we offer instead.', action: { to: '/rooms', label: 'See all rooms' } }}
          >
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rooms.data?.items.map((room) => (
                <RoomCard key={room._id} room={room} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-page">
          <SectionHeading
            title={`Popular from ${hotel?.restaurant?.name || "our restaurant"}`}
            intro="Cooked to order and delivered to your room or table."
            action={{ to: '/menu', label: 'View full menu' }}
          />
          <AsyncContent
            loading={food.loading}
            error={food.error}
            onRetry={food.reload}
            isEmpty={food.data?.items.length === 0}
            empty={{ title: 'The menu is being updated', message: 'Check the full menu for today’s dishes.', action: { to: '/menu', label: 'View full menu' } }}
          >
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {food.data?.items.map((item) => (
                <FoodCard key={item._id} item={item} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading
            title="Facilities"
            intro="Included with your stay or available on request."
            action={{ to: '/services', label: 'All services' }}
          />
          <AsyncContent
            loading={services.loading}
            error={services.error}
            onRetry={services.reload}
            isEmpty={services.data?.length === 0}
            empty={{ title: 'No services listed yet' }}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.data?.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>

      {hotel?.offers?.length > 0 && (
        <section className="bg-marigold text-ink">
          <div className="container-page py-14">
            <h2 className="text-3xl sm:text-4xl">Current offers</h2>
            <p className="mt-2 max-w-2xl text-ink/80">Mention the offer at the front desk. Offers are applied at the hotel, not online.</p>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {hotel.offers.map((offer) => (
                <li key={offer.title} className="border-l-2 border-ink/40 pl-5">
                  <h3 className="text-xl">{offer.title}</h3>
                  <p className="mt-2 text-sm text-ink/80">{offer.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container-page">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-3xl sm:text-4xl">What guests say</h2>
            {reviews.data && reviews.data.total > 0 && (
              <div className="flex items-center gap-3 text-sm text-muted">
                <StarRating value={reviews.data.averageRating} />
                <span>
                  {reviews.data.averageRating.toFixed(1)} average from {reviews.data.total} reviews
                </span>
              </div>
            )}
          </div>
          <AsyncContent
            loading={reviews.loading}
            error={reviews.error}
            onRetry={reviews.reload}
            isEmpty={reviews.data?.items.length === 0}
            empty={{ title: 'No reviews yet', message: 'Reviews from guests appear here after their stay.' }}
          >
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.data?.items.map((review) => (
                <ReviewCard key={review._id} review={review} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>

      {hotel && (
        <section className="section bg-white">
          <div className="container-page grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl">Get in touch</h2>
              <p className="mt-3 max-w-md text-muted">
                The front desk is open around the clock. Call for same-day bookings or special requests.
              </p>
              <ul className="mt-8 space-y-4">
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                  <span>
                    {hotel.address.line1}, {hotel.address.city}, {hotel.address.state} {hotel.address.pincode}
                  </span>
                </li>
                <li className="flex gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                  <a href={`tel:${hotel.phone.replace(/\s/g, '')}`} className="hover:underline">{hotel.phone}</a>
                </li>
                <li className="flex gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                  <a href={`mailto:${hotel.email}`} className="hover:underline">{hotel.email}</a>
                </li>
                <li className="flex gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                  <span>Check-in from {hotel.checkInTime}. Check-out by {hotel.checkOutTime}.</span>
                </li>
              </ul>
            </div>
            <ImageWithFallback
              src={hotel.photos?.[0]?.url}
              alt={hotel.photos?.[0]?.caption || 'The hotel'}
              className="aspect-[4/3] w-full rounded-lg"
            />
          </div>
        </section>
      )}
    </>
  );
}
