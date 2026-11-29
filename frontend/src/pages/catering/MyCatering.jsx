import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getMyCateringRequests } from '../../api/orderApi';
import AsyncContent from '../../components/common/AsyncContent';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency, formatStayDate } from '../../utils/format';

export default function MyCatering() {
  const requests = useFetch(() => getMyCateringRequests(), []);

  return (
    <div className="container-page py-12">
      <Link to="/account" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My account
      </Link>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-4xl sm:text-5xl">My catering requests</h1>
        <Link to="/catering" className="btn btn-dark self-start">New request</Link>
      </div>

      <div className="mt-8">
        <AsyncContent
          loading={requests.loading}
          error={requests.error}
          onRetry={requests.reload}
          isEmpty={requests.data?.items.length === 0}
          empty={{ title: 'No catering requests yet', message: 'Planning a party or event? Our Party Kitchen can cook for it.', action: { to: '/catering', label: 'Request catering' } }}
        >
          <ul className="space-y-4">
            {requests.data?.items.map((r) => (
              <li key={r._id}>
                <Link to={`/account/catering/${r._id}`} className="flex flex-col gap-3 rounded-lg border border-line bg-white p-5 hover:border-marigold sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-xl">{r.eventType} for {r.guestCount} guests</h2>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">{formatStayDate(r.eventDate, { weekday: true })}, {r.foodPreference}</p>
                    <p className="mt-1 text-xs text-muted">{r.requestCode}</p>
                  </div>
                  {r.quotedAmount != null && <p className="font-display text-2xl">{formatCurrency(r.quotedAmount)}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </AsyncContent>
      </div>
    </div>
  );
}
