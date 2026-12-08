import { runSmartTriage } from '@/intelligence';
import type {
  Complaint,
  ComplaintUpdate,
  CreateComplaintUpdateInput,
  CreateIssueInput,
  Database,
  IssueFilters,
  IssueStatsSummary,
  UpdateIssueInput,
} from '@/types';
import { requireSupabaseClient, supabase } from './supabaseClient';

export function calculateIssueStats(complaints: Complaint[]): IssueStatsSummary {
  const total = complaints.length;
  const open = complaints.filter(
    (item) => item.status === 'submitted' || item.status === 'triaged',
  ).length;
  const inProgress = complaints.filter(
    (item) => item.status === 'in_progress' || item.status === 'pending_verification',
  ).length;
  const resolvedItems = complaints.filter(
    (item) => item.status === 'resolved' || item.status === 'closed',
  );
  const resolved = resolvedItems.length;
  const critical = complaints.filter(
    (item) =>
      item.priority === 'critical' && item.status !== 'resolved' && item.status !== 'closed',
  ).length;

  const resolutionHours = resolvedItems
    .filter((item) => item.resolved_at)
    .map((item) => {
      const start = new Date(item.created_at).getTime();
      const end = new Date(item.resolved_at as string).getTime();
      return Math.max(0, (end - start) / (3600 * 1000));
    });

  const avgResolutionHours =
    resolutionHours.length > 0
      ? Number(
          (
            resolutionHours.reduce((sum, hours) => sum + hours, 0) / resolutionHours.length
          ).toFixed(1),
        )
      : null;

  const slaEligible = resolvedItems.filter((item) => item.sla_due_at && item.resolved_at);
  const slaMet = slaEligible.filter(
    (item) =>
      new Date(item.resolved_at as string).getTime() <=
      new Date(item.sla_due_at as string).getTime(),
  ).length;
  const slaComplianceRate =
    slaEligible.length > 0 ? Math.round((slaMet / slaEligible.length) * 100) : null;

  return {
    total,
    open,
    inProgress,
    resolved,
    critical,
    avgResolutionHours,
    slaComplianceRate,
  };
}

