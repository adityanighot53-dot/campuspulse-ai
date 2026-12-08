import type { IssueCategory, IssuePriority, IssueStatus } from '@/types';

export const APP_ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  STUDENT_DASHBOARD: '/student',
  REPORT_ISSUE: '/report',
  MY_COMPLAINTS: '/complaints',
  ADMIN_DASHBOARD: '/admin',
  CAMPUS_INTELLIGENCE: '/intelligence',
} as const;

export const ISSUE_CATEGORY_LABELS: Record<IssueCategory, string> = {
  electrical: 'Electrical & Power',
  plumbing: 'Plumbing & Water',
  it_network: 'IT & Campus Network',
  facilities: 'Facilities & HVAC',
  safety_security: 'Safety & Security',
  sanitation: 'Sanitation & Waste',
  hostel_housing: 'Hostel & Housing',
  transport: 'Campus Transport',
  other: 'Other / General',
};

export const ISSUE_PRIORITY_LABELS: Record<IssuePriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  submitted: 'Submitted',
  triaged: 'AI Triaged',
  in_progress: 'In Progress',
  pending_verification: 'Pending Verification',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const CAMPUS_BUILDINGS: readonly string[] = [
  'Academic Block A',
  'Academic Block B',
  'Central Library',
  'Innovation & Labs Complex',
  'Student Union Center',
  'North Hostel Complex',
  'South Hostel Complex',
  'Sports & Recreation Arena',
  'Main Auditorium',
  'Campus Transit Hub',
];

export const CATEGORY_DEPARTMENT_CODE_MAP: Record<IssueCategory, string> = {
  electrical: 'ELEC',
  plumbing: 'PLMB',
  it_network: 'ITNS',
  facilities: 'FACL',
  safety_security: 'SECR',
  sanitation: 'SANI',
  hostel_housing: 'HSTL',
  transport: 'TRNS',
  other: 'GENL',
};

export const PRIORITY_SLA_HOURS: Record<IssuePriority, number> = {
  critical: 4,
  high: 12,
  medium: 36,
  low: 72,
};
