export default function Pagination({ page, pages, total, onChange }) {
  if (!pages || pages <= 1) return total != null ? <p className="mt-4 text-sm text-muted">{total} total</p> : null;
  return (
    <nav className="mt-4 flex items-center justify-between gap-4 text-sm" aria-label="Pagination">
      <p className="text-muted">Page {page} of {pages}, {total} total</p>
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline px-4 py-1.5" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <button type="button" className="btn btn-outline px-4 py-1.5" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </nav>
  );
}
