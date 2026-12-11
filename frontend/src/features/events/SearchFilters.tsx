import { CATEGORIES, type Category, type EventFilters } from '../../api/types';
import { categoryTheme } from '../../lib/categoryTheme';
import { categoryLabel } from '../../lib/format';

interface Props {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

const small =
  'w-full rounded-xl border-0 bg-white/10 px-3 py-2 text-sm text-white ring-1 ring-white/20 placeholder:text-slate-400 focus:ring-2 focus:ring-white/60 focus:outline-none [color-scheme:dark]';

export function SearchFilters({ filters, onChange }: Props) {
  const set = (patch: EventFilters) => onChange({ ...filters, ...patch });
  const active = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-4">
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" aria-hidden>🔍</span>
        <input
          type="search"
          value={filters.q ?? ''}
          onChange={(e) => set({ q: e.target.value })}
          placeholder="Search events, venues or codes…"
          aria-label="Search events"
          className="w-full rounded-2xl border-0 bg-white py-4 pr-4 pl-12 text-base text-slate-900 shadow-xl focus:ring-4 focus:ring-brand-500/40 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        <Chip active={!filters.category} onClick={() => set({ category: '' })}>✨ All</Chip>
        {CATEGORIES.map((c: Category) => (
          <Chip key={c} active={filters.category === c} onClick={() => set({ category: filters.category === c ? '' : c })}>
            {categoryTheme[c].emoji} {categoryLabel(c)}
          </Chip>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <label className="space-y-1 text-xs font-medium text-slate-300">
          From
          <input type="date" value={filters.from ?? ''} onChange={(e) => set({ from: e.target.value })} className={small} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-300">
          To
          <input type="date" value={filters.to ?? ''} onChange={(e) => set({ to: e.target.value })} className={small} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-300">
          Min price (₹)
          <input type="number" min={0} inputMode="numeric" value={filters.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value })} className={small} />
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-300">
          Max price (₹)
          <input type="number" min={0} inputMode="numeric" value={filters.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value })} className={small} />
        </label>
        <div className="col-span-2 flex items-end md:col-span-1">
          <button
            type="button"
            onClick={() => onChange({})}
            disabled={!active}
            className="w-full rounded-xl px-3 py-2 text-sm font-semibold text-slate-300 ring-1 ring-white/20 hover:bg-white/10 disabled:opacity-40"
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
      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
        active ? 'bg-white text-slate-900 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
      }`}
    >
      {children}
    </button>
  );
}
