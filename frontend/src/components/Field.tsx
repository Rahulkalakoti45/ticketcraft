import type { ReactNode } from 'react';

/** Shared look for text inputs, selects and number fields. */
export const inputClass =
  'w-full rounded-xl border-0 bg-white px-4 py-2.5 text-slate-900 shadow-sm ring-1 ring-brand-200 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none aria-[invalid=true]:ring-rose-400';

/** A labelled form field with an optional error message under it. */
export function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
