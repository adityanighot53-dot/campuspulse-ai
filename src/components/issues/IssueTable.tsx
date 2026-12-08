import { Inbox, Users } from 'lucide-react';
import type { Complaint } from '@/types';
import { formatRelativeTime, ISSUE_CATEGORY_LABELS } from '@/utils';
import { EmptyState, SkeletonRows } from '../ui';
import { IssuePriorityBadge, IssueStatusBadge } from './IssueBadges';

interface IssueTableProps {
  issues: Complaint[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  selectedId?: string | null;
  onSelectIssue?: (issue: Complaint) => void;
}

export function IssueTable({
  issues,
  isLoading = false,
  emptyTitle = 'No complaints found',
  emptyDescription = 'Live records from Supabase will appear here once submitted.',
  selectedId,
  onSelectIssue,
}: IssueTableProps) {
  if (isLoading) {
    return <SkeletonRows count={4} />;
  }

  if (issues.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800/80">
      <table className="w-full min-w-[740px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-800/80 bg-slate-900/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <th scope="col" className="px-4 py-3">
              Ticket
            </th>
            <th scope="col" className="px-4 py-3">
              Complaint & Location
            </th>
            <th scope="col" className="px-4 py-3">
              Category
            </th>
            <th scope="col" className="px-4 py-3">
              Severity
            </th>
            <th scope="col" className="px-4 py-3">
              Impact
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {issues.map((issue) => {
            const isSelected = selectedId === issue.id;
            return (
              <tr
                key={issue.id}
                onClick={onSelectIssue ? () => onSelectIssue(issue) : undefined}
                className={
                  onSelectIssue
                    ? `cursor-pointer transition-colors ${
                        isSelected ? 'bg-cyan-500/10' : 'hover:bg-cyan-500/5'
                      }`
                    : 'transition-colors hover:bg-slate-900/40'
                }
              >
                <td className="px-4 py-3.5 font-mono text-xs font-medium text-cyan-300">
                  {issue.ticket_code}
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-medium text-slate-100">{issue.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {issue.location_building}
                    {issue.location_detail ? ` · ${issue.location_detail}` : ''}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-300">
                  {ISSUE_CATEGORY_LABELS[issue.category]}
                </td>
                <td className="px-4 py-3.5">
                  <IssuePriorityBadge priority={issue.priority} />
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    {issue.people_affected}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <IssueStatusBadge status={issue.status} />
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-400">
                  {formatRelativeTime(issue.updated_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
