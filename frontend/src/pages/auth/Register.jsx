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
import { compactErrors, validateEmail, validateName, validatePassword, validatePhone } from '../../utils/validators';

const EMPTY = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

export default function Register() {
  const { register, user, checking } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = from ? `${from.pathname}${from.search || ''}` : '/account';

  if (checking) return <LoadingState className="min-h-[50vh]" />;
  if (user) return <Navigate to={destination} replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
  }

  function validate() {
    return compactErrors({
      name: validateName(form.name),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirmPassword: !form.confirmPassword
        ? 'Please confirm your password'
        : form.confirmPassword !== form.password
          ? 'Passwords do not match'
          : '',
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const created = await register({ ...form, name: form.name.trim(), email: form.email.trim() });
      toast.success(`Account created. Welcome, ${created.name.split(' ')[0]}.`);
      navigate(destination, { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create an account"
      intro="Book rooms, order food, and track everything in one place."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="font-semibold text-marigold-deep hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormAlert message={formError} />
        <FormField id="reg-name" label="Full name" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
        <FormField id="reg-email" label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
        <FormField
          id="reg-phone"
          label="Phone number"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="98765 43210"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
          hint="10-digit Indian mobile number"
        />
        <PasswordField
          id="reg-password"
          label="Password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number"
        />
        <PasswordField
          id="reg-confirm"
          label="Confirm password"
          name="confirmPassword"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <button type="submit" className="btn btn-dark w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
