import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PieChart } from 'lucide-react';
import type { Issue } from '@/types';
import { ISSUE_CATEGORY_LABELS } from '@/utils';
import { EmptyState } from '../ui';

interface CategoryBreakdownChartProps {
  issues: Issue[];
  isLoading?: boolean;
}

export function CategoryBreakdownChart({
  issues,
  isLoading = false,
}: CategoryBreakdownChartProps) {
  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-900/70" />;
  }

  const counts = issues.reduce<Record<string, number>>((acc, item) => {
    const label = ISSUE_CATEGORY_LABELS[item.category];
    acc[label] = (acc[label] ?? 0) + 1;
    return acc;
  }, {});

  const data = Object.entries(counts)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<PieChart className="h-5 w-5" />}
        title="No category distribution data"
        description="Departmental category volume from Supabase will populate this chart automatically."
        className="py-8"
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 6, right: 16, left: 20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
          <XAxis
            type="number"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="category"
            stroke="#94a3b8"
            fontSize={11}
            width={118}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0b1426',
              border: '1px solid rgba(45,212,191,0.25)',
              borderRadius: '0.75rem',
              fontSize: '12px',
              color: '#e2e8f0',
            }}
          />
          <Bar dataKey="count" name="Issues" fill="#14b8a6" radius={[0, 6, 6, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
