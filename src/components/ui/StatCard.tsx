import type { ReactNode } from 'react';
import { cn } from '@/utils';
import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  accent?: 'cyan' | 'teal' | 'amber' | 'rose';
  isLoading?: boolean;
}

const ACCENT_RING: Record<NonNullable<StatCardProps['accent']>, string> = {
  cyan: 'bg-cyan-500/12 text-cyan-300 border-cyan-500/25',
  teal: 'bg-teal-500/12 text-teal-300 border-teal-500/25',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
  rose: 'bg-rose-500/12 text-rose-300 border-rose-500/25',
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'cyan',
  isLoading = false,
}: StatCardProps) {
  return (
    <Card hoverable className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
        {isLoading ? (
          <div className="mt-2.5 h-8 w-20 animate-pulse rounded-lg bg-slate-800" />
        ) : (
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white">
            {value}
          </p>
        )}
        {hint && <p className="mt-1.5 truncate text-xs text-slate-400">{hint}</p>}
      </div>
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
          ACCENT_RING[accent],
        )}
        aria-hidden="true"
      >
        {icon}
      </div>
    </Card>
  );
}
