/** Wordmark: a lime dot beside the name. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-semibold text-brand-600 ${className}`}>
      <span className="h-3 w-3 rounded-full bg-accent ring-2 ring-brand-600" aria-hidden />
      TicketCraft
    </span>
  );
}
