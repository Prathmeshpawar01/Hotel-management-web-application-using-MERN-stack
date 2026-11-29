import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, UtensilsCrossed } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import useFetch from '../hooks/useFetch';
import { getServices } from '../api/serviceApi';
import AsyncContent from '../components/common/AsyncContent';
import ImageWithFallback from '../components/common/ImageWithFallback';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import PageHeader from '../components/common/PageHeader';
import ServiceCard from '../components/services/ServiceCard';

export default function About() {
  const { hotel, loading, error, reload } = useHotel();
  const services = useFetch(getServices, []);

  if (loading) return <LoadingState label="Loading hotel details…" className="min-h-[50vh]" />;
  if (error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const { address } = hotel;

  return (
    <>
      <PageHeader title={`About ${hotel.name}`} intro={hotel.tagline} image={hotel.photos?.[1]?.url} />

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <h2 className="text-3xl">Our hotel</h2>
            <p className="mt-4 leading-relaxed text-muted">{hotel.description}</p>

            <h3 className="mt-10 text-2xl">Address and contact</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <MapPin className="h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                <span>
                  {address.line1}, {address.city}, {address.state} {address.pincode}, {address.country}
                </span>
              </li>
              <li className="flex gap-3">
                <Phone className="h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                <a href={`tel:${hotel.phone.replace(/\s/g, '')}`} className="hover:underline">{hotel.phone}</a>
              </li>
              <li className="flex gap-3">
                <Mail className="h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
                <a href={`mailto:${hotel.email}`} className="hover:underline">{hotel.email}</a>
              </li>
            </ul>
          </div>

          <ul className="grid grid-cols-2 gap-4 lg:col-span-3">
            {hotel.photos?.map((photo, index) => (
              <li key={photo.url} className={index === 0 ? 'col-span-2' : ''}>
                <figure>
                  <ImageWithFallback
                    src={photo.url}
                    alt={photo.caption}
                    className={`w-full rounded-lg ${index === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}
                  />
                  <figcaption className="mt-2 text-xs text-muted">{photo.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-page grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl">Hotel policies</h2>
            <div className="mt-6 flex gap-3 rounded-lg bg-mist p-5">
              <Clock className="h-5 w-5 shrink-0 text-marigold-deep" aria-hidden="true" />
              <p>
                Check-in from <strong>{hotel.checkInTime}</strong>. Check-out by <strong>{hotel.checkOutTime}</strong>.
              </p>
            </div>
            <dl className="mt-6 divide-y divide-line">
              {hotel.policies?.map((policy) => (
                <div key={policy.title} className="py-4">
                  <dt className="font-semibold">{policy.title}</dt>
                  <dd className="mt-1 text-sm text-muted">{policy.text}</dd>
                </div>
              ))}
            </dl>
          </div>

          {hotel.restaurant && (
            <div>
              <h2 className="text-3xl">Restaurant</h2>
              <div className="mt-6 rounded-lg border border-line p-6">
                <div className="flex items-center gap-3">
                  <UtensilsCrossed className="h-6 w-6 text-marigold-deep" aria-hidden="true" />
                  <h3 className="text-2xl">{hotel.restaurant.name}</h3>
                </div>
                <p className="mt-4 leading-relaxed text-muted">{hotel.restaurant.description}</p>
                <dl className="mt-5 space-y-2 text-sm">
                  <div>
                    <dt className="inline font-semibold">Cuisine: </dt>
                    <dd className="inline text-muted">{hotel.restaurant.cuisine}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">Hours: </dt>
                    <dd className="inline text-muted">{hotel.restaurant.hours}</dd>
                  </div>
                </dl>
                <Link to="/menu" className="btn btn-dark mt-6">
                  View the menu
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <h2 className="mb-8 text-3xl">Available facilities</h2>
          <AsyncContent
            loading={services.loading}
            error={services.error}
            onRetry={services.reload}
            isEmpty={services.data?.length === 0}
            empty={{ title: 'No facilities listed yet' }}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.data?.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          </AsyncContent>
        </div>
      </section>
    </>
  );
}
