import { useState } from 'react';
import toast from 'react-hot-toast';
import { recordPayment } from '../../api/adminApi';
import { getErrorMessage } from '../../api/axiosClient';
import { formatCurrency } from '../../utils/format';
import FormDialog from './FormDialog';
import { actionButton } from './table';

const METHODS = ['Cash', 'Card at Hotel', 'UPI at Hotel'];

/**
 * Records money received at the hotel. The amount shown comes from the record,
 * and the server uses its own copy of the amount, never one typed here.
 */
export default function RecordPaymentButton({ refType, refId, amount, label, onRecorded }) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await recordPayment({ refType, refId, method, notes: notes.trim() || undefined });
      toast.success('Payment recorded.');
      setOpen(false);
      onRecorded?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={actionButton} onClick={() => setOpen(true)}>Record payment</button>
      <FormDialog open={open} title="Record payment" submitLabel="Mark as paid" busy={busy} onClose={() => setOpen(false)} onSubmit={submit}>
        <p className="text-sm">
          {label}: <strong>{formatCurrency(amount)}</strong>
        </p>
        <p className="text-xs text-muted">Only record money that has actually been received. Recorded payments count as revenue.</p>
        <div>
          <label htmlFor="pay-method" className="label">Payment method</label>
          <select id="pay-method" value={method} onChange={(e) => setMethod(e.target.value)} className="field">
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="pay-notes" className="label">Notes (optional)</label>
          <input id="pay-notes" value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} className="field" placeholder="Receipt number, UPI reference…" />
        </div>
      </FormDialog>
    </>
  );
}
