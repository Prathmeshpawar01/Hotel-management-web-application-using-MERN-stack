import { useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { createRoom, deleteRoom, listRoomsAdmin, updateRoom } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import FormField from '../../components/forms/FormField';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FormDialog from '../../components/admin/FormDialog';
import ImageField from '../../components/admin/ImageField';
import Toggle from '../../components/admin/Toggle';
import { actionButton, table, tableWrap, td, th } from '../../components/admin/table';
import { formatCurrency } from '../../utils/format';
import { splitList } from '../../utils/validators';

const TYPES = ['Standard', 'Deluxe', 'Suite', 'Family'];
const EMPTY = { roomNumber: '', name: '', type: 'Standard', description: '', pricePerNight: '', bedType: '', maxOccupancy: '2', facilities: '', images: [], isActive: true, isFeatured: false };

export default function AdminRooms() {
  const rooms = useFetch(() => listRoomsAdmin(), []);
  const { busyKey, run } = useAction();
  const [editing, setEditing] = useState(null); // null = closed, {} = new, room = edit
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openForm(room) {
    setErrors({});
    setEditing(room || {});
    setForm(room ? { ...room, pricePerNight: String(room.pricePerNight), maxOccupancy: String(room.maxOccupancy), facilities: room.facilities.join(', ') } : EMPTY);
  }
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function save() {
    const payload = {
      roomNumber: form.roomNumber.trim(),
      name: form.name.trim(),
      type: form.type,
      description: form.description.trim(),
      pricePerNight: Number(form.pricePerNight),
      bedType: form.bedType.trim(),
      maxOccupancy: Number(form.maxOccupancy),
      facilities: splitList(form.facilities),
      images: form.images,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };
    setSaving(true);
    try {
      if (editing._id) await updateRoom(editing._id, payload);
      else await createRoom(payload);
      toast.success(editing._id ? 'Room updated.' : 'Room created.');
      setEditing(null);
      rooms.reload();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function quickToggle(room, field) {
    const { ok } = await run(`${room._id}-${field}`, () => updateRoom(room._id, { [field]: !room[field] }));
    if (ok) rooms.reload();
  }

  async function confirmDelete() {
    const { ok } = await run(`delete-${deleteTarget._id}`, () => deleteRoom(deleteTarget._id), 'Room deleted.');
    if (ok) rooms.reload();
    setDeleteTarget(null);
  }

  return (
    <>
      <AdminPageHeader
        title="Rooms"
        description="Inactive rooms are hidden from guests and cannot be booked. Rooms with bookings cannot be deleted; deactivate them instead."
        actions={<button type="button" className="btn btn-dark" onClick={() => openForm(null)}><Plus className="h-4 w-4" aria-hidden="true" /> Add room</button>}
      />

      <AsyncContent loading={rooms.loading} error={rooms.error} onRetry={rooms.reload}
        isEmpty={rooms.data?.items.length === 0} empty={{ title: 'No rooms yet', message: 'Add your first room, or run "npm run seed" for sample rooms.' }}>
        <div className={tableWrap}>
          <table className={table}>
            <thead>
              <tr><th className={th}>Room</th><th className={th}>Type</th><th className={th}>Price</th><th className={th}>Guests</th><th className={th}>Active</th><th className={th}>Featured</th><th className={th}>Actions</th></tr>
            </thead>
            <tbody>
              {rooms.data?.items.map((room) => (
                <tr key={room._id}>
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <ImageWithFallback src={room.images[0]} alt="" className="h-12 w-16 shrink-0 rounded" />
                      <div><p className="font-medium">{room.name}</p><p className="text-xs text-muted">No. {room.roomNumber}</p></div>
                    </div>
                  </td>
                  <td className={td}>{room.type}</td>
                  <td className={td}>{formatCurrency(room.pricePerNight)}</td>
                  <td className={td}>{room.maxOccupancy}</td>
                  <td className={td}><Toggle checked={room.isActive} label={`${room.name} active`} hideLabel disabled={busyKey === `${room._id}-isActive`} onChange={() => quickToggle(room, 'isActive')} /></td>
                  <td className={td}><Toggle checked={room.isFeatured} label={`${room.name} featured`} hideLabel disabled={busyKey === `${room._id}-isFeatured`} onChange={() => quickToggle(room, 'isFeatured')} /></td>
                  <td className={td}>
                    <div className="flex gap-2">
                      <button type="button" className={actionButton} onClick={() => openForm(room)}>Edit</button>
                      <button type="button" className={`${actionButton} text-chili`} onClick={() => setDeleteTarget(room)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AsyncContent>

      <FormDialog open={Boolean(editing)} title={editing?._id ? `Edit ${editing.name}` : 'Add room'} wide busy={saving} onClose={() => setEditing(null)} onSubmit={save}>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="rm-number" label="Room number" value={form.roomNumber} onChange={set('roomNumber')} error={errors.roomNumber} />
          <FormField id="rm-name" label="Name" value={form.name} onChange={set('name')} error={errors.name} />
          <FormField id="rm-type" label="Type" error={errors.type}>
            <select id="rm-type" value={form.type} onChange={set('type')} className="field">{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </FormField>
          <FormField id="rm-bed" label="Bed type" value={form.bedType} onChange={set('bedType')} error={errors.bedType} placeholder="King bed" />
          <FormField id="rm-price" label="Price per night (₹)" type="number" min="1" value={form.pricePerNight} onChange={set('pricePerNight')} error={errors.pricePerNight} />
          <FormField id="rm-guests" label="Maximum guests" type="number" min="1" max="10" value={form.maxOccupancy} onChange={set('maxOccupancy')} error={errors.maxOccupancy} />
        </div>
        <div>
          <label htmlFor="rm-desc" className="label">Description</label>
          <textarea id="rm-desc" rows={3} value={form.description} onChange={set('description')} className={`field ${errors.description ? 'border-chili' : ''}`} />
          {errors.description && <p className="mt-1 text-xs text-chili">{errors.description}</p>}
        </div>
        <FormField id="rm-facilities" label="Facilities" value={form.facilities} onChange={set('facilities')} error={errors.facilities} hint="Separate with commas, e.g. Free Wi-Fi, Smart TV, Bathtub" />
        <ImageField label="Photos (the first is the cover)" value={form.images} multiple onChange={(images) => setForm((f) => ({ ...f, images }))} error={errors.images} />
        <div className="flex flex-wrap gap-6">
          <Toggle checked={form.isActive} label="Active (bookable)" onChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
          <Toggle checked={form.isFeatured} label="Featured on home page" onChange={(v) => setForm((f) => ({ ...f, isFeatured: v }))} />
        </div>
      </FormDialog>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete this room?" confirmLabel="Delete room" danger
        busy={busyKey === `delete-${deleteTarget?._id}`} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete}>
        {deleteTarget && `${deleteTarget.name} (No. ${deleteTarget.roomNumber}) will be removed permanently. If it has bookings, the server will refuse and you can deactivate it instead.`}
      </ConfirmDialog>
    </>
  );
}
