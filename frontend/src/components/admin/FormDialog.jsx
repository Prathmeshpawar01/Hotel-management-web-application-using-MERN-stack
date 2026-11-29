import { useEffect, useRef } from 'react';

/**
 * A pop-up form (create and edit screens). Built on <dialog> for focus handling and Escape-to-close.
 * The submit button belongs to the form, so pressing Enter in a field submits it.
 */
export default function FormDialog({ open, title, onClose, onSubmit, submitLabel = 'Save', busy = false, wide = false, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => busy && e.preventDefault()}
      aria-labelledby="form-dialog-title"
      className={`m-auto max-h-[90vh] w-[calc(100%-2rem)] rounded-lg bg-white p-0 text-ink backdrop:bg-ink/60 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      {open && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <div className="sticky top-0 z-10 border-b border-line bg-white px-6 py-4">
            <h2 id="form-dialog-title" className="text-2xl">{title}</h2>
          </div>
          <div className="space-y-5 px-6 py-5">{children}</div>
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-white px-6 py-4">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
