import { useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { createService, deleteService, listServicesAdmin, updateService } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import FormField from '../../components/forms/FormField';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FormDialog from '../../components/admin/FormDialog';
import ImageField from '../../components/admin/ImageField';
import Toggle from '../../components/admin/Toggle';
import { getServiceIcon } from '../../components/services/serviceIcons';

const ICONS = ['wifi', 'parking', 'restaurant', 'room-service', 'housekeeping', 'laundry', 'banquet', 'catering', 'other'];
const EMPTY = { name: '', icon: 'other', shortDescription: '', details: '', image: '', isActive: true, sortOrder: '0' };

export default function AdminServices() {
  const services = useFetch(listServicesAdmin, []);
  const { busyKey, run } = useAction();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openForm(service) {
    setErrors({});
    setEditing(service || {});
    setForm(service ? { ...service, image: service.image || '', sortOrder: String(service.sortOrder ?? 0) } : EMPTY);
  }
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function save() {
    const payload = {
      name: form.name.trim(), icon: form.icon, shortDescription: form.shortDescription.trim(), details: form.details.trim(),
      image: form.image || '', isActive: form.isActive, sortOrder: Number(form.sortOrder) || 0,
    };
    setSaving(true);
    try {
      if (editing._id) await updateService(editing._id, payload);
      else await createService(payload);
      toast.success(editing._id ? 'Service updated.' : 'Service created.');
      setEditing(null);
      services.reload();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(service) {
    const { ok } = await run(service._id, () => updateService(service._id, { isActive: !service.isActive }), service.isActive ? 'Service hidden from guests.' : 'Service is now shown to guests.');
    if (ok) services.reload();
  }

  return (
    <>
      <AdminPageHeader title="Services and facilities"
        description="Only active services are shown to guests, so the website advertises only what the hotel really offers."
        actions={<button type="button" className="btn btn-dark" onClick={() => openForm(null)}><Plus className="h-4 w-4" aria-hidden="true" /> Add service</button>} />

      <AsyncContent loading={services.loading} error={services.error} onRetry={services.reload}
        isEmpty={services.data?.length === 0} empty={{ title: 'No services yet', message: 'Add the facilities your hotel offers.' }}>
        <ul className="grid gap-4 md:grid-cols-2">
          {services.data?.map((s) => {
            const Icon = getServiceIcon(s.icon);
            return (
              <li key={s._id} className={`flex gap-4 rounded-lg border bg-white p-5 ${s.isActive ? 'border-line' : 'border-dashed border-line opacity-70'}`}>
                <Icon className="mt-1 h-6 w-6 shrink-0 text-marigold-deep" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-semibold">{s.name}</p>
                  <p className="mt-1 text-sm text-muted">{s.shortDescription}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Toggle checked={s.isActive} label={s.isActive ? 'Shown to guests' : 'Hidden'} disabled={busyKey === s._id} onChange={() => toggle(s)} />
                    <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" onClick={() => openForm(s)}>Edit</button>
                    <button type="button" className="btn btn-outline px-3 py-1.5 text-xs text-chili" onClick={() => setDeleteTarget(s)}>Delete</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </AsyncContent>

      <FormDialog open={Boolean(editing)} title={editing?._id ? `Edit ${editing.name}` : 'Add service'} wide busy={saving} onClose={() => setEditing(null)} onSubmit={save}>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="sv-name" label="Name" value={form.name} onChange={set('name')} error={errors.name} />
          <FormField id="sv-icon" label="Icon" error={errors.icon}>
            <select id="sv-icon" value={form.icon} onChange={set('icon')} className="field">{ICONS.map((i) => <option key={i} value={i}>{i}</option>)}</select>
          </FormField>
        </div>
        <FormField id="sv-short" label="Short description" value={form.shortDescription} onChange={set('shortDescription')} error={errors.shortDescription} maxLength={160} />
        <div>
          <label htmlFor="sv-details" className="label">Details (hours, prices, how to request)</label>
          <textarea id="sv-details" rows={4} value={form.details} onChange={set('details')} className={`field ${errors.details ? 'border-chili' : ''}`} />
          {errors.details && <p className="mt-1 text-xs text-chili">{errors.details}</p>}
        </div>
        <ImageField label="Photo" value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} error={errors.image} />
        <div className="flex flex-wrap items-end gap-6">
          <FormField id="sv-order" label="Display order" type="number" min="0" value={form.sortOrder} onChange={set('sortOrder')} hint="Lower numbers appear first" />
          <Toggle checked={form.isActive} label="Shown to guests" onChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
        </div>
      </FormDialog>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete this service?" confirmLabel="Delete service" danger
        busy={busyKey === `delete-${deleteTarget?._id}`} onClose={() => setDeleteTarget(null)}
        onConfirm={async () => { const { ok } = await run(`delete-${deleteTarget._id}`, () => deleteService(deleteTarget._id), 'Service deleted.'); if (ok) services.reload(); setDeleteTarget(null); }}>
        {deleteTarget && `${deleteTarget.name} will be removed permanently. To hide it temporarily, switch it off instead.`}
      </ConfirmDialog>
    </>
  );
}
