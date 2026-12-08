import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertOctagon,
  Building2,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CategoryBreakdownChart,
  ComplaintHistoryPanel,
  EmptyState,
  IssuePriorityBadge,
  IssueStatusBadge,
  IssueTrendChart,
  PageHeader,
  SectionPanel,
  SkeletonRows,
  StatCard,
  SupabaseStatusBanner,
} from '@/components';
import { useAuth, useDepartments, useIssues } from '@/hooks';
import { buildTrendSeries } from '@/intelligence';
import { issuesService } from '@/services';
import type { Complaint, IssueCategory, IssuePriority, IssueStatus } from '@/types';
import {
  formatDurationHours,
  formatPercentage,
  formatRelativeTime,
  ISSUE_CATEGORY_LABELS,
  ISSUE_PRIORITY_LABELS,
  ISSUE_STATUS_LABELS,
} from '@/utils';

export function AdminDashboardPage() {
  const { user, isAdmin, isStaff } = useAuth();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<IssuePriority | 'all'>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('');

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [activeComplaint, setActiveComplaint] = useState<Complaint | null>(null);
  const [resolutionNotesDraft, setResolutionNotesDraft] = useState('');
  const [progressNoteDraft, setProgressNoteDraft] = useState('');
  const [workspaceSaving, setWorkspaceSaving] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const { departments } = useDepartments();
  const scopedDepartmentId =
    isStaff && !isAdmin ? (user?.department_id ?? undefined) : departmentFilter || undefined;

  const staffDepartment = departments.find((d) => d.id === user?.department_id);

  const { issues, stats, isLoading, error, isConfigured, refetch } = useIssues(
    {
      search,
      status: statusFilter,
      category: categoryFilter,
      priority: priorityFilter,
      departmentId: scopedDepartmentId,
    },
    true,
  );

  useEffect(() => {
    if (!activeComplaint) return;
    const latest = issues.find((item) => item.id === activeComplaint.id);
    if (latest) {
      setActiveComplaint(latest);
    }
  }, [issues, activeComplaint]);

  const openComplaintWorkspace = (complaint: Complaint) => {
    setActiveComplaint(complaint);
    setResolutionNotesDraft(complaint.resolution_notes ?? '');
    setProgressNoteDraft('');
    setWorkspaceError(null);
  };

  const trends = buildTrendSeries(issues);

  const handleStatusChange = async (complaint: Complaint, nextStatus: IssueStatus) => {
    if (!user) return;
    setUpdatingId(complaint.id);
    setActionError(null);
    setSuccessMessage(null);
    try {
      await issuesService.updateIssue(
        complaint.id,
        { status: nextStatus },
        {
          authorId: user.id,
          previousStatus: complaint.status,
          note: `Status updated from ${ISSUE_STATUS_LABELS[complaint.status]} to ${ISSUE_STATUS_LABELS[nextStatus]}`,
        },
      );
      setSuccessMessage(
        `${complaint.ticket_code} status updated to ${ISSUE_STATUS_LABELS[nextStatus]}.`,
      );
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update complaint status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDepartmentChange = async (complaint: Complaint, nextDeptId: string) => {
    if (!user || !isAdmin) return;
    setUpdatingId(complaint.id);
    setActionError(null);
    setSuccessMessage(null);
    try {
      const targetDept = departments.find((d) => d.id === nextDeptId);
      const nextStatus: IssueStatus | undefined =
        nextDeptId && complaint.status === 'submitted' ? 'triaged' : undefined;

      await issuesService.updateIssue(
        complaint.id,
        {
          assigned_department_id: nextDeptId || null,
          ...(nextStatus ? { status: nextStatus } : {}),
        },
        {
          authorId: user.id,
          previousStatus: complaint.status,
          note: targetDept
            ? `Assigned to ${targetDept.name} (${targetDept.code})`
            : 'Department assignment cleared',
        },
      );
      setSuccessMessage(
        targetDept
          ? `${complaint.ticket_code} assigned to ${targetDept.name}.`
          : `${complaint.ticket_code} department assignment cleared.`,
      );
      await refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to reassign department.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveResolutionWorkspace = async (
    event: FormEvent,
    markResolved: boolean,
  ) => {
    event.preventDefault();
    if (!user || !activeComplaint) return;

    const trimmedResolution = resolutionNotesDraft.trim();
    const trimmedProgress = progressNoteDraft.trim();

    if (markResolved && trimmedResolution.length < 10) {
      setWorkspaceError(
        'Please enter clear resolution notes (at least 10 characters) before marking resolved.',
      );
      return;
    }

    if (!markResolved && !trimmedResolution && !trimmedProgress) {
      setWorkspaceError('Enter resolution notes or a progress update before saving.');
      return;
    }

    setWorkspaceSaving(true);
    setWorkspaceError(null);
    setActionError(null);
    setSuccessMessage(null);

    try {
      const nextStatus: IssueStatus | undefined = markResolved
        ? 'resolved'
        : activeComplaint.status === 'submitted' || activeComplaint.status === 'triaged'
          ? 'in_progress'
          : undefined;

      await issuesService.updateIssue(
        activeComplaint.id,
        {
          ...(nextStatus ? { status: nextStatus } : {}),
          ...(trimmedResolution ? { resolution_notes: trimmedResolution } : {}),
        },
        {
          authorId: user.id,
          previousStatus: activeComplaint.status,
          note: markResolved
            ? `Marked resolved: ${trimmedResolution}`
            : trimmedProgress || `Updated resolution notes: ${trimmedResolution}`,
        },
      );

      setProgressNoteDraft('');
      setSuccessMessage(
        markResolved
          ? `${activeComplaint.ticket_code} marked as Resolved with resolution notes saved.`
          : `Saved progress/resolution notes for ${activeComplaint.ticket_code}.`,
      );
      await refetch();
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Unable to persist resolution update.',
      );
    } finally {
      setWorkspaceSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isStaff && !isAdmin ? 'Department Staff Workspace' : 'Administrator Command'}
        title={isStaff && !isAdmin ? 'Department Operations' : 'Admin Dashboard'}
        description={
          isStaff && !isAdmin
            ? 'Manage complaints assigned to your department, post progress updates, and mark issues resolved.'
            : 'Filter campus complaints, assign departments, update workflow statuses, and record official resolution notes.'
        }
        actions={
          <div className="flex items-center gap-2">
            {isStaff && staffDepartment && (
              <Badge tone="cyan" dot>
                {staffDepartment.code} · {staffDepartment.name}
              </Badge>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Refresh Queue
            </Button>
          </div>
        }
      />

      <SupabaseStatusBanner
        isConfigured={isConfigured}
        error={actionError ?? error}
        contextLabel={isStaff && !isAdmin ? 'Departmental Queue' : 'Campus Operations Queue'}
      />

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-teal-500/30 bg-teal-500/10 px-4 py-3 text-xs text-teal-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-teal-300 underline hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {isStaff && !user?.department_id && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Your staff profile does not have a <code className="font-mono">department_id</code>{' '}
          assigned yet. An administrator must assign your department in{' '}
          <code className="font-mono">public.profiles</code> before departmental complaints become visible.
        </div>
      )}

      <section aria-label="Operations KPI summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Queue"
          value={stats.open + stats.inProgress}
          hint={`${stats.total} visible complaints`}
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="cyan"
          isLoading={isLoading}
        />
        <StatCard
          label="Critical Open"
          value={stats.critical}
          hint="Immediate dispatch priority"
          icon={<AlertOctagon className="h-5 w-5" />}
          accent="rose"
          isLoading={isLoading}
        />
        <StatCard
          label="SLA Compliance"
          value={formatPercentage(stats.slaComplianceRate)}
          hint="Resolved within target window"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="teal"
          isLoading={isLoading}
        />
        <StatCard
          label="Mean Time to Resolve"
          value={formatDurationHours(stats.avgResolutionHours)}
          hint={`${departments.length} active departments`}
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
          isLoading={isLoading}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionPanel
          title="Intake & Resolution Velocity"
          description="Aggregated from RLS-permitted Supabase complaints"
        >
          <IssueTrendChart data={trends} isLoading={isLoading} />
        </SectionPanel>

        <SectionPanel
          title="Category Volume"
          description="Top complaint categories across campus buildings"
        >
          <CategoryBreakdownChart issues={issues} isLoading={isLoading} />
        </SectionPanel>
      </div>

      <SectionPanel
        title="Complaint Triage & Resolution Queue"
        description="Filter by status, category, and priority; assign departments and update resolution progress"
      >
        {/* Multi-criteria Filter Bar */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket or building..."
              aria-label="Search queue"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950/75 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as IssueStatus | 'all')}
            aria-label="Filter queue by status"
            className="h-9 rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-200 focus:border-cyan-500/50 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {(Object.keys(ISSUE_STATUS_LABELS) as IssueStatus[]).map((key) => (
              <option key={key} value={key}>
                {ISSUE_STATUS_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | 'all')}
            aria-label="Filter queue by category"
            className="h-9 rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-200 focus:border-cyan-500/50 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {(Object.keys(ISSUE_CATEGORY_LABELS) as IssueCategory[]).map((key) => (
              <option key={key} value={key}>
                {ISSUE_CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as IssuePriority | 'all')}
            aria-label="Filter queue by priority"
            className="h-9 rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-200 focus:border-cyan-500/50 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            {(Object.keys(ISSUE_PRIORITY_LABELS) as IssuePriority[]).map((key) => (
              <option key={key} value={key}>
                {ISSUE_PRIORITY_LABELS[key]}
              </option>
            ))}
          </select>

          {isAdmin ? (
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
              className="h-9 rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-200 focus:border-cyan-500/50 focus:outline-none"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
          ) : (
            <div className="flex h-9 items-center rounded-xl border border-slate-800 bg-slate-950/60 px-3 text-xs text-slate-400">
              Dept Scope: {staffDepartment?.code ?? 'Unassigned'}
            </div>
          )}
        </div>

        {isLoading ? (
          <SkeletonRows count={4} />
        ) : issues.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-5 w-5" />}
            title="No complaints match current filters"
            description="No active or historical complaints in your authorized scope match these filters."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full min-w-[880px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 bg-slate-900/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Summary & Location</th>
                  <th className="px-4 py-3">Priority / Impact</th>
                  <th className="px-4 py-3">Status</th>
                  {isAdmin && <th className="px-4 py-3">Department</th>}
                  <th className="px-4 py-3">Workflow & Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {issues.map((complaint) => {
                  const isActive = activeComplaint?.id === complaint.id;
                  return (
                    <tr
                      key={complaint.id}
                      className={isActive ? 'bg-cyan-500/8' : 'hover:bg-slate-900/40'}
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-cyan-300">
                        {complaint.ticket_code}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-white">{complaint.title}</p>
                        <p className="text-xs text-slate-400">
                          {ISSUE_CATEGORY_LABELS[complaint.category]} · {complaint.location_building} ·{' '}
                          {formatRelativeTime(complaint.created_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <IssuePriorityBadge priority={complaint.priority} />
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400">
                            <Users className="h-3 w-3 text-cyan-400" aria-hidden="true" />
                            {complaint.people_affected}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <IssueStatusBadge status={complaint.status} />
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3.5">
                          <select
                            value={complaint.assigned_department_id ?? ''}
                            disabled={updatingId === complaint.id}
                            onChange={(e) => void handleDepartmentChange(complaint, e.target.value)}
                            aria-label={`Assign department for ${complaint.ticket_code}`}
                            className="h-8 rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100 focus:border-cyan-500/50 focus:outline-none disabled:opacity-50"
                          >
                            <option value="">Unassigned</option>
                            {departments.map((dept) => (
                              <option key={dept.id} value={dept.id}>
                                {dept.code} — {dept.name}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <select
                            value={complaint.status}
                            disabled={updatingId === complaint.id}
                            onChange={(e) =>
                              void handleStatusChange(complaint, e.target.value as IssueStatus)
                            }
                            aria-label={`Update status for ${complaint.ticket_code}`}
                            className="h-8 rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100 focus:border-cyan-500/50 focus:outline-none disabled:opacity-50"
                          >
                            {(Object.keys(ISSUE_STATUS_LABELS) as IssueStatus[]).map((key) => (
                              <option key={key} value={key}>
                                {ISSUE_STATUS_LABELS[key]}
                              </option>
                            ))}
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant={isActive ? 'primary' : 'outline'}
                            onClick={() => openComplaintWorkspace(complaint)}
                            icon={<Wrench className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            Manage
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionPanel>

      {activeComplaint && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4 border-teal-500/30">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <Badge tone="teal">Progress & Resolution Controls</Badge>
                <h3 className="mt-2 text-base font-semibold text-white">
                  {activeComplaint.ticket_code} — {activeComplaint.title}
                </h3>
              </div>
              <Badge tone="cyan">
                {ISSUE_STATUS_LABELS[activeComplaint.status]}
              </Badge>
            </div>

            <form
              onSubmit={(e) => void handleSaveResolutionWorkspace(e, false)}
              className="space-y-4"
            >
              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">
                  Progress Update Note (appends to audit timeline)
                </span>
                <textarea
                  rows={2}
                  value={progressNoteDraft}
                  onChange={(e) => setProgressNoteDraft(e.target.value)}
                  placeholder="e.g., Technician dispatched to inspect valve pressure..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">
                  Official Resolution Notes (persisted on complaint & visible on resolution)
                </span>
                <textarea
                  rows={3}
                  value={resolutionNotesDraft}
                  onChange={(e) => setResolutionNotesDraft(e.target.value)}
                  placeholder="Describe the root cause, corrective action taken, and verification details..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                />
              </label>

              {workspaceError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                >
                  {workspaceError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  isLoading={workspaceSaving}
                  icon={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Save Progress & Notes
                </Button>
                <Button
                  type="button"
                  size="sm"
                  isLoading={workspaceSaving}
                  onClick={(e) => void handleSaveResolutionWorkspace(e, true)}
                  icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Mark Issue Resolved
                </Button>
              </div>
            </form>
          </Card>

          <ComplaintHistoryPanel
            complaint={activeComplaint}
            onClose={() => setActiveComplaint(null)}
          />
        </div>
      )}
    </div>
  );
}
