import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { cancelCateringRequest, getCateringRequest } from '../../api/orderApi';
import { getErrorMessage } from '../../api/axiosClient';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency, formatDateTime, formatStayDate } from '../../utils/format';

const OPEN = ['Submitted', 'Under Review', 'Quoted'];
const STATUS_HELP = {
  Submitted: 'We have your request. Our catering team will review it soon.',
  'Under Review': 'Our team is planning your menu.',
  Quoted: 'We have sent a quote. Call the hotel to confirm or discuss changes.',
  Confirmed: 'Your event is confirmed.',
  Rejected: 'We are unable to cater this event. See the note from our team below.',
  Cancelled: 'This request was cancelled.',
};

export default function CateringDetail() {
  const { id } = useParams();
  const location = useLocation();
  const loaded = useFetch(() => getCateringRequest(id), [id]);
  const [request, setRequest] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (loaded.data) setRequest(loaded.data);
  }, [loaded.data]);

  if (loaded.loading && !request) return <LoadingState className="min-h-[50vh]" />;
  if (loaded.error) {
    return (
      <div className="container-page py-20">
        <ErrorState message={loaded.error} onRetry={loaded.reload} />
      </div>
    );
  }
  if (!request) return null;

  async function handleCancel() {
    setCancelling(true);
    try {
      setRequest(await cancelCateringRequest(request._id));
      toast.success('Your catering request has been cancelled.');
      setDialogOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="container-page py-12">
      <Link to="/account/catering" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My catering requests
      </Link>

      {location.state?.justSent && (
        <div className="mt-6 flex gap-3 rounded-lg border border-leaf/30 bg-leaf/5 p-5" role="status">
          <CircleCheck className="h-6 w-6 shrink-0 text-leaf" aria-hidden="true" />
          <p className="text-sm">
            <span className="block font-semibold">Request sent</span>
            Your reference is {request.requestCode}. We will call you on {request.contactPhone}.
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <h1 className="text-4xl sm:text-5xl">{request.eventType} for {request.guestCount}</h1>
        <StatusBadge status={request.status} />
      </div>
      <p className="mt-2 text-muted">{STATUS_HELP[request.status]}</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <section className="rounded-lg border border-line bg-white p-6 lg:col-span-2">
          <h2 className="text-2xl">Request</h2>
          <dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Event date</dt><dd className="font-medium">{formatStayDate(request.eventDate, { weekday: true })}</dd></div>
            <div><dt className="text-muted">Food preference</dt><dd className="font-medium">{request.foodPreference}</dd></div>
            <div><dt className="text-muted">Estimated budget</dt><dd className="font-medium">{request.estimatedBudget != null ? formatCurrency(request.estimatedBudget) : 'Not given'}</dd></div>
            <div><dt className="text-muted">Sent on</dt><dd className="font-medium">{formatDateTime(request.createdAt)}</dd></div>
            <div className="sm:col-span-2">
              <dt className="text-muted">Dishes of interest</dt>
              <dd className="font-medium">{request.selectedItems.length ? request.selectedItems.map((i) => i.name).join(', ') : 'None selected'}</dd>
            </div>
            {request.specialRequests && (
              <div className="sm:col-span-2"><dt className="text-muted">Special requests</dt><dd className="font-medium">{request.specialRequests}</dd></div>
            )}
          </dl>
        </section>

        <section className="rounded-lg border border-line bg-white p-6">
          <h2 className="text-2xl">From our team</h2>
          {request.quotedAmount != null ? (
            <p className="mt-4"><span className="text-sm text-muted">Quote</span><br /><span className="font-display text-3xl">{formatCurrency(request.quotedAmount)}</span></p>
          ) : (
            <p className="mt-4 text-sm text-muted">No quote yet.</p>
          )}
          {request.adminNotes && <p className="mt-4 text-sm">{request.adminNotes}</p>}
          {OPEN.includes(request.status) && (
            <button type="button" className="btn btn-outline mt-6 w-full" onClick={() => setDialogOpen(true)}>Cancel request</button>
          )}
        </section>
      </div>

      <ConfirmDialog open={dialogOpen} title="Cancel this catering request?" confirmLabel="Cancel request" cancelLabel="Keep request"
        danger busy={cancelling} onClose={() => setDialogOpen(false)} onConfirm={handleCancel}>
        Our team will stop working on this event.
      </ConfirmDialog>
    </div>
  );
}
