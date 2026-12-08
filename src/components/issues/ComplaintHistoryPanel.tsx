import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Lock,
  MessageSquare,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useAuth, useDepartments } from '@/hooks';
import { issuesService } from '@/services';
import type { Complaint, ComplaintUpdate, IssueStatus } from '@/types';
import { cn, formatDateTime, ISSUE_CATEGORY_LABELS, ISSUE_STATUS_LABELS } from '@/utils';
import { Badge, Button, Card, SkeletonRows } from '../ui';
import { IssuePriorityBadge, IssueStatusBadge } from './IssueBadges';

interface ComplaintHistoryPanelProps {
  complaint: Complaint | null;
  onClose: () => void;
}

const LIFECYCLE_STEPS: IssueStatus[] = [
  'submitted',
  'triaged',
  'in_progress',
  'pending_verification',
  'resolved',
];

export function ComplaintHistoryPanel({ complaint, onClose }: ComplaintHistoryPanelProps) {
  const { user, isAdmin, isStaff } = useAuth();
  const { departments } = useDepartments();
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadUpdates = useCallback(async () => {
    if (!complaint) return;
    setIsLoading(true);
    setError(null);
    try {
      const rows = await issuesService.listComplaintUpdates(complaint.id);
      setUpdates(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaint history.');
    } finally {
      setIsLoading(false);
    }
  }, [complaint]);

  useEffect(() => {
    setSuccessNotice(null);
    void loadUpdates();
  }, [loadUpdates]);

  if (!complaint) return null;

  const canPostInternal = isAdmin || isStaff;
  const assignedDept = departments.find((d) => d.id === complaint.assigned_department_id);
  const normalizedStatus = complaint.status === 'closed' ? 'resolved' : complaint.status;
  const currentStepIndex = LIFECYCLE_STEPS.indexOf(normalizedStatus);

  const handlePostUpdate = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !body.trim()) return;
    setSubmitting(true);
    setError(null);
    setSuccessNotice(null);
    try {
      await issuesService.addComplaintUpdate({
        complaintId: complaint.id,
        authorId: user.id,
        body,
        isInternal: canPostInternal ? isInternal : false,
      });
      setBody('');
      setIsInternal(false);
      setSuccessNotice('Update recorded in Supabase complaint history.');
      await loadUpdates();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post update.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="space-y-5 border-cyan-500/30">
      <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-cyan-300">
              {complaint.ticket_code}
            </span>
            <IssueStatusBadge status={complaint.status} />
            <IssuePriorityBadge priority={complaint.priority} />
            <Badge tone="neutral">{ISSUE_CATEGORY_LABELS[complaint.category]}</Badge>
          </div>
          <h3 className="mt-2 text-base font-semibold text-white">{complaint.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>
              {complaint.location_building}
              {complaint.location_detail ? ` · ${complaint.location_detail}` : ''}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-slate-300">
              <Users className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              {complaint.people_affected} affected
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Building2 className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              {assignedDept ? `${assignedDept.name} (${assignedDept.code})` : 'Pending Department Assignment'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close complaint history"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-cyan-500/40 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Status progress tracker */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Resolution Lifecycle Progress
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {LIFECYCLE_STEPS.map((step, index) => {
            const reached = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            return (
              <div
                key={step}
                className={cn(
                  'rounded-lg border px-2.5 py-2 text-xs transition-colors',
                  isCurrent
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : reached
                      ? 'border-teal-500/30 bg-teal-500/10 text-teal-300'
                      : 'border-slate-800 bg-slate-900/50 text-slate-500',
                )}
              >
                <p className="font-mono text-[10px] opacity-75">0{index + 1}</p>
                <p className="mt-0.5 truncate font-medium">
                  {step === 'resolved' && complaint.status === 'closed'
                    ? 'Closed'
                    : ISSUE_STATUS_LABELS[step]}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <p className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 text-sm text-slate-300">
        {complaint.description}
      </p>

      {complaint.resolution_notes && (
        <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3.5 text-sm text-teal-100">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-300">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Resolution Notes
          </p>
          <p>{complaint.resolution_notes}</p>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <MessageSquare className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Complaint Audit Timeline
          </p>
          <span className="font-mono text-[11px] text-slate-500">
            {updates.length} {updates.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        {successNotice && (
          <div role="status" className="rounded-xl border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-xs text-teal-200">
            {successNotice}
          </div>
        )}

        {isLoading ? (
          <SkeletonRows count={2} />
        ) : updates.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 px-4 py-6 text-center text-xs text-slate-400">
            No complaint updates recorded yet.
          </p>
        ) : (
          <ol className="space-y-2.5">
            {updates.map((entry) => (
              <li
                key={entry.id}
                className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {entry.new_status && (
                      <Badge tone="cyan">
                        Status → {ISSUE_STATUS_LABELS[entry.new_status] ?? entry.new_status}
                      </Badge>
                    )}
                    {entry.is_internal && (
                      <Badge tone="amber">
                        <Lock className="h-3 w-3" aria-hidden="true" /> Internal Staff Note
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {formatDateTime(entry.created_at)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-200">{entry.body}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      <form onSubmit={handlePostUpdate} className="space-y-3 border-t border-slate-800/80 pt-3.5">
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a follow-up comment or status inquiry..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {canPostInternal ? (
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-cyan-500"
              />
              Internal staff/admin note (hidden from student)
            </label>
          ) : (
            <span className="text-xs text-slate-500">Visible to assigned department & admins</span>
          )}
          <Button
            type="submit"
            size="sm"
            isLoading={submitting}
            disabled={!body.trim()}
            icon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Post Update
          </Button>
        </div>
      </form>
    </Card>
  );
}
