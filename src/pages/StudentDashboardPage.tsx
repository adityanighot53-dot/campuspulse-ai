import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Clock,
  FileWarning,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import {
  Button,
  ComplaintHistoryPanel,
  IssueTable,
  IssueTrendChart,
  PageHeader,
  SectionPanel,
  StatCard,
  SupabaseStatusBanner,
} from '@/components';
import { useAuth, useIssues } from '@/hooks';
import { buildTrendSeries } from '@/intelligence';
import type { Complaint } from '@/types';
import { APP_ROUTES, formatDurationHours } from '@/utils';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const { issues, stats, isLoading, error, isConfigured, refetch } = useIssues(
    user ? { reporterId: user.id } : undefined,
    true,
  );

  useEffect(() => {
    if (!selectedComplaint) return;
    const latest = issues.find((item) => item.id === selectedComplaint.id);
    if (latest) {
      setSelectedComplaint(latest);
    }
  }, [issues, selectedComplaint]);

  const trends = buildTrendSeries(issues);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student Workspace"
        title={user ? `Welcome back, ${user.full_name}` : 'Student Dashboard'}
        description="Track submitted campus complaints, live department triage progress, and resolution turnaround."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Refresh
            </Button>
            <Link to={APP_ROUTES.REPORT_ISSUE}>
              <Button size="sm" icon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}>
                Report New Issue
              </Button>
            </Link>
          </>
        }
      />

      <SupabaseStatusBanner
        isConfigured={isConfigured}
        error={error}
        contextLabel="Student Complaint Feed"
      />

      <section aria-label="Student complaint summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Complaints"
          value={stats.total}
          hint="Persisted in Supabase"
          icon={<Activity className="h-5 w-5" />}
          accent="cyan"
          isLoading={isLoading}
        />
        <StatCard
          label="Awaiting Triage"
          value={stats.open}
          hint="Submitted or triaged"
          icon={<FileWarning className="h-5 w-5" />}
          accent="amber"
          isLoading={isLoading}
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          hint="Assigned to campus teams"
          icon={<Clock className="h-5 w-5" />}
          accent="teal"
          isLoading={isLoading}
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          hint={`Avg resolution: ${formatDurationHours(stats.avgResolutionHours)}`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="cyan"
          isLoading={isLoading}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionPanel
          title="My Activity Velocity"
          description="Live daily intake vs. resolved complaints"
          className="lg:col-span-2"
        >
          <IssueTrendChart data={trends} isLoading={isLoading} />
        </SectionPanel>

        <SectionPanel
          title="Quick Actions"
          description="Direct student workflows"
        >
          <div className="space-y-3">
            <Link
              to={APP_ROUTES.REPORT_ISSUE}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 transition-colors hover:border-cyan-500/40"
            >
              <div>
                <p className="text-sm font-medium text-white">Submit Campus Complaint</p>
                <p className="text-xs text-slate-400">Enter location, severity & impact</p>
              </div>
              <PlusCircle className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            </Link>
            <Link
              to={APP_ROUTES.MY_COMPLAINTS}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 transition-colors hover:border-teal-500/40"
            >
              <div>
                <p className="text-sm font-medium text-white">Inspect My Complaints</p>
                <p className="text-xs text-slate-400">Filter & inspect status timelines</p>
              </div>
              <Activity className="h-4 w-4 text-teal-300" aria-hidden="true" />
            </Link>
          </div>
        </SectionPanel>
      </div>

      <SectionPanel
        title="Recent Submissions"
        description="Click any complaint row to inspect status progress and audit history"
        action={
          <Link to={APP_ROUTES.MY_COMPLAINTS} className="text-xs font-medium text-cyan-300 hover:text-cyan-200">
            View all →
          </Link>
        }
      >
        <IssueTable
          issues={issues.slice(0, 6)}
          isLoading={isLoading}
          selectedId={selectedComplaint?.id}
          onSelectIssue={setSelectedComplaint}
          emptyTitle="No campus complaints recorded yet"
          emptyDescription="Submit your first campus complaint to track live progress and department updates."
        />
      </SectionPanel>

      {selectedComplaint && (
        <ComplaintHistoryPanel
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  );
}
