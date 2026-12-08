import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, PlusCircle, RefreshCw, Search } from 'lucide-react';
import {
  Button,
  Card,
  ComplaintHistoryPanel,
  IssueTable,
  PageHeader,
  SupabaseStatusBanner,
} from '@/components';
import { useAuth, useIssues } from '@/hooks';
import type { Complaint, IssueCategory, IssuePriority, IssueStatus } from '@/types';
import {
  APP_ROUTES,
  ISSUE_CATEGORY_LABELS,
  ISSUE_PRIORITY_LABELS,
  ISSUE_STATUS_LABELS,
} from '@/utils';

export function MyComplaintsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState<IssueStatus | 'all'>('all');
  const [priority, setPriority] = useState<IssuePriority | 'all'>('all');
  const [category, setCategory] = useState<IssueCategory | 'all'>('all');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  const { issues, isLoading, error, isConfigured, refetch } = useIssues(
    {
      reporterId: user?.id,
      search,
      status,
      priority,
      category,
    },
    true,
  );

  useEffect(() => {
    if (!selectedComplaint) return;
    const latest = issues.find((item) => item.id === selectedComplaint.id);
    if (latest) {
      setSelectedComplaint(latest);
    }
  }, [issues, selectedComplaint]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Complaint Ledger"
        title="My Complaints"
        description="Search, filter, and inspect the audit timeline for every campus issue you have reported."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Sync
            </Button>
            <Link to={APP_ROUTES.REPORT_ISSUE}>
              <Button size="sm" icon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}>
                New Complaint
              </Button>
            </Link>
          </>
        }
      />

      <SupabaseStatusBanner
        isConfigured={isConfigured}
        error={error}
        contextLabel="Complaints Query"
      />

      <Card>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              aria-label="Filter complaints by keyword"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950/75 pr-3 pl-9 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as IssueStatus | 'all')}
            aria-label="Filter by status"
            className="h-9 rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-sm text-slate-200 focus:border-cyan-500/50 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {(Object.keys(ISSUE_STATUS_LABELS) as IssueStatus[]).map((key) => (
              <option key={key} value={key}>
                {ISSUE_STATUS_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as IssuePriority | 'all')}
            aria-label="Filter by priority"
            className="h-9 rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-sm text-slate-200 focus:border-cyan-500/50 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            {(Object.keys(ISSUE_PRIORITY_LABELS) as IssuePriority[]).map((key) => (
              <option key={key} value={key}>
                {ISSUE_PRIORITY_LABELS[key]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IssueCategory | 'all')}
              aria-label="Filter by category"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-sm text-slate-200 focus:border-cyan-500/50 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {(Object.keys(ISSUE_CATEGORY_LABELS) as IssueCategory[]).map((key) => (
                <option key={key} value={key}>
                  {ISSUE_CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <IssueTable
          issues={issues}
          isLoading={isLoading}
          selectedId={selectedComplaint?.id}
          onSelectIssue={setSelectedComplaint}
          emptyTitle="No matching complaints"
          emptyDescription="Adjust your filters or submit a new campus issue to populate your Supabase complaint history."
        />
      </Card>

      {selectedComplaint && (
        <ComplaintHistoryPanel
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  );
}
