import type { IssuePriority, IssueStatus } from '@/types';
import { ISSUE_PRIORITY_LABELS, ISSUE_STATUS_LABELS } from '@/utils';
import { Badge } from '../ui';

export function IssueStatusBadge({ status }: { status: IssueStatus }) {
  const toneMap: Record<IssueStatus, 'neutral' | 'cyan' | 'teal' | 'amber' | 'emerald'> = {
    submitted: 'neutral',
    triaged: 'cyan',
    in_progress: 'amber',
    pending_verification: 'teal',
    resolved: 'emerald',
    closed: 'neutral',
  };

  return (
    <Badge tone={toneMap[status]} dot>
      {ISSUE_STATUS_LABELS[status]}
    </Badge>
  );
}

export function IssuePriorityBadge({ priority }: { priority: IssuePriority }) {
  const toneMap: Record<IssuePriority, 'neutral' | 'cyan' | 'amber' | 'rose'> = {
    low: 'neutral',
    medium: 'cyan',
    high: 'amber',
    critical: 'rose',
  };

  return <Badge tone={toneMap[priority]}>{ISSUE_PRIORITY_LABELS[priority]}</Badge>;
}
