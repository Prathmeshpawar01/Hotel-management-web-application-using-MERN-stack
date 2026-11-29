import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { getService } from '../api/serviceApi';
import ErrorState from '../components/common/ErrorState';
import ImageWithFallback from '../components/common/ImageWithFallback';
import LoadingState from '../components/common/LoadingState';
import { getServiceIcon } from '../components/services/serviceIcons';

/** Some services lead to another part of the site. */
const RELATED_ACTIONS = {
  restaurant: { to: '/menu', label: 'View the menu' },
  'room-service': { to: '/menu', label: 'Order food to your room' },
  'party-catering': { to: '/catering', label: 'Request catering' },
  'banquet-hall': { to: '/services/party-catering', label: 'Add party catering' },
};

export default function ServiceDetail() {
  const { slug } = useParams();
  const { data: service, loading, error, reload } = useFetch(() => getService(slug), [slug]);

  if (loading) return <LoadingState label="Loading service…" className="min-h-[50vh]" />;

  if (error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={error} onRetry={reload} />
        <p className="mt-6 text-center">
          <Link to="/services" className="font-semibold text-marigold-deep hover:underline">See all services</Link>
        </p>
      </div>
    );
  }

  const Icon = getServiceIcon(service.icon);
  const related = RELATED_ACTIONS[service.slug];

  return (
    <div className="container-page py-10">
      <Link to="/services" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All services
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-start">
        <ImageWithFallback src={service.image} alt={service.name} loading="eager" className="aspect-[4/3] w-full rounded-lg" />
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-marigold/15 text-marigold-deep">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-4xl sm:text-5xl">{service.name}</h1>
          <p className="mt-3 text-lg text-ink">{service.shortDescription}</p>
          <p className="mt-4 max-w-prose leading-relaxed text-muted">{service.details}</p>
          {related && (
            <Link to={related.to} className="btn btn-dark mt-8">
              {related.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
