import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// Replace the real login state with a value each test controls.
let authState;
vi.mock('../context/AuthContext', () => ({ useAuth: () => authState }));

const { default: ProtectedRoute } = await import('../routes/ProtectedRoute');
const { default: AdminRoute } = await import('../routes/AdminRoute');

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<p>Account page</p>} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<p>Admin page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Protected and admin routes', () => {
  beforeEach(() => {
    authState = { user: null, checking: false, isAdmin: false };
  });

  it('sends logged-out visitors to the login page', () => {
    renderAt('/account');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the account page to logged-in customers', () => {
    authState = { user: { name: 'Asha', role: 'customer' }, checking: false, isAdmin: false };
    renderAt('/account');
    expect(screen.getByText('Account page')).toBeInTheDocument();
  });

  it('shows the 403 page to customers who open the admin area', () => {
    authState = { user: { name: 'Asha', role: 'customer' }, checking: false, isAdmin: false };
    renderAt('/admin');
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
    expect(screen.getByText(/hotel staff/i)).toBeInTheDocument();
  });

  it('shows the admin area to admins', () => {
    authState = { user: { name: 'Admin', role: 'admin' }, checking: false, isAdmin: true };
    renderAt('/admin');
    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });
});
