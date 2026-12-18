import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLatency(ms: number): { text: string; color: string } {
  if (ms <= 30) return { text: `${Math.round(ms)} ms`, color: 'text-emerald-400' };
  if (ms <= 90) return { text: `${Math.round(ms)} ms`, color: 'text-amber-400' };
  return { text: `${Math.round(ms)} ms`, color: 'text-rose-400' };
}
