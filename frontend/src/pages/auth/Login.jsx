import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AuthShell from '../../components/forms/AuthShell';
import FormAlert from '../../components/forms/FormAlert';
import FormField from '../../components/forms/FormField';
import PasswordField from '../../components/forms/PasswordField';
import LoadingState from '../../components/common/LoadingState';
import { compactErrors, validateEmail } from '../../utils/validators';

export default function Login() {
  const { login, user, checking } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Where to go after logging in: back to the page that asked for login, or the right home page.
  const destinationFor = (u) => (from ? `${from.pathname}${from.search || ''}` : u.role === 'admin' ? '/admin' : '/account');

  if (checking) return <LoadingState className="min-h-[50vh]" />;
  if (user) return <Navigate to={destinationFor(user)} replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = compactErrors({
      email: validateEmail(form.email),
      password: form.password ? '' : 'Password is required',
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const loggedIn = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${loggedIn.name.split(' ')[0]}.`);
      navigate(destinationFor(loggedIn), { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Log in"
      intro={from ? 'Log in to continue to that page.' : 'Manage your bookings, food orders, and profile.'}
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={{ from }} className="font-semibold text-marigold-deep hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormAlert message={formError} />
        <FormField
          id="login-email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <PasswordField
          id="login-password"
          label="Password"
          name="password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <button type="submit" className="btn btn-dark w-full" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}
