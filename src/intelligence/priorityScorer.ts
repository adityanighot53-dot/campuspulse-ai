import type {
  IssueCategory,
  IssuePriority,
  PriorityScoreBreakdown,
  TriageSuggestion,
} from '@/types';
import { CATEGORY_DEPARTMENT_CODE_MAP, PRIORITY_SLA_HOURS } from '@/utils';
import { classifyIssueCategory } from './categoryClassifier';

const CRITICAL_SEVERITY_TERMS = [
  'fire',
  'smoke',
  'gas leak',
  'electrocution',
  'sparking',
  'short circuit',
  'flooding',
  'collapse',
  'emergency',
  'injury',
  'biohazard',
];

const URGENCY_TERMS = [
  'urgent',
  'immediately',
  'asap',
  'outage',
  'blackout',
  'broken lock',
  'no water',
  'sewage',
  'wifi down',
  'elevator stuck',
  'overflowing',
  'unsafe',
  'hazard',
];

const ACADEMIC_OPERATIONAL_TERMS = [
  'exam',
  'examination',
  'lecture',
  'class',
  'classroom',
  'lab',
  'laboratory',
  'library',
  'server',
  'eduroam',
  'projector',
  'power',
  'water',
  'hostel',
];

const HIGH_IMPACT_BUILDINGS = [
  'Academic Block A',
  'Academic Block B',
  'Central Library',
  'Innovation & Labs Complex',
  'Main Auditorium',
];

export interface ExplainablePriorityInput {
  title: string;
  description: string;
  category: IssueCategory;
  userSeverity?: IssuePriority;
  peopleAffected: number;
  locationBuilding: string;
  safetyTriggered: boolean;
}

export interface ExplainablePriorityResult {
  priorityScore: number;
  priorityLevel: IssuePriority;
  scoreBreakdown: PriorityScoreBreakdown;
  reasoningFactors: string[];
  matchedUrgencySignals: string[];
}

function findMatchedTerms(haystack: string, terms: readonly string[]): string[] {
  return terms.filter((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(haystack);
  });
}

export function computeExplainablePriority(
  input: ExplainablePriorityInput,
): ExplainablePriorityResult {
  const haystack = `${input.title} ${input.description}`.toLowerCase();
  const criticalHits = findMatchedTerms(haystack, CRITICAL_SEVERITY_TERMS);
  const urgencyHits = findMatchedTerms(haystack, URGENCY_TERMS);
  const impactHits = findMatchedTerms(haystack, ACADEMIC_OPERATIONAL_TERMS);

  // 1. Severity points (0 - 35)
  const baseSeverityMap: Record<IssuePriority, number> = {
    low: 8,
    medium: 16,
    high: 26,
    critical: 35,
  };
  const baseSeverity = input.userSeverity ? baseSeverityMap[input.userSeverity] : 12;
  const severityPoints = Math.min(
    35,
    Math.max(baseSeverity, criticalHits.length > 0 ? 32 : input.safetyTriggered ? 28 : baseSeverity),
  );

  // 2. Urgency points (0 - 25)
  const urgencyPoints = Math.min(
    25,
    urgencyHits.length * 8 + criticalHits.length * 6 + (input.safetyTriggered ? 7 : 0),
  );

  // 3. People affected points (0 - 20)
  const safeAffected = Math.max(1, Math.floor(input.peopleAffected || 1));
  let peopleAffectedPoints = 3;
  if (safeAffected >= 100) peopleAffectedPoints = 20;
  else if (safeAffected >= 30) peopleAffectedPoints = 15;
  else if (safeAffected >= 10) peopleAffectedPoints = 11;
  else if (safeAffected >= 2) peopleAffectedPoints = 7;

  // 4. Academic / operational impact points (0 - 20)
  const isAcademicBuilding = HIGH_IMPACT_BUILDINGS.includes(input.locationBuilding);
  const operationalImpactPoints = Math.min(
    20,
    impactHits.length * 5 + (isAcademicBuilding ? 6 : 2),
  );

  const priorityScore = Math.min(
    100,
    severityPoints + urgencyPoints + peopleAffectedPoints + operationalImpactPoints,
  );

  let priorityLevel: IssuePriority = 'low';
  if (priorityScore >= 75 || (input.safetyTriggered && criticalHits.length > 0)) {
    priorityLevel = 'critical';
  } else if (priorityScore >= 52 || input.safetyTriggered) {
    priorityLevel = 'high';
  } else if (priorityScore >= 30) {
    priorityLevel = 'medium';
  }

  const reasoningFactors: string[] = [
    `Severity contribution: ${severityPoints}/35 (${input.userSeverity ?? 'inferred'}${
      criticalHits.length > 0 ? `, critical terms: ${criticalHits.join(', ')}` : ''
    }).`,
    `Urgency signals: ${urgencyPoints}/25${
      urgencyHits.length > 0 ? ` (matched: ${urgencyHits.join(', ')})` : ' (standard turnaround)'
    }.`,
    `Population impact: ${peopleAffectedPoints}/20 (${safeAffected} ${
      safeAffected === 1 ? 'person' : 'people'
    } affected).`,
    `Academic & operational impact: ${operationalImpactPoints}/20 (${input.locationBuilding}${
      impactHits.length > 0 ? `; context: ${impactHits.join(', ')}` : ''
    }).`,
  ];

  return {
    priorityScore,
    priorityLevel,
    scoreBreakdown: {
      severityPoints,
      urgencyPoints,
      peopleAffectedPoints,
      operationalImpactPoints,
    },
    reasoningFactors,
    matchedUrgencySignals: Array.from(new Set([...criticalHits, ...urgencyHits, ...impactHits])),
  };
}

export function computeTriageSuggestion(
  title: string,
  description: string,
  userCategory?: IssueCategory,
  peopleAffected = 1,
): TriageSuggestion {
  const classification = classifyIssueCategory(title, description, userCategory ?? 'other');
  const resolvedCategory =
    userCategory && userCategory !== 'other' ? userCategory : classification.category;

  const priority = computeExplainablePriority({
    title,
    description,
    category: resolvedCategory,
    peopleAffected,
    locationBuilding: 'Campus General',
    safetyTriggered: resolvedCategory === 'safety_security',
  });

  return {
    suggestedCategory: resolvedCategory,
    suggestedPriority: priority.priorityLevel,
    suggestedDepartmentCode: CATEGORY_DEPARTMENT_CODE_MAP[resolvedCategory],
    confidence: classification.confidence,
    priorityScore: priority.priorityScore,
    matchedSignals: Array.from(
      new Set([...classification.matchedSignals, ...priority.matchedUrgencySignals]),
    ).slice(0, 6),
    estimatedSlaHours: PRIORITY_SLA_HOURS[priority.priorityLevel],
  };
}
