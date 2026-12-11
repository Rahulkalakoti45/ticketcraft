import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-brand-200 bg-brand-50 px-6 py-16 text-center">
      <h2 className="text-xl font-semibold text-brand-600">{title}</h2>
      <div className="mt-1 max-w-sm text-sm text-slate-500">{children}</div>
    </div>
  );
}

export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading" role="status">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-2xl bg-brand-50" />
      ))}
    </div>
  );
}
