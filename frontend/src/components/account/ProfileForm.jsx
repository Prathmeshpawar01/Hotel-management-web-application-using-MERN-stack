import { useState } from 'react';
import toast from 'react-hot-toast';
import { updateProfile } from '../../api/authApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import FormAlert from '../forms/FormAlert';
import FormField from '../forms/FormField';
import { compactErrors, validateName, validatePhone } from '../../utils/validators';

export default function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const unchanged = form.name.trim() === user.name && form.phone.trim() === user.phone;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const found = compactErrors({ name: validateName(form.name), phone: validatePhone(form.phone) });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const updated = await updateProfile({ name: form.name.trim(), phone: form.phone.trim() });
      setUser(updated);
      setForm({ name: updated.name, phone: updated.phone });
      toast.success('Profile updated.');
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
      <FormField id="profile-name" label="Full name" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
      <FormField id="profile-email" label="Email" value={user.email} disabled readOnly hint="Email cannot be changed." />
      <FormField
        id="profile-phone"
        label="Phone number"
        name="phone"
        type="tel"
        autoComplete="tel"
        value={form.phone}
        onChange={handleChange}
        error={errors.phone}
      />
      <button type="submit" className="btn btn-dark" disabled={saving || unchanged}>
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  );
}
