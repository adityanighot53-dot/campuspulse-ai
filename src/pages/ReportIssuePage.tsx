import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  CopyCheck,
  MapPin,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  SectionPanel,
  SupabaseStatusBanner,
} from '@/components';
import { useAuth } from '@/hooks';
import { runSmartTriage } from '@/intelligence';
import { issuesService } from '@/services';
import type { Complaint, IssueCategory, IssuePriority } from '@/types';
import {
  APP_ROUTES,
  CAMPUS_BUILDINGS,
  ISSUE_CATEGORY_LABELS,
  ISSUE_PRIORITY_LABELS,
  validateIssueInput,
} from '@/utils';

export function ReportIssuePage() {
  const { user, isAuthenticated, isConfigured } = useAuth();
  const [existingComplaints, setExistingComplaints] = useState<Complaint[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isConfigured || !isAuthenticated) {
      setExistingComplaints([]);
      return;
    }
    void issuesService
      .listDuplicateCheckCandidates()
      .then(setExistingComplaints)
      .catch(() => setExistingComplaints([]));
  }, [isConfigured, isAuthenticated]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory>('other');
  const [severity, setSeverity] = useState<IssuePriority>('medium');
  const [peopleAffected, setPeopleAffected] = useState<string>('1');
  const [building, setBuilding] = useState<string>(CAMPUS_BUILDINGS[0]);
  const [locationDetail, setLocationDetail] = useState('');
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdTicketCode, setCreatedTicketCode] = useState<string | null>(null);

  const parsedAffectedCount = Number.parseInt(peopleAffected, 10);
  const triage = useMemo(
    () =>
      runSmartTriage(
        {
          title,
          description,
          userCategory: category,
          userSeverity: severity,
          locationBuilding: building,
          locationDetail,
          peopleAffected: Number.isNaN(parsedAffectedCount) ? 1 : parsedAffectedCount,
        },
        existingComplaints,
      ),
    [
      title,
      description,
      category,
      severity,
      building,
      locationDetail,
      parsedAffectedCount,
      existingComplaints,
    ],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    setCreatedTicketCode(null);

    const affectedCount = Number.parseInt(peopleAffected, 10);
    const resolvedCategory = category === 'other' ? triage.suggestedCategory : category;

    const validation = validateIssueInput({
      title,
      description,
      category: resolvedCategory,
      priority: severity,
      location_building: building,
      location_detail: locationDetail,
      people_affected: affectedCount,
    });

    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    if (triage.possibleDuplicates.length > 0 && !duplicateConfirmed) {
      setFieldErrors({
        duplicateConfirmation:
          'Human review required: please confirm you inspected the suggested duplicate complaints.',
      });
      return;
    }

    setFieldErrors({});

    if (!isConfigured || !user) {
      setSubmitError(
        !isConfigured
          ? 'Supabase environment variables are not configured yet.'
          : 'Please sign in first so your report can be attributed to your profile.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await issuesService.createIssue(
        {
          title,
          description,
          category: resolvedCategory,
          priority: severity,
          location_building: building,
          location_detail: locationDetail,
          people_affected: affectedCount,
          duplicate_review_confirmed: duplicateConfirmed,
          reviewed_duplicate_tickets: triage.possibleDuplicates.map((d) => d.ticketCode),
        },
        user.id,
        existingComplaints,
      );
      setCreatedTicketCode(created.ticket_code);
      setTitle('');
      setDescription('');
      setLocationDetail('');
      setPeopleAffected('1');
      setSeverity('medium');
      setCategory('other');
      setDuplicateConfirmed(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI-Assisted Intake & Triage"
        title="Report Campus Issue"
        description="Submit campus complaints with explainable rule- and similarity-based triage, safety escalation, and human-reviewed duplicate detection."
      />

      <SupabaseStatusBanner
        isConfigured={isConfigured}
        error={submitError}
        contextLabel="Complaint Intake Pipeline"
      />

      {triage.safetyPathway.triggered && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3.5 text-sm text-rose-100"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">
                Immediate Safety Review Pathway Activated
              </p>
              <p className="mt-0.5 text-xs text-rose-200">
                {triage.safetyPathway.escalationProtocol}
              </p>
              {triage.safetyPathway.matchedHazards.length > 0 && (
                <p className="mt-1 font-mono text-[11px] text-rose-300">
                  Hazard signals: {triage.safetyPathway.matchedHazards.join(', ')}
                </p>
              )}
            </div>
          </div>
          <Badge tone="rose" dot>
            Immediate Safety Review
          </Badge>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs sm:col-span-2">
                <span className="font-medium text-slate-300">Complaint Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setDuplicateConfirmed(false);
                  }}
                  placeholder="e.g., Water leak near 2nd-floor chemistry lab corridor"
                  className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                />
                {fieldErrors.title && (
                  <p className="text-xs text-rose-400">{fieldErrors.title}</p>
                )}
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">Campus Location</span>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <select
                    value={building}
                    onChange={(e) => {
                      setBuilding(e.target.value);
                      setDuplicateConfirmed(false);
                    }}
                    className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/75 pr-3 pl-9 text-sm text-white focus:border-cyan-500/50 focus:outline-none"
                  >
                    {CAMPUS_BUILDINGS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                {fieldErrors.location_building && (
                  <p className="text-xs text-rose-400">{fieldErrors.location_building}</p>
                )}
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">Floor / Room / Zone</span>
                <input
                  type="text"
                  value={locationDetail}
                  onChange={(e) => setLocationDetail(e.target.value)}
                  placeholder="Floor 2, Room 204B"
                  className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">Category</span>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as IssueCategory);
                    setDuplicateConfirmed(false);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-sm text-white focus:border-cyan-500/50 focus:outline-none"
                >
                  {(Object.keys(ISSUE_CATEGORY_LABELS) as IssueCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {ISSUE_CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5 text-xs">
                  <span className="font-medium text-slate-300">Severity</span>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as IssuePriority)}
                    className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-sm text-white focus:border-cyan-500/50 focus:outline-none"
                  >
                    {(Object.keys(ISSUE_PRIORITY_LABELS) as IssuePriority[]).map((key) => (
                      <option key={key} value={key}>
                        {ISSUE_PRIORITY_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5 text-xs">
                  <span className="font-medium text-slate-300">People Affected</span>
                  <div className="relative">
                    <Users
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      step={1}
                      value={peopleAffected}
                      onChange={(e) => setPeopleAffected(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/75 pr-3 pl-9 font-mono text-sm text-white focus:border-cyan-500/50 focus:outline-none"
                    />
                  </div>
                  {fieldErrors.people_affected && (
                    <p className="text-xs text-rose-400">{fieldErrors.people_affected}</p>
                  )}
                </label>
              </div>

              <label className="block space-y-1.5 text-xs sm:col-span-2">
                <span className="font-medium text-slate-300">Detailed Description</span>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setDuplicateConfirmed(false);
                  }}
                  placeholder="Describe the exact issue, safety impact, affected equipment, and how long it has been occurring..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                />
                {fieldErrors.description && (
                  <p className="text-xs text-rose-400">{fieldErrors.description}</p>
                )}
              </label>
            </div>

            {triage.possibleDuplicates.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-200">
                    <CopyCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    Suggested Duplicate Matches — Human Review Required
                  </p>
                  <Badge tone="amber">
                    {triage.possibleDuplicates.length} match
                    {triage.possibleDuplicates.length > 1 ? 'es' : ''}
                  </Badge>
                </div>

                <ul className="space-y-2">
                  {triage.possibleDuplicates.map((dup) => (
                    <li
                      key={dup.complaintId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-slate-950/70 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 font-mono text-cyan-300">{dup.ticketCode}</span>
                        <span className="font-medium text-white">{dup.title}</span>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          Status: {dup.status} · Text Jaccard:{' '}
                          {Math.round(dup.textSimilarity * 100)}%
                          {dup.locationMatched ? ' · Same Building' : ''}
                          {dup.categoryMatched ? ' · Same Category' : ''}
                        </p>
                      </div>
                      <Badge tone="amber">
                        {Math.round(dup.similarityScore * 100)}% match
                      </Badge>
                    </li>
                  ))}
                </ul>

                <label className="flex items-start gap-2.5 text-xs text-amber-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={duplicateConfirmed}
                    onChange={(e) => setDuplicateConfirmed(e.target.checked)}
                    className="mt-0.5 rounded border-amber-400 bg-slate-950 text-cyan-500"
                  />
                  <span>
                    I have reviewed the suggested duplicate complaint(s) above and confirm this is a
                    distinct report requiring submission.
                  </span>
                </label>

                {fieldErrors.duplicateConfirmation && (
                  <p className="text-xs text-rose-300">{fieldErrors.duplicateConfirmation}</p>
                )}
              </div>
            )}

            {createdTicketCode && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-500/30 bg-teal-500/10 p-3.5 text-xs text-teal-200"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
                  <span>
                    Complaint saved to Supabase with ticket{' '}
                    <strong className="font-mono text-white">{createdTicketCode}</strong>.
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(APP_ROUTES.MY_COMPLAINTS)}
                >
                  Track in My Complaints
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
              {!isAuthenticated ? (
                <p className="text-xs text-slate-400">
                  <Link to={APP_ROUTES.LOGIN} className="text-cyan-300 underline">
                    Sign in
                  </Link>{' '}
                  to persist complaints directly to Supabase.
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Submitting as <span className="text-slate-200">{user?.full_name}</span>
                </p>
              )}

              <Button
                type="submit"
                isLoading={submitting}
                icon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                Submit Complaint
              </Button>
            </div>
          </form>
        </Card>

        <SectionPanel
          title="AI-Assisted Intelligent Triage Engine"
          description="Deterministic rule-, keyword-, and Jaccard-similarity scoring"
          action={<Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />}
        >
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone={triage.reviewRequired ? 'amber' : 'teal'} dot>
                {triage.reviewRequired ? 'Human Review Required' : 'Auto-Triage Ready'}
              </Badge>
              <span className="font-mono text-[11px] text-slate-400">
                SLA: {triage.estimatedSlaHours}h
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <p className="text-xs text-slate-400">Suggested Category & Department</p>
              <p className="mt-1 font-medium text-white">
                {ISSUE_CATEGORY_LABELS[triage.suggestedCategory]}
              </p>
              <p className="mt-1 font-mono text-xs text-cyan-300">
                {triage.recommendedDepartment.code} · {triage.recommendedDepartment.name}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Priority Level</p>
                <p className="mt-1 font-mono text-sm font-semibold uppercase text-cyan-300">
                  {triage.priorityLevel}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Priority Score</p>
                <p className="mt-1 font-mono text-sm font-semibold text-teal-300">
                  {triage.priorityScore}/100
                </p>
              </div>
            </div>

            {severity !== triage.priorityLevel && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setSeverity(triage.priorityLevel)}
              >
                Apply Engine Severity ({ISSUE_PRIORITY_LABELS[triage.priorityLevel]})
              </Button>
            )}

            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs">
              <p className="font-semibold text-slate-200">Explainable Score Breakdown</p>
              <div className="flex justify-between text-slate-400">
                <span>Severity weight</span>
                <span className="font-mono text-white">
                  {triage.scoreBreakdown.severityPoints}/35
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Urgency signals</span>
                <span className="font-mono text-white">
                  {triage.scoreBreakdown.urgencyPoints}/25
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>People affected</span>
                <span className="font-mono text-white">
                  {triage.scoreBreakdown.peopleAffectedPoints}/20
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Academic / operational impact</span>
                <span className="font-mono text-white">
                  {triage.scoreBreakdown.operationalImpactPoints}/20
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs text-slate-300">
              <p className="mb-1 font-semibold text-slate-200">Reasoning Explanation</p>
              <p className="leading-relaxed text-slate-400">{triage.reasoningExplanation}</p>
            </div>

            {triage.reviewReasons.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-amber-500/25 bg-amber-500/8 p-3 text-xs text-amber-200">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  Review Triggers
                </p>
                <ul className="space-y-1 text-[11px] text-amber-100/90">
                  {triage.reviewReasons.map((reason) => (
                    <li key={reason}>• {reason}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                <BrainCircuit className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                Matched Rule Signals
              </p>
              {triage.matchedSignals.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Enter a title and description to inspect rule-based keyword signals.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {triage.matchedSignals.map((signal) => (
                    <Badge key={signal} tone="cyan">
                      {signal}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SectionPanel>
      </div>
    </div>
  );
}
