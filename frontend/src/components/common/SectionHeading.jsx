import { Link } from 'react-router-dom';

export default function SectionHeading({ title, intro, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
      </div>
      {action && (
        <Link to={action.to} className="shrink-0 text-sm font-semibold text-marigold-deep underline-offset-4 hover:underline">
          {action.label}
        </Link>
      )}
    </div>
  );
}
