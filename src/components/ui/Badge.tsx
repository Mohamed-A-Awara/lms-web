import type { ReactNode } from 'react';

type Tone = 'brand' | 'neutral' | 'amber' | 'danger';

const tones: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 border-brand-100',
  neutral: 'bg-ink-950/[0.04] text-ink-700 border-transparent',
  amber: 'bg-amber-400/15 text-amber-500 border-amber-400/25',
  danger: 'bg-red-50 text-red-700 border-red-100',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
