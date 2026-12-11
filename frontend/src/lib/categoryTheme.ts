import type { Category } from '../api/types';

/** Visual identity per category: a gradient banner and an emoji. */
export const categoryTheme: Record<Category, { gradient: string; emoji: string; chip: string }> = {
  CONCERT: { gradient: 'from-fuchsia-500 via-pink-500 to-rose-500', emoji: '🎸', chip: 'bg-pink-100 text-pink-700' },
  CONFERENCE: { gradient: 'from-sky-500 via-indigo-500 to-violet-500', emoji: '🎤', chip: 'bg-indigo-100 text-indigo-700' },
  SPORTS: { gradient: 'from-emerald-500 via-teal-500 to-cyan-500', emoji: '🏟️', chip: 'bg-emerald-100 text-emerald-700' },
  THEATRE: { gradient: 'from-amber-500 via-orange-500 to-red-500', emoji: '🎭', chip: 'bg-amber-100 text-amber-800' },
};
