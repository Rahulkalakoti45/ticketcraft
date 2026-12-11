import type { Category } from '../api/types';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const rupeesWithPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });

/** A money amount, e.g. revenue: ₹1,499 or ₹49.50. */
export function formatMoney(amount: number): string {
  return Number.isInteger(amount) ? rupees.format(amount) : rupeesWithPaise.format(amount);
}

/** A ticket price: like formatMoney, but a zero price reads as Free. */
export function formatPrice(amount: number): string {
  return amount === 0 ? 'Free' : formatMoney(amount);
}

export function categoryLabel(category: Category): string {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

export function formatEventDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function dayAndMonth(iso: string): { day: string; month: string } {
  const date = new Date(iso);
  return {
    day: String(date.getDate()),
    month: date.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
  };
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
