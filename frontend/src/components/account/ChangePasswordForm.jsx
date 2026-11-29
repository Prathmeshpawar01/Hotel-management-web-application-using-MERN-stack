import { useState } from 'react';
import toast from 'react-hot-toast';
import { changePassword } from '../../api/authApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import FormAlert from '../forms/FormAlert';
import PasswordField from '../forms/PasswordField';
import { compactErrors, validatePassword } from '../../utils/validators';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ChangePasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = compactErrors({
      currentPassword: form.currentPassword ? '' : 'Current password is required',
      newPassword:
        validatePassword(form.newPassword) ||
        (form.newPassword === form.currentPassword ? 'Choose a password different from your current one' : ''),
      confirmPassword: form.confirmPassword === form.newPassword ? '' : 'Passwords do not match',
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await changePassword(form);
      setForm(EMPTY);
      toast.success('Password changed. Other devices have been logged out.');
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormAlert message={formError} />
      <PasswordField
        id="pw-current"
        label="Current password"
        name="currentPassword"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
      />
      <PasswordField
        id="pw-new"
        label="New password"
        name="newPassword"
        autoComplete="new-password"
        value={form.newPassword}
        onChange={handleChange}
        error={errors.newPassword}
        hint="At least 8 characters, with a letter and a number"
      />
      <PasswordField
        id="pw-confirm"
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        value={form.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
      />
      <button type="submit" className="btn btn-dark" disabled={saving}>
        {saving ? 'Changing…' : 'Change password'}
      </button>
    </form>
  );
}
