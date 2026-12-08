import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Calendar,
  CheckCircle2,
  Clock,
  FilterX,
  Flame,
  MapPin,
  RefreshCw,
  TimerOff,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CategoryDistributionChart,
  DepartmentWorkloadChart,
  EmptyState,
  FrequentLocationsChart,
  IssuePriorityBadge,
  IssueStatusBadge,
  PageHeader,
  ResolutionTrendChart,
  SectionPanel,
  SkeletonRows,
  StatCard,
  SupabaseStatusBanner,
} from '@/components';
import { useAuth, useDepartments, useIssues } from '@/hooks';
import {
  computeCampusIntelligenceAnalytics,
  filterComplaintsForIntelligence,
} from '@/intelligence';
import type { DateRangePreset, IntelligenceFilters, IssueCategory } from '@/types';
import {
  formatDateTime,
  formatDurationHours,
  formatPercentage,
  ISSUE_CATEGORY_LABELS,
} from '@/utils';

const DEFAULT_FILTERS: IntelligenceFilters = {
  datePreset: '30d',
  startDate: '',
  endDate: '',
  category: 'all',
  departmentId: '',
};

export function CampusIntelligencePage() {
  const { user, isAdmin, isStaff } = useAuth();
  const [filters, setFilters] = useState<IntelligenceFilters>(DEFAULT_FILTERS);

  const {
    departments,
    isLoading: deptsLoading,
    error: deptsError,
    refetch: refetchDepts,
  } = useDepartments();

  const staffScopedDepartmentId =
    isStaff && !isAdmin ? (user?.department_id ?? undefined) : undefined;

  const {
    issues: rawComplaints,
    isLoading: issuesLoading,
    error: issuesError,
    isConfigured,
    refetch: refetchIssues,
  } = useIssues(
    staffScopedDepartmentId ? { departmentId: staffScopedDepartmentId } : undefined,
    true,
  );

  const isLoading = issuesLoading || deptsLoading;
  const combinedError = issuesError ?? deptsError;

  const effectiveFilters: IntelligenceFilters = useMemo(
    () => ({
      ...filters,
      departmentId: staffScopedDepartmentId ?? filters.departmentId,
    }),
    [filters, staffScopedDepartmentId],
  );

  const filteredComplaints = useMemo(
    () => filterComplaintsForIntelligence(rawComplaints, effectiveFilters),
    [rawComplaints, effectiveFilters],
  );

  const analytics = useMemo(
    () => computeCampusIntelligenceAnalytics(filteredComplaints, departments),
    [filteredComplaints, departments],
  );

  const hasActiveFilters =
    filters.datePreset !== '30d' ||
    filters.category !== 'all' ||
    (!staffScopedDepartmentId && filters.departmentId !== '');

  const handleRefreshAll = async () => {
    await Promise.all([refetchIssues(), refetchDepts()]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live Supabase Telemetry & Operations Analytics"
        title="Campus Intelligence"
        description="Real-time operational analytics, departmental workload, resolution velocity, location hotspots, and SLA overdue monitoring computed strictly from live Supabase records."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                icon={<FilterX className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Reset Filters
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleRefreshAll()}
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Sync Live Data
            </Button>
          </div>
        }
      />

      <SupabaseStatusBanner
        isConfigured={isConfigured}
        error={combinedError}
        contextLabel="Realtime Campus Intelligence"
      />

      {/* Interactive Filter Toolbar */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              Date Range
            </span>
            <select
              value={filters.datePreset}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  datePreset: e.target.value as DateRangePreset,
                }))
              }
              aria-label="Filter by date range"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-100 focus:border-teal-500/50 focus:outline-none"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="all">All Time</option>
              <option value="custom">Custom Range</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-slate-400">Category</span>
            <select
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  category: e.target.value as IssueCategory | 'all',
                }))
              }
              aria-label="Filter by category"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-100 focus:border-teal-500/50 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {(Object.keys(ISSUE_CATEGORY_LABELS) as IssueCategory[]).map((key) => (
                <option key={key} value={key}>
                  {ISSUE_CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-slate-400">Department</span>
            <select
              value={staffScopedDepartmentId ?? filters.departmentId}
              disabled={Boolean(staffScopedDepartmentId)}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, departmentId: e.target.value }))
              }
              aria-label="Filter by department"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-100 focus:border-teal-500/50 focus:outline-none disabled:opacity-60"
            >
              <option value="">All Departments</option>
              <option value="unassigned">Unassigned Only</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} — {dept.name}
                </option>
              ))}
            </select>
          </label>

          {filters.datePreset === 'custom' ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-400">From</span>
                <input
                  type="date"
                  value={filters.startDate ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-100 focus:border-teal-500/50 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-400">To</span>
                <input
                  type="date"
                  value={filters.endDate ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-100 focus:border-teal-500/50 focus:outline-none"
                />
              </label>
            </div>
          ) : (
            <div className="flex flex-col justify-end">
              <div className="flex h-9 items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 text-xs text-slate-400">
                <span>Matching records</span>
                <span className="font-mono font-semibold text-teal-300">
                  {analytics.summary.totalComplaints}
                </span>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Primary KPI Strip */}
      <section aria-label="Campus intelligence KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Complaints"
          value={analytics.summary.totalComplaints}
          hint="Live filtered Supabase records"
          icon={<Activity className="h-5 w-5" />}
          accent="cyan"
          isLoading={isLoading}
        />
        <StatCard
          label="Open Complaints"
          value={analytics.summary.openComplaints}
          hint={`${analytics.summary.overdueCount} currently overdue`}
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
          isLoading={isLoading}
        />
        <StatCard
          label="Resolved Complaints"
          value={analytics.summary.resolvedComplaints}
          hint={`Resolution rate: ${formatPercentage(analytics.summary.resolutionRatePercent)}`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="teal"
          isLoading={isLoading}
        />
        <StatCard
          label="Critical / High Priority"
          value={analytics.summary.criticalHighComplaints}
          hint={`${analytics.summary.activeCriticalHighComplaints} still open`}
          icon={<AlertOctagon className="h-5 w-5" />}
          accent="rose"
          isLoading={isLoading}
        />
      </section>

      {/* Charts Row 1: Resolution Trends & Category Distribution */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionPanel
          title="Resolution Trends"
          description="Daily reported, resolved, and critical/high-priority complaint volume"
        >
          <ResolutionTrendChart data={analytics.resolutionTrends} isLoading={isLoading} />
        </SectionPanel>

        <SectionPanel
          title="Category Distribution"
          description="Share of complaints across campus service categories"
        >
          <CategoryDistributionChart
            data={analytics.categoryDistribution}
            isLoading={isLoading}
          />
        </SectionPanel>
      </div>

      {/* Charts Row 2: Department Workload & Frequent Campus Locations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionPanel
          title="Department Workload"
          description="Open vs. resolved complaint load per assigned department"
        >
          <DepartmentWorkloadChart
            data={analytics.departmentWorkload}
            isLoading={isLoading}
          />
        </SectionPanel>

        <SectionPanel
          title="Frequently Reported Campus Locations"
          description="Buildings and zones ranked by total complaint volume"
        >
          <FrequentLocationsChart
            data={analytics.frequentLocations}
            isLoading={isLoading}
          />
        </SectionPanel>
      </div>

      {/* Location Hotspots & Overdue Complaints */}
      <div className="grid gap-6 lg:grid-cols-5">
        <SectionPanel
          title="Location Hotspot Breakdown"
          description="Top buildings with open count, people affected, and primary issue category"
          className="lg:col-span-2"
        >
          {isLoading ? (
            <SkeletonRows count={4} />
          ) : analytics.frequentLocations.length === 0 ? (
            <EmptyState
              icon={<MapPin className="h-5 w-5" />}
              title="No location hotspots"
              description="No campus buildings match the active filter selection."
              className="py-8"
            />
          ) : (
            <div className="space-y-2.5">
              {analytics.frequentLocations.slice(0, 6).map((loc) => (
                <div
                  key={loc.building}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium text-white">
                      <Flame className="h-3.5 w-3.5 shrink-0 text-teal-400" aria-hidden="true" />
                      <span className="truncate">{loc.building}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Top: {ISSUE_CATEGORY_LABELS[loc.topCategory]} ·{' '}
                      <span className="inline-flex items-center gap-1 font-mono text-slate-300">
                        <Users className="h-3 w-3 text-cyan-400" aria-hidden="true" />
                        {loc.peopleAffected}
                      </span>{' '}
                      affected
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={loc.criticalHighCount > 0 ? 'amber' : 'teal'}>
                      {loc.totalCount} total
                    </Badge>
                    <span className="font-mono text-[11px] text-slate-400">
                      {loc.openCount} open
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        <SectionPanel
          title="Overdue Complaints"
          description="Open complaints past their SLA target deadline"
          action={
            <Badge tone={analytics.summary.overdueCount > 0 ? 'rose' : 'teal'} dot>
              {analytics.summary.overdueCount} Overdue
            </Badge>
          }
          className="lg:col-span-3"
        >
          {isLoading ? (
            <SkeletonRows count={4} />
          ) : analytics.overdueComplaints.length === 0 ? (
            <EmptyState
              icon={<TimerOff className="h-5 w-5" />}
              title="No overdue complaints"
              description="All matching open complaints are currently within their target SLA window."
              className="py-8"
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800/80">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/80 bg-slate-900/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">Ticket</th>
                    <th className="px-3.5 py-2.5">Complaint & Department</th>
                    <th className="px-3.5 py-2.5">Severity</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Overdue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {analytics.overdueComplaints.map((item) => (
                    <tr key={item.complaint.id} className="hover:bg-slate-900/40">
                      <td className="px-3.5 py-3 font-mono text-xs text-cyan-300">
                        {item.complaint.ticket_code}
                      </td>
                      <td className="px-3.5 py-3">
                        <p className="font-medium text-white">{item.complaint.title}</p>
                        <p className="text-xs text-slate-400">
                          {item.complaint.location_building} · {item.departmentLabel}
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <IssuePriorityBadge priority={item.complaint.priority} />
                      </td>
                      <td className="px-3.5 py-3">
                        <IssueStatusBadge status={item.complaint.status} />
                      </td>
                      <td className="px-3.5 py-3">
                        <p className="font-mono text-xs font-semibold text-rose-300">
                          +{formatDurationHours(item.hoursOverdue)}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500">
                          Due {formatDateTime(item.dueAt)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionPanel>
      </div>
    </div>
  );
}
