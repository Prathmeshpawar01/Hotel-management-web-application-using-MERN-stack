import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

let authState;
vi.mock('../context/AuthContext', () => ({ useAuth: () => authState }));
vi.mock('../context/HotelContext', () => ({ useHotel: () => ({ hotel: { name: 'Test Hotel' } }) }));
vi.mock('../context/CartContext', () => ({ useCart: () => ({ count: 2, clearCart: () => {} }) }));

const { default: Navbar } = await import('../components/layout/Navbar');

const renderNavbar = () => render(<MemoryRouter><Navbar /></MemoryRouter>);

describe('Navbar', () => {
  beforeEach(() => {
    authState = { user: null, checking: false, isAdmin: false, logout: vi.fn() };
  });

  it('has exactly the six main sections with the right links', () => {
    renderNavbar();
    const list = screen.getAllByRole('list')[0];
    const links = within(list).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual([
      'Home', 'About Hotel', 'Menu / Food Order', 'Rooms / Booking', 'Services & Facilities', 'My Account',
    ]);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/', '/about', '/menu', '/rooms', '/services', '/account']);
  });

  it('shows the cart count and login actions for visitors, and no admin link', () => {
    renderNavbar();
    expect(screen.getAllByRole('link', { name: 'Cart, 2 items' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('shows the admin link only to admins', () => {
    authState = { ...authState, user: { name: 'Admin', role: 'admin' }, isAdmin: true };
    renderNavbar();
    expect(screen.getByRole('link', { name: /admin/i })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });
});
