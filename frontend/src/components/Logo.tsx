/** Wordmark: a lime dot beside the name. */
export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-semibold text-brand-600`}>
      <span className="h-3 w-3 rounded-full bg-accent ring-2 ring-brand-600" aria-hidden />
      <span className={compact ? 'max-sm:sr-only' : undefined}>TicketCraft</span>
    </span>
  );
}
