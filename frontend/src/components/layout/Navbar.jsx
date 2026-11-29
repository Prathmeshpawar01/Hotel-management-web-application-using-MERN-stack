import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Menu, ShoppingBag, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useHotel } from '../../context/HotelContext';
import { NAV_ITEMS } from './navItems';

const desktopLinkClass = ({ isActive }) =>
  `relative py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-marigold'
      : 'text-muted hover:text-ink'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-md px-3 py-3 text-base font-medium ${
    isActive ? 'bg-marigold/15 text-ink' : 'text-muted hover:bg-mist hover:text-ink'
  }`;

/** Log in / log out buttons, plus the admin link for admins only. */
function AccountActions({ onAction, mobile = false }) {
  const { user, checking, isAdmin, logout } = useAuth();
  const { clearCart } = useCart();
  const navigate = useNavigate();
  const wide = mobile ? 'flex-1' : '';

  async function handleLogout() {
    onAction?.();
    await logout();
    clearCart(); // the next person on this device starts with an empty cart
    toast.success('Logged out.');
    navigate('/');
  }

  if (checking) return <div className="h-10 w-40" aria-hidden="true" />;

  if (!user) {
    return (
      <>
        <Link to="/login" onClick={onAction} className={`btn btn-outline ${wide}`}>Log in</Link>
        <Link to="/register" onClick={onAction} className={`btn btn-dark ${wide}`}>Create account</Link>
      </>
    );
  }

  return (
    <>
      {isAdmin && (
        <Link to="/admin" onClick={onAction} className={`btn btn-primary ${wide}`}>
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          Admin
        </Link>
      )}
      <button type="button" onClick={handleLogout} className={`btn btn-outline ${wide}`}>
        Log out
      </button>
    </>
  );
}

/** Cart button with the number of items. Not one of the six main sections; it is an action. */
function CartLink({ onClick }) {
  const { count } = useCart();
  return (
    <Link
      to="/cart"
      onClick={onClick}
      className="relative rounded-full p-2 text-ink hover:bg-mist"
      aria-label={count ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart, empty'}
    >
      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-[11px] font-bold text-ink">
          {count}
        </span>
      )}
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { hotel } = useHotel();
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <nav className="container-page flex h-16 items-center justify-between gap-4" aria-label="Main">
        <Link to="/" onClick={close} className="font-display text-xl text-ink sm:text-2xl">
          {hotel?.name || 'Aurora Grand Hotel'}
        </Link>

        <ul className="hidden items-center gap-6 xl:flex">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={desktopLinkClass}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 xl:flex">
          <CartLink />
          <AccountActions />
        </div>

        <div className="flex items-center gap-1 xl:hidden">
          <CartLink onClick={close} />
          <button
            type="button"
            className="rounded-md p-2 text-ink hover:bg-mist"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-nav" className="border-t border-line bg-white xl:hidden">
          <ul className="container-page space-y-1 py-3">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={mobileLinkClass} onClick={close}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="container-page flex gap-2 border-t border-line py-4">
            <AccountActions onAction={close} mobile />
          </div>
        </div>
      )}
    </header>
  );
}
