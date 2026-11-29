import { Link } from 'react-router-dom';
import { getServiceIcon } from './serviceIcons';

export default function ServiceCard({ service }) {
  const Icon = getServiceIcon(service.icon);

  return (
    <Link
      to={`/services/${service.slug}`}
      className="flex gap-4 rounded-lg border border-line bg-white p-5 transition-colors hover:border-marigold"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-marigold/15 text-marigold-deep">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span>
        <span className="block font-semibold text-ink">{service.name}</span>
        <span className="mt-1 block text-sm text-muted">{service.shortDescription}</span>
      </span>
    </Link>
  );
}
