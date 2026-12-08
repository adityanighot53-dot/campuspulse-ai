import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Building2 } from 'lucide-react';
import type { DepartmentWorkloadPoint } from '@/types';
import { EmptyState } from '../ui';

interface DepartmentWorkloadChartProps {
  data: DepartmentWorkloadPoint[];
  isLoading?: boolean;
}

export function DepartmentWorkloadChart({
  data,
  isLoading = false,
}: DepartmentWorkloadChartProps) {
  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-xl bg-slate-900/70" />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<Building2 className="h-5 w-5" />}
        title="No department workload data"
        description="Assigned open and resolved complaints per department will render here."
        className="py-10"
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis
            dataKey="code"
            stroke="#94a3b8"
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
          <Bar
            dataKey="open"
            name="Open"
            stackId="workload"
            fill="#22d3ee"
            radius={[0, 0, 0, 0]}
            barSize={26}
          />
          <Bar
            dataKey="resolved"
            name="Resolved"
            stackId="workload"
            fill="#14b8a6"
            radius={[6, 6, 0, 0]}
            barSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
