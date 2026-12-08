import type { Complaint, IssueCategory, IssuePriority, IssueStatus } from './issue.types';

export interface DepartmentRecommendation {
  code: string;
  name: string;
  rationale: string;
}

export interface PriorityScoreBreakdown {
  severityPoints: number;
  urgencyPoints: number;
  peopleAffectedPoints: number;
  operationalImpactPoints: number;
}

export interface SafetyPathwayResult {
  triggered: boolean;
  urgencyTag: 'standard' | 'immediate_safety_review';
  matchedHazards: string[];
  escalationProtocol: string | null;
}

export interface DuplicateCandidate {
  complaintId: string;
  ticketCode: string;
  title: string;
  status: IssueStatus;
  similarityScore: number;
  textSimilarity: number;
  categoryMatched: boolean;
  locationMatched: boolean;
  requiresHumanReview: true;
}

export interface SmartTriageInput {
  title: string;
  description: string;
  userCategory?: IssueCategory;
  userSeverity?: IssuePriority;
  locationBuilding: string;
  locationDetail?: string;
  peopleAffected: number;
}

export interface SmartTriageResult {
  engineLabel: 'AI-assisted intelligent triage engine';
  suggestedCategory: IssueCategory;
  isCategoryAmbiguous: boolean;
  recommendedDepartment: DepartmentRecommendation;
  priorityScore: number;
  priorityLevel: IssuePriority;
  scoreBreakdown: PriorityScoreBreakdown;
  reasoningExplanation: string;
  reasoningFactors: string[];
  possibleDuplicates: DuplicateCandidate[];
  reviewRequired: boolean;
  reviewReasons: string[];
  safetyPathway: SafetyPathwayResult;
  confidence: number;
  matchedSignals: string[];
  estimatedSlaHours: number;
}

export interface TriageSuggestion {
  suggestedCategory: IssueCategory;
  suggestedPriority: IssuePriority;
  suggestedDepartmentCode: string;
  confidence: number;
  priorityScore: number;
  matchedSignals: string[];
  estimatedSlaHours: number;
}

export interface HotspotCluster {
  building: string;
  category: IssueCategory;
  issueCount: number;
  openCount: number;
  criticalCount: number;
  riskScore: number;
}

export interface SlaRiskForecast {
  issueId: string;
  ticketCode: string;
  title: string;
  hoursRemaining: number;
  breachProbability: number;
  riskLevel: 'nominal' | 'elevated' | 'imminent';
}

export interface CategoryTrendPoint {
  period: string;
  total: number;
  resolved: number;
  critical: number;
}

export interface CampusIntelligenceSnapshot {
  generatedAt: string;
  totalAnalyzed: number;
  healthIndex: number | null;
  hotspots: HotspotCluster[];
  slaRisks: SlaRiskForecast[];
  trends: CategoryTrendPoint[];
  topAnomalyNote: string | null;
}

export type DateRangePreset = '7d' | '30d' | '90d' | 'all' | 'custom';

export interface IntelligenceFilters {
  datePreset: DateRangePreset;
  startDate?: string;
  endDate?: string;
  category: IssueCategory | 'all';
  departmentId: string;
}

export interface IntelligenceSummaryMetrics {
  totalComplaints: number;
  openComplaints: number;
  resolvedComplaints: number;
  criticalHighComplaints: number;
  activeCriticalHighComplaints: number;
  overdueCount: number;
  resolutionRatePercent: number | null;
}

export interface CategoryDistributionPoint {
  category: IssueCategory;
  label: string;
  count: number;
  openCount: number;
  resolvedCount: number;
}

export interface DepartmentWorkloadPoint {
  departmentId: string;
  code: string;
  name: string;
  open: number;
  resolved: number;
  criticalHigh: number;
  total: number;
}

export interface ResolutionTrendPoint {
  dateKey: string;
  period: string;
  reported: number;
  resolved: number;
  criticalHigh: number;
}

export interface FrequentLocationPoint {
  building: string;
  totalCount: number;
  openCount: number;
  criticalHighCount: number;
  peopleAffected: number;
  topCategory: IssueCategory;
}

export interface OverdueComplaintItem {
  complaint: Complaint;
  hoursOverdue: number;
  dueAt: string;
  departmentLabel: string;
}

export interface CampusIntelligenceAnalytics {
  summary: IntelligenceSummaryMetrics;
  categoryDistribution: CategoryDistributionPoint[];
  departmentWorkload: DepartmentWorkloadPoint[];
  resolutionTrends: ResolutionTrendPoint[];
  frequentLocations: FrequentLocationPoint[];
  overdueComplaints: OverdueComplaintItem[];
}
