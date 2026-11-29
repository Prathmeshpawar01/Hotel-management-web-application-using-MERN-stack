import { Plus, Trash2 } from 'lucide-react';

/**
 * Edits a list of small objects, such as policies ({ title, text }) or offers ({ title, description }).
 * `fields` describes the inputs: [{ name, label, multiline }].
 */
export default function ListEditor({ label, items, onChange, fields, addLabel = 'Add', max = 20 }) {
  const update = (index, name, value) => onChange(items.map((item, i) => (i === index ? { ...item, [name]: value } : item)));
  const remove = (index) => onChange(items.filter((_, i) => i !== index));
  const add = () => onChange([...items, Object.fromEntries(fields.map((f) => [f.name, '']))]);

  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={index} className="rounded-md border border-line p-3">
            <div className="grid gap-2">
              {fields.map((field) => {
                const id = `${label}-${index}-${field.name}`.replace(/\s+/g, '-');
                const Input = field.multiline ? 'textarea' : 'input';
                return (
                  <div key={field.name}>
                    <label htmlFor={id} className="mb-1 block text-xs text-muted">{field.label}</label>
                    <Input id={id} value={item[field.name] || ''} rows={field.multiline ? 2 : undefined}
                      onChange={(e) => update(index, field.name, e.target.value)} className="field" />
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => remove(index)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-chili hover:underline">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
            </button>
          </li>
        ))}
      </ul>
      {items.length < max && (
        <button type="button" onClick={add} className="btn btn-outline mt-3 px-4 py-1.5">
          <Plus className="h-4 w-4" aria-hidden="true" /> {addLabel}
        </button>
      )}
    </fieldset>
  );
}
