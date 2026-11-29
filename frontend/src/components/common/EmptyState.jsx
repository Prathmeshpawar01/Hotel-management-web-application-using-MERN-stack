import { Link } from 'react-router-dom';

export default function EmptyState({ title, message, action }) {
  return (
    <div className="mx-auto max-w-md rounded-lg border border-dashed border-line bg-white p-8 text-center">
      <h3 className="text-xl">{title}</h3>
      {message && <p className="mt-2 text-sm text-muted">{message}</p>}
      {action &&
        (action.to ? (
          <Link to={action.to} className="btn btn-outline mt-5">
            {action.label}
          </Link>
        ) : (
          <button type="button" className="btn btn-outline mt-5" onClick={action.onClick}>
            {action.label}
          </button>
        ))}
    </div>
  );
}
