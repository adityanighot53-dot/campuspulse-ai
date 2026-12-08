import type { ReactNode } from 'react';
import { cn } from '@/utils';

type BadgeTone = 'neutral' | 'cyan' | 'teal' | 'amber' | 'rose' | 'emerald';

const TONE_STYLES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-800/90 text-slate-300 border-slate-700/80',
  cyan: 'bg-cyan-500/12 text-cyan-300 border-cyan-500/30',
  teal: 'bg-teal-500/12 text-teal-300 border-teal-500/30',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
  rose: 'bg-rose-500/12 text-rose-300 border-rose-500/30',
  emerald: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({ tone = 'neutral', children, className, dot = false }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide',
        TONE_STYLES[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
