import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { CategoryTrendPoint } from '@/types';
import { EmptyState } from '../ui';

interface IssueTrendChartProps {
  data: CategoryTrendPoint[];
  isLoading?: boolean;
}

export function IssueTrendChart({ data, isLoading = false }: IssueTrendChartProps) {
  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-900/70" />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title="No issue telemetry yet"
        description="Once campus issues are persisted in Supabase, daily intake and resolution velocity will render here."
        className="py-8"
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="cpCyanFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="cpTealFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis
            dataKey="period"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0b1426',
              border: '1px solid rgba(34,211,238,0.25)',
              borderRadius: '0.75rem',
              fontSize: '12px',
              color: '#e2e8f0',
            }}
          />
          <Area
            type="monotone"
            dataKey="total"
            name="Reported"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#cpCyanFill)"
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved"
            stroke="#2dd4bf"
            strokeWidth={2}
            fill="url(#cpTealFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
