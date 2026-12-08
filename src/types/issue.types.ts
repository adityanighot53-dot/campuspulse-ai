export type IssueStatus =
  | 'submitted'
  | 'triaged'
  | 'in_progress'
  | 'pending_verification'
  | 'resolved'
  | 'closed';

export type IssuePriority = 'low' | 'medium' | 'high' | 'critical';

export type IssueCategory =
  | 'electrical'
  | 'plumbing'
  | 'it_network'
  | 'facilities'
  | 'safety_security'
  | 'sanitation'
  | 'hostel_housing'
  | 'transport'
  | 'other';

export interface Department {
  id: string;
  name: string;
  code: string;
  contact_email: string | null;
  sla_target_hours: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Complaint {
  id: string;
  ticket_code: string;
  title: string;
  description: string;
  category: IssueCategory;
  priority: IssuePriority;
  status: IssueStatus;
  reporter_id: string;
  assigned_department_id: string | null;
  assigned_to_id: string | null;
  location_building: string;
  location_detail: string | null;
  people_affected: number;
  resolution_notes: string | null;
  attachment_urls: string[];
  ai_confidence: number | null;
  ai_priority_score: number | null;
  ai_summary: string | null;
  sla_due_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  department?: Department | null;
}

export type Issue = Complaint;

export interface ComplaintUpdate {
  id: string;
  complaint_id: string;
  author_id: string;
  previous_status: IssueStatus | null;
  new_status: IssueStatus | null;
  body: string;
  is_internal: boolean;
  created_at: string;
  updated_at: string;
}

export type IssueComment = ComplaintUpdate;

export interface CreateIssueInput {
  title: string;
  description: string;
  category: IssueCategory;
  priority: IssuePriority;
  location_building: string;
  location_detail?: string;
  people_affected: number;
  attachment_urls?: string[];
  assigned_department_id?: string | null;
  duplicate_review_confirmed?: boolean;
  reviewed_duplicate_tickets?: string[];
}

export interface UpdateIssueInput {
  status?: IssueStatus;
  priority?: IssuePriority;
  assigned_department_id?: string | null;
  assigned_to_id?: string | null;
  resolution_notes?: string | null;
  ai_confidence?: number | null;
  ai_priority_score?: number | null;
  ai_summary?: string | null;
  sla_due_at?: string | null;
}

export interface CreateComplaintUpdateInput {
  complaintId: string;
  authorId: string;
  body: string;
  isInternal?: boolean;
  previousStatus?: IssueStatus | null;
  newStatus?: IssueStatus | null;
}

export interface IssueFilters {
  status?: IssueStatus | 'all';
  priority?: IssuePriority | 'all';
  category?: IssueCategory | 'all';
  search?: string;
  reporterId?: string;
  departmentId?: string;
}

export interface IssueStatsSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  critical: number;
  avgResolutionHours: number | null;
  slaComplianceRate: number | null;
}
