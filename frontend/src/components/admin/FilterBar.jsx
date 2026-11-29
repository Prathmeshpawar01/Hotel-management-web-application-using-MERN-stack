import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import useDebounce from '../../hooks/useDebounce';

/** Tabs (e.g. statuses) plus an optional search box. */
export default function FilterBar({ tabs, value, onTabChange, searchPlaceholder, onSearch, children }) {
  const [text, setText] = useState('');
  const debounced = useDebounce(text);

  useEffect(() => {
    onSearch?.(debounced.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {tabs && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={value === tab.value}
              onClick={() => onTabChange(tab.value)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${
                value === tab.value ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {children}
        {onSearch && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={searchPlaceholder}
              aria-label={searchPlaceholder} maxLength={60} className="field pl-9" />
          </div>
        )}
      </div>
    </div>
  );
}
