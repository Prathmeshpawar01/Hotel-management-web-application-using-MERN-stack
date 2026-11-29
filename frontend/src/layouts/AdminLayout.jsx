import { NavLink, Outlet } from 'react-router-dom';
import {
  BedDouble,
  ChefHat,
  Hotel,
  LayoutDashboard,
  MessageSquareText,
  ReceiptText,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
  CalendarCheck,
} from 'lucide-react';

const LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/admin/orders', label: 'Food orders', icon: ReceiptText },
  { to: '/admin/catering', label: 'Catering', icon: ChefHat },
  { to: '/admin/payments', label: 'Payments', icon: Wallet },
  { to: '/admin/rooms', label: 'Rooms', icon: BedDouble },
  { to: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/admin/services', label: 'Services', icon: Sparkles },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareText },
  { to: '/admin/hotel', label: 'Hotel info', icon: Hotel },
];

/** Admin area: a side menu on large screens, a scrollable row of links on small screens. */
export default function AdminLayout() {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ${
      isActive ? 'bg-ink text-white' : 'text-muted hover:bg-white hover:text-ink'
    }`;

  return (
    <div className="container-page py-8 lg:flex lg:gap-8">
      <nav aria-label="Admin" className="mb-6 lg:mb-0 lg:w-56 lg:shrink-0">
        <p className="mb-3 hidden px-3 font-display text-xl lg:block">Admin</p>
        <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className={linkClass}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
