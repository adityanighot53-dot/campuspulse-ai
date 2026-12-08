import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { ResolutionTrendPoint } from '@/types';
import { EmptyState } from '../ui';

interface ResolutionTrendChartProps {
  data: ResolutionTrendPoint[];
  isLoading?: boolean;
}

export function ResolutionTrendChart({ data, isLoading = false }: ResolutionTrendChartProps) {
  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-xl bg-slate-900/70" />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp className="h-5 w-5" />}
        title="No resolution trend data"
        description="No complaints match the current date range, category, and department filters."
        className="py-10"
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="intelReportedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="intelResolvedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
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
              border: '1px solid rgba(34,211,238,0.28)',
              borderRadius: '0.75rem',
              fontSize: '12px',
              color: '#e2e8f0',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
          <Area
            type="monotone"
            dataKey="reported"
            name="Reported"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#intelReportedFill)"
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved"
            stroke="#14b8a6"
            strokeWidth={2}
            fill="url(#intelResolvedFill)"
          />
          <Area
            type="monotone"
            dataKey="criticalHigh"
            name="Critical / High"
            stroke="#f59e0b"
            strokeWidth={1.75}
            fill="transparent"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
