import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import type { CategoryDistributionPoint } from '@/types';
import { EmptyState } from '../ui';

interface CategoryDistributionChartProps {
  data: CategoryDistributionPoint[];
  isLoading?: boolean;
}

const TEAL_NAVY_PALETTE = [
  '#22d3ee',
  '#14b8a6',
  '#06b6d4',
  '#2dd4bf',
  '#38bdf8',
  '#0ea5e9',
  '#5eead4',
  '#67e8f9',
  '#94a3b8',
];

export function CategoryDistributionChart({
  data,
  isLoading = false,
}: CategoryDistributionChartProps) {
  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-xl bg-slate-900/70" />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<PieChartIcon className="h-5 w-5" />}
        title="No category distribution data"
        description="Category counts from Supabase complaints will appear here."
        className="py-10"
      />
    );
  }

  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="grid items-center gap-4 sm:grid-cols-2">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={54}
              outerRadius={86}
              paddingAngle={3}
              stroke="#060c1a"
              strokeWidth={2}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={entry.category}
                  fill={TEAL_NAVY_PALETTE[idx % TEAL_NAVY_PALETTE.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#0b1426',
                border: '1px solid rgba(45,212,191,0.28)',
                borderRadius: '0.75rem',
                fontSize: '12px',
                color: '#e2e8f0',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2 text-xs">
        {data.slice(0, 6).map((item, idx) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          const color = TEAL_NAVY_PALETTE[idx % TEAL_NAVY_PALETTE.length];
          return (
            <li
              key={item.category}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/70 bg-slate-950/60 px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="truncate text-slate-200">{item.label}</span>
              </div>
              <span className="shrink-0 font-mono text-slate-300">
                {item.count} <span className="text-slate-500">({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
