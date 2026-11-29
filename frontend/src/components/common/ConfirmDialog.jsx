import { useEffect, useRef } from 'react';

/**
 * A confirmation pop-up built on the browser's <dialog> element, which handles
 * focus, the Escape key, and screen readers for us.
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Go back',
  onConfirm,
  onClose,
  busy = false,
  danger = false,
}) {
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
      onCancel={(event) => busy && event.preventDefault()}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg bg-white p-0 text-ink backdrop:bg-ink/60"
    >
      <div className="p-6">
        <h2 id="confirm-title" className="text-2xl">{title}</h2>
        <div className="mt-3 text-sm text-muted">{children}</div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`btn ${danger ? 'bg-chili text-white hover:bg-chili/90' : 'btn-dark'}`}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