export const issuesService = {
  async listIssues(filters?: IssueFilters): Promise<Complaint[]> {
    if (!supabase) return [];

    let query = supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    if (filters?.priority && filters.priority !== 'all') {
      query = query.eq('priority', filters.priority);
    }
    if (filters?.category && filters.category !== 'all') {
      query = query.eq('category', filters.category);
    }
    if (filters?.reporterId) {
      query = query.eq('reporter_id', filters.reporterId);
    }
    if (filters?.departmentId) {
      query = query.eq('assigned_department_id', filters.departmentId);
    }
    if (filters?.search?.trim()) {
      const term = filters.search.trim();
      query = query.or(
        `title.ilike.%${term}%,description.ilike.%${term}%,ticket_code.ilike.%${term}%,location_building.ilike.%${term}%`,
      );
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as Complaint[];
  },

  async listDuplicateCheckCandidates(): Promise<Complaint[]> {
    if (!supabase) return [];

    const { data, error } = await supabase.rpc('list_duplicate_check_candidates');
    if (error || !data) {
      return this.listIssues();
    }

    return data.map((row) => ({
      id: row.id,
      ticket_code: row.ticket_code,
      title: row.title,
      description: '',
      category: row.category,
      priority: 'medium',
      status: row.status,
      reporter_id: '',
      assigned_department_id: null,
      assigned_to_id: null,
      location_building: row.location_building,
      location_detail: row.location_detail,
      people_affected: 1,
      resolution_notes: null,
      attachment_urls: [],
      ai_confidence: null,
      ai_priority_score: null,
      ai_summary: null,
      sla_due_at: null,
      resolved_at: null,
      created_at: row.created_at,
      updated_at: row.created_at,
    }));
  },

  async createIssue(
    input: CreateIssueInput,
    reporterId: string,
    existingComplaints: Complaint[] = [],
  ): Promise<Complaint> {
    const client = requireSupabaseClient();
    const triage = runSmartTriage(
      {
        title: input.title,
        description: input.description,
        userCategory: input.category,
        userSeverity: input.priority,
        locationBuilding: input.location_building,
        locationDetail: input.location_detail,
        peopleAffected: input.people_affected,
      },
      existingComplaints,
    );
    const slaDue = new Date(Date.now() + triage.estimatedSlaHours * 3600 * 1000).toISOString();

    let resolvedDeptId = input.assigned_department_id ?? null;
    if (!resolvedDeptId) {
      const { data: dept } = await client
        .from('departments')
        .select('id')
        .eq('code', triage.recommendedDepartment.code)
        .maybeSingle();
      resolvedDeptId = dept?.id ?? null;
    }

    const reviewTag = triage.reviewRequired ? ' [Review Required]' : '';
    const safetyTag = triage.safetyPathway.triggered ? ' [Immediate Safety Pathway]' : '';

    const { data, error } = await client
      .from('complaints')
      .insert({
        title: input.title.trim(),
        description: input.description.trim(),
        category: triage.suggestedCategory,
        priority: input.priority,
        status: 'submitted',
        reporter_id: reporterId,
        assigned_department_id: resolvedDeptId,
        location_building: input.location_building.trim(),
        location_detail: input.location_detail?.trim() || null,
        people_affected: input.people_affected,
        attachment_urls: input.attachment_urls ?? [],
        ai_confidence: triage.confidence,
        ai_priority_score: triage.priorityScore,
        ai_summary: `${triage.engineLabel}: ${triage.reasoningExplanation}${safetyTag}${reviewTag}`,
        sla_due_at: slaDue,
      })
      .select('*')
      .single();

    if (error) throw error;
    const created = data as Complaint;

    const duplicateNote =
      input.duplicate_review_confirmed && input.reviewed_duplicate_tickets?.length
        ? ` Reporter confirmed distinct from suggested duplicate(s): ${input.reviewed_duplicate_tickets.join(', ')}.`
        : '';

    await client.from('complaint_updates').insert({
      complaint_id: created.id,
      author_id: reporterId,
      previous_status: null,
      new_status: 'submitted',
      body: `Complaint submitted (${created.people_affected} affected at ${created.location_building}).${safetyTag}${duplicateNote}`,
      is_internal: false,
    });

    return created;
  },

  async updateIssue(
    complaintId: string,
    updates: UpdateIssueInput,
    auditContext?: {
      authorId: string;
      previousStatus?: Complaint['status'];
      note?: string;
      isInternal?: boolean;
    },
  ): Promise<Complaint> {
    const client = requireSupabaseClient();
    const payload: Database['public']['Tables']['complaints']['Update'] = { ...updates };
    if (updates.status === 'resolved' || updates.status === 'closed') {
      payload.resolved_at = new Date().toISOString();
    } else if (updates.status) {
      payload.resolved_at = null;
    }

    const { data, error } = await client
      .from('complaints')
      .update(payload)
      .eq('id', complaintId)
      .select('*')
      .single();

    if (error) throw error;

    if (
      auditContext?.authorId &&
      (updates.status || updates.assigned_department_id !== undefined || updates.resolution_notes || auditContext.note)
    ) {
      const fallbackMessage = updates.resolution_notes?.trim()
        ? `Resolution notes added: ${updates.resolution_notes.trim()}`
        : updates.status
          ? `Status updated to ${updates.status}`
          : 'Complaint assignment updated';

      const { error: auditError } = await client.from('complaint_updates').insert({
        complaint_id: complaintId,
        author_id: auditContext.authorId,
        previous_status: auditContext.previousStatus ?? null,
        new_status: updates.status ?? null,
        body: auditContext.note?.trim() || fallbackMessage,
        is_internal: auditContext.isInternal ?? false,
      });

      if (auditError) throw auditError;
    }

    return data as Complaint;
  },

  async listComplaintUpdates(complaintId: string): Promise<ComplaintUpdate[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('complaint_updates')
      .select('*')
      .eq('complaint_id', complaintId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []) as ComplaintUpdate[];
  },

  async addComplaintUpdate(input: CreateComplaintUpdateInput): Promise<ComplaintUpdate> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('complaint_updates')
      .insert({
        complaint_id: input.complaintId,
        author_id: input.authorId,
        body: input.body.trim(),
        is_internal: input.isInternal ?? false,
        previous_status: input.previousStatus ?? null,
        new_status: input.newStatus ?? null,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data as ComplaintUpdate;
  },

  subscribeToIssues(onChange: () => void): () => void {
    if (!supabase) return () => {};
    const channel = supabase
      .channel('complaints-realtime-feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'complaints' },
        () => onChange(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'complaint_updates' },
        () => onChange(),
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  },
};
