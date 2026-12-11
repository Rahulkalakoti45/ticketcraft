import { useState } from 'react';
import { CATEGORIES, type Category, type EventFilters } from '../../api/types';
import { categoryLabel } from '../../lib/format';

interface Props {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

const small =
  'w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-brand-200 focus:ring-2 focus:ring-brand-500 focus:outline-none';

export function SearchFilters({ filters, onChange }: Props) {
  const set = (patch: EventFilters) => onChange({ ...filters, ...patch });
  const active = Object.values(filters).some(Boolean);
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="space-y-4">
      <div className="relative">
        <input
          type="search"
          value={filters.q ?? ''}
          onChange={(e) => set({ q: e.target.value })}
          placeholder="Search events, venues or codes…"
          aria-label="Search events"
          className="w-full rounded-full border-0 bg-white px-6 py-3.5 text-base text-slate-900 ring-1 ring-brand-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto p-0.5 sm:flex-wrap" role="group" aria-label="Category">
        <Chip active={!filters.category} onClick={() => set({ category: '' })}>All</Chip>
        {CATEGORIES.map((c: Category) => (
          <Chip key={c} active={filters.category === c} onClick={() => set({ category: filters.category === c ? '' : c })}>
            {categoryLabel(c)}
          </Chip>
        ))}
      </div>

      <button
        type="button"
        aria-expanded={showMore}
        aria-controls="more-filters"
        onClick={() => setShowMore((open) => !open)}
        className="text-sm font-semibold text-brand-600 underline-offset-4 hover:underline md:hidden"
      >
        {showMore ? 'Fewer filters' : 'More filters'}
      </button>

      <div id="more-filters" className={`grid-cols-2 gap-3 md:grid md:grid-cols-5 ${showMore ? 'grid' : 'hidden'}`}>
        <label className="space-y-1 text-xs font-medium text-slate-600">
          From
          <input type="date" value={filters.from ?? ''} onChange={(e) => set({ from: e.target.value })} className={small} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-600">
          To
          <input type="date" value={filters.to ?? ''} onChange={(e) => set({ to: e.target.value })} className={small} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-600">
          Min price (₹)
          <input type="number" min={0} inputMode="numeric" value={filters.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value })} className={small} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-600">
          Max price (₹)
          <input type="number" min={0} inputMode="numeric" value={filters.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value })} className={small} />
        </label>
        <div className="col-span-2 flex items-end md:col-span-1">
          <button
            type="button"
            onClick={() => onChange({})}
            disabled={!active}
            className="w-full rounded-xl px-3 py-2 text-sm font-semibold text-brand-600 ring-1 ring-brand-200 hover:bg-white disabled:opacity-40"
          >
            Clear filters
          </button>
        </div>
      </div>
    </div>
  );
}

function Chip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
        active ? 'bg-brand-600 text-white' : 'bg-white text-brand-600 ring-1 ring-brand-200 hover:bg-brand-100'
      }`}
    >
      {children}
    </button>
  );
}
