import { Link, useNavigate } from 'react-router-dom';
import { BedDouble, ChefHat, MessageCircle, MessageSquareText, ReceiptText } from 'lucide-react';
import { openHotelAssistant } from '../../api/aiApi';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import useFetch from '../../hooks/useFetch';
import { getMyBookings } from '../../api/bookingApi';
import { getMyCateringRequests, getMyOrders } from '../../api/orderApi';
import StatusBadge from '../../components/common/StatusBadge';
import ProfileForm from '../../components/account/ProfileForm';
import ChangePasswordForm from '../../components/account/ChangePasswordForm';
import { formatDate, formatStayDate } from '../../utils/format';

const SECTIONS = [
  { to: '/account/bookings', icon: BedDouble, title: 'My bookings', text: 'Upcoming and past stays, status, and cancellation.' },
  { to: '/account/orders', icon: ReceiptText, title: 'My food orders', text: 'Track orders from the kitchen and see past orders.' },
  { to: '/account/catering', icon: ChefHat, title: 'Catering requests', text: 'Follow your Party Kitchen requests and quotes.' },
  { to: '/account/reviews', icon: MessageSquareText, title: 'My reviews', text: 'Share your experience and see your reviews.' },
];

/** At-a-glance summary for customers: next stay, orders in progress, open catering requests. */
function CustomerSummary() {
  const nextStay = useFetch(() => getMyBookings({ view: 'upcoming', limit: 1 }), []);
  const activeOrders = useFetch(() => getMyOrders({ view: 'active', limit: 3 }), []);
  const catering = useFetch(() => getMyCateringRequests({ limit: 20 }), []);

  const stay = nextStay.data?.items[0];
  const orders = activeOrders.data?.items || [];
  const openCatering = (catering.data?.items || []).filter((r) => ['Submitted', 'Under Review', 'Quoted'].includes(r.status)).length;
  const card = 'rounded-lg border border-line bg-white p-5';

  return (
    <div className="mt-8 grid gap-4 md:grid-cols-3">
      <div className={card}>
        <p className="text-sm text-muted">Next stay</p>
        {nextStay.loading ? (
          <p className="mt-2 text-sm text-muted">Loading…</p>
        ) : stay ? (
          <Link to={`/account/bookings/${stay._id}`} className="mt-2 block hover:text-marigold-deep">
            <span className="block font-display text-2xl">{formatStayDate(stay.checkIn, { weekday: true })}</span>
            <span className="mt-1 flex items-center gap-2 text-sm">{stay.roomSnapshot.name} <StatusBadge status={stay.status} /></span>
          </Link>
        ) : (
          <p className="mt-2 text-sm">No upcoming stays. <Link to="/rooms" className="font-semibold text-marigold-deep hover:underline">Find a room</Link></p>
        )}
      </div>
      <div className={card}>
        <p className="text-sm text-muted">Food orders in progress</p>
        <p className="mt-2 font-display text-2xl">{activeOrders.loading ? '…' : orders.length}</p>
        {orders[0] && (
          <Link to={`/account/orders/${orders[0]._id}`} className="mt-1 inline-flex items-center gap-2 text-sm hover:text-marigold-deep">
            {orders[0].orderCode} <StatusBadge status={orders[0].status} />
          </Link>
        )}
      </div>
      <div className={card}>
        <p className="text-sm text-muted">Open catering requests</p>
        <p className="mt-2 font-display text-2xl">{catering.loading ? '…' : openCatering}</p>
        <Link to="/catering" className="mt-1 inline-block text-sm font-semibold text-marigold-deep hover:underline">Plan an event</Link>
      </div>
    </div>
  );
}

export default function Account() {
  const { user, logout } = useAuth();
  const { clearCart } = useCart();
  const navigate = useNavigate();
  const isCustomer = user.role === 'customer';

  async function handleLogout() {
    await logout();
    clearCart();
    toast.success('Logged out.');
    navigate('/');
  }

  return (
    <div className="container-page py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl sm:text-5xl">Hello, {user.name.split(' ')[0]}</h1>
          <p className="mt-2 text-muted">Member since {formatDate(user.createdAt)}</p>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          {!isCustomer && <Link to="/admin" className="btn btn-primary">Admin dashboard</Link>}
          <button type="button" onClick={handleLogout} className="btn btn-outline">Log out</button>
        </div>
      </div>

      {isCustomer && (
        <>
          <CustomerSummary />
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {SECTIONS.map(({ to, icon: Icon, title, text }) => (
              <li key={to}>
                <Link to={to} className="flex h-full gap-4 rounded-lg border border-line bg-white p-5 transition-colors hover:border-marigold">
                  <Icon className="h-6 w-6 shrink-0 text-marigold-deep" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="mt-1 block text-sm text-muted">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-3 rounded-lg bg-ink p-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-3">
              <MessageCircle className="h-6 w-6 shrink-0 text-marigold" aria-hidden="true" />
              <span>
                <span className="block font-semibold">Have a question?</span>
                <span className="block text-sm text-white/80">The hotel assistant can check room availability and answer questions about food and policies.</span>
              </span>
            </p>
            <button type="button" className="btn btn-primary shrink-0" onClick={openHotelAssistant}>Ask the assistant</button>
          </div>
        </>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="details-heading">
          <h2 id="details-heading" className="text-2xl">Your details</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div><dt className="text-muted">Name</dt><dd className="font-medium">{user.name}</dd></div>
            <div><dt className="text-muted">Email</dt><dd className="break-all font-medium">{user.email}</dd></div>
            <div><dt className="text-muted">Phone</dt><dd className="font-medium">{user.phone}</dd></div>
            <div><dt className="text-muted">Account type</dt><dd className="font-medium">{isCustomer ? 'Customer' : 'Administrator'}</dd></div>
          </dl>
        </section>
        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="profile-heading">
          <h2 id="profile-heading" className="text-2xl">Update profile</h2>
          <div className="mt-5"><ProfileForm /></div>
        </section>
        <section className="rounded-lg border border-line bg-white p-6" aria-labelledby="password-heading">
          <h2 id="password-heading" className="text-2xl">Change password</h2>
          <div className="mt-5"><ChangePasswordForm /></div>
        </section>
      </div>
    </div>
  );
}
