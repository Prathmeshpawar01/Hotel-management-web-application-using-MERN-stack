import { useState } from 'react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { listCatering, updateCatering } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AsyncContent from '../../components/common/AsyncContent';
import StatusBadge from '../../components/common/StatusBadge';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import FormDialog from '../../components/admin/FormDialog';
import Pagination from '../../components/admin/Pagination';
import RecordPaymentButton from '../../components/admin/RecordPaymentButton';
import { actionButton, table, tableWrap, td, th } from '../../components/admin/table';
import { formatCurrency, formatStayDate } from '../../utils/format';

const TABS = ['all', 'Submitted', 'Under Review', 'Quoted', 'Confirmed', 'Rejected', 'Cancelled'].map((v) => ({ value: v, label: v === 'all' ? 'All' : v }));

/** Which statuses staff can move a request to (mirrors the server rules). */
const NEXT = {
  Submitted: ['Under Review', 'Quoted', 'Rejected', 'Cancelled'],
  'Under Review': ['Quoted', 'Rejected', 'Cancelled'],
  Quoted: ['Quoted', 'Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['Cancelled'],
  Rejected: [],
  Cancelled: [],
};

export default function AdminCatering() {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const requests = useFetch(() => listCatering({ page, search: search || undefined, status: tab === 'all' ? undefined : tab }), [tab, search, page]);

  function openEditor(request) {
    setEditing(request);
    setErrors({});
    setForm({ status: '', quotedAmount: request.quotedAmount ?? '', adminNotes: request.adminNotes ?? '' });
  }

  async function save() {
    const payload = {};
    if (form.status) payload.status = form.status;
    if (form.quotedAmount !== '' && Number(form.quotedAmount) !== editing.quotedAmount) payload.quotedAmount = Number(form.quotedAmount);
    if (form.adminNotes !== (editing.adminNotes ?? '')) payload.adminNotes = form.adminNotes;
    if (Object.keys(payload).length === 0) {
      setEditing(null);
      return;
    }
    setSaving(true);
    try {
      await updateCatering(editing._id, payload);
      toast.success('Catering request updated.');
      setEditing(null);
      requests.reload();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminPageHeader title="Catering requests" description="Review Party Kitchen requests, send quotes, and confirm events." />
      <FilterBar tabs={TABS} value={tab} onTabChange={(v) => { setTab(v); setPage(1); }} searchPlaceholder="Search code, name, or email" onSearch={(v) => { setSearch(v); setPage(1); }} />

      <AsyncContent loading={requests.loading} error={requests.error} onRetry={requests.reload}
        isEmpty={requests.data?.items.length === 0} empty={{ title: 'No catering requests', message: 'Try another filter.' }}>
        <div className={tableWrap}>
          <table className={table}>
            <thead>
              <tr><th className={th}>Event</th><th className={th}>Customer</th><th className={th}>Details</th><th className={th}>Quote</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
            </thead>
            <tbody>
              {requests.data?.items.map((r) => (
                <tr key={r._id}>
                  <td className={td}>
                    <p className="font-medium">{r.eventType}, {r.guestCount} guests</p>
                    <p className="text-xs text-muted">{formatStayDate(r.eventDate, { weekday: true })}</p>
                    <p className="text-xs text-muted">{r.requestCode}</p>
                  </td>
                  <td className={td}>{r.user?.name}<p className="text-xs text-muted">{r.contactPhone}</p><p className="text-xs text-muted">{r.user?.email}</p></td>
                  <td className={td}>
                    <p>{r.foodPreference}{r.estimatedBudget != null ? `, budget ${formatCurrency(r.estimatedBudget)}` : ''}</p>
                    {r.selectedItems.length > 0 && <p className="text-xs text-muted">{r.selectedItems.map((i) => i.name).join(', ')}</p>}
                    {r.specialRequests && <p className="mt-1 text-xs">Note: {r.specialRequests}</p>}
                  </td>
                  <td className={td}>{r.quotedAmount != null ? formatCurrency(r.quotedAmount) : 'Not sent'}<p className="text-xs text-muted">{r.paymentStatus}</p></td>
                  <td className={td}><StatusBadge status={r.status} /></td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      {(NEXT[r.status].length > 0 || r.status === 'Confirmed') && (
                        <button type="button" className={actionButton} onClick={() => openEditor(r)}>Update</button>
                      )}
                      {r.status === 'Confirmed' && r.paymentStatus === 'Unpaid' && r.quotedAmount != null && (
                        <RecordPaymentButton refType="CateringRequest" refId={r._id} amount={r.quotedAmount} label={`Catering ${r.requestCode}`} onRecorded={requests.reload} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={requests.data?.page} pages={requests.data?.pages} total={requests.data?.total} onChange={setPage} />
      </AsyncContent>

      <FormDialog open={Boolean(editing)} title={`Update ${editing?.requestCode || ''}`} busy={saving} onClose={() => setEditing(null)} onSubmit={save}>
        {editing && (
          <>
            <div>
              <label htmlFor="ct-status" className="label">Change status</label>
              <select id="ct-status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className="field">
                <option value="">Keep as {editing.status}</option>
                {NEXT[editing.status].filter((s) => s !== editing.status).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ct-quote" className="label">Quoted amount (₹)</label>
              <input id="ct-quote" type="number" min="1" step="100" value={form.quotedAmount} onChange={(e) => setForm((f) => ({ ...f, quotedAmount: e.target.value }))} className="field" />
              {errors.quotedAmount && <p className="mt-1 text-xs text-chili">{errors.quotedAmount}</p>}
              <p className="mt-1 text-xs text-muted">Required before sending a quote or confirming.</p>
            </div>
            <div>
              <label htmlFor="ct-notes" className="label">Note to the customer</label>
              <textarea id="ct-notes" rows={3} maxLength={1000} value={form.adminNotes} onChange={(e) => setForm((f) => ({ ...f, adminNotes: e.target.value }))} className="field" />
            </div>
          </>
        )}
      </FormDialog>
    </>
  );
}
