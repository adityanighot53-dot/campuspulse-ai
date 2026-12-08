import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MapPin } from 'lucide-react';
import type { FrequentLocationPoint } from '@/types';
import { EmptyState } from '../ui';

interface FrequentLocationsChartProps {
  data: FrequentLocationPoint[];
  isLoading?: boolean;
}

export function FrequentLocationsChart({
  data,
  isLoading = false,
}: FrequentLocationsChartProps) {
  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-xl bg-slate-900/70" />;
  }

  const topLocations = data.slice(0, 6);

  if (topLocations.length === 0) {
    return (
      <EmptyState
        icon={<MapPin className="h-5 w-5" />}
        title="No location hotspot data"
        description="Building and zone frequencies will update automatically as complaints are logged."
        className="py-10"
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={topLocations}
          layout="vertical"
          margin={{ top: 6, right: 16, left: 16, bottom: 0 }}
        >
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
            dataKey="building"
            stroke="#94a3b8"
            fontSize={11}
            width={138}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0b1426',
              border: '1px solid rgba(20,184,166,0.28)',
              borderRadius: '0.75rem',
              fontSize: '12px',
              color: '#e2e8f0',
            }}
          />
          <Bar
            dataKey="totalCount"
            name="Total Reports"
            fill="#06b6d4"
            radius={[0, 6, 6, 0]}
            barSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
