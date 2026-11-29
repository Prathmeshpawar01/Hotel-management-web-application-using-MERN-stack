import { CircleAlert } from 'lucide-react';

/** A form-level error message (for problems that are not about one specific field). */
export default function FormAlert({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex gap-2 rounded-md border border-chili/30 bg-chili/5 p-3 text-sm text-ink">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-chili" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
