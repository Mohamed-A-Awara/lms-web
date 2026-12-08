import type { ReactNode } from 'react';

export function StatCard({
  label,
  value,
  hint,
  tone = 'plain',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: 'plain' | 'brand' | 'amber';
}) {
  const tones: Record<string, string> = {
    plain: 'border-line bg-white',
    brand: 'border-brand-100 bg-brand-50/60',
    amber: 'border-amber-400/30 bg-amber-400/10',
  };
  return (
    <div className={`rounded-2xl border p-5 shadow-card ${tones[tone]}`}>
      <p className="text-[11.5px] uppercase tracking-[0.1em] text-ink-400">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink-950">{value}</p>
      {hint ? <p className="mt-1 text-[12px] leading-5 text-ink-400">{hint}</p> : null}
    </div>
  );
}
