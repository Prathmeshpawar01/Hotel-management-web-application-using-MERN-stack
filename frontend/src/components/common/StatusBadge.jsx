const GOOD = 'bg-leaf/15 text-leaf';
const WAITING = 'bg-marigold/20 text-marigold-deep';
const DONE = 'bg-ink/10 text-ink';
const STOPPED = 'bg-chili/10 text-chili';

/** Colour for every status used by bookings, food orders, and catering requests. */
const STYLES = {
  // Bookings
  Pending: WAITING,
  Confirmed: GOOD,
  Completed: DONE,
  Cancelled: STOPPED,
  // Food orders
  Placed: WAITING,
  Preparing: WAITING,
  Ready: GOOD,
  Delivered: DONE,
  // Catering
  Submitted: WAITING,
  'Under Review': WAITING,
  Quoted: GOOD,
  Rejected: STOPPED,
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${STYLES[status] || 'bg-mist text-ink'}`}>
      {status}
    </span>
  );
}
