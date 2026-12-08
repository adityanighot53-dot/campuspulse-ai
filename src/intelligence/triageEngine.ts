import type { Complaint, SmartTriageInput, SmartTriageResult } from '@/types';
import { PRIORITY_SLA_HOURS } from '@/utils';
import { classifyIssueCategory, recommendDepartment } from './categoryClassifier';
import { detectDuplicateComplaints } from './duplicateDetector';
import { computeExplainablePriority } from './priorityScorer';
import { evaluateSafetyPathway } from './safetyPathway';

export function runSmartTriage(
  input: SmartTriageInput,
  existingComplaints: Complaint[] = [],
): SmartTriageResult {
  const classification = classifyIssueCategory(
    input.title,
    input.description,
    input.userCategory ?? 'other',
  );

  const suggestedCategory =
    input.userCategory && input.userCategory !== 'other'
      ? input.userCategory
      : classification.category;

  const isCategoryAmbiguous =
    classification.isAmbiguous && (!input.userCategory || input.userCategory === 'other');

  const safetyPathway = evaluateSafetyPathway(
    input.title,
    input.description,
    suggestedCategory,
  );

  const recommendedDepartment = recommendDepartment(
    suggestedCategory,
    safetyPathway.triggered,
  );

  const priority = computeExplainablePriority({
    title: input.title,
    description: input.description,
    category: suggestedCategory,
    userSeverity: input.userSeverity,
    peopleAffected: input.peopleAffected,
    locationBuilding: input.locationBuilding,
    safetyTriggered: safetyPathway.triggered,
  });

  const possibleDuplicates = detectDuplicateComplaints(
    {
      title: input.title,
      description: input.description,
      category: suggestedCategory,
      locationBuilding: input.locationBuilding,
      locationDetail: input.locationDetail,
    },
    existingComplaints,
  );

  const reviewReasons: string[] = [];
  if (safetyPathway.triggered) {
    reviewReasons.push(
      `Immediate safety review pathway triggered${
        safetyPathway.matchedHazards.length > 0
          ? ` (hazards: ${safetyPathway.matchedHazards.join(', ')})`
          : ''
      }.`,
    );
  }
  if (possibleDuplicates.length > 0) {
    reviewReasons.push(
      `Detected ${possibleDuplicates.length} possible duplicate complaint${
        possibleDuplicates.length > 1 ? 's' : ''
      }; human confirmation required before linking or submitting.`,
    );
  }
  if (isCategoryAmbiguous) {
    reviewReasons.push(
      classification.competingCategories.length > 1
        ? `Ambiguous classification across competing categories (${classification.competingCategories.join(', ')}).`
        : 'Low keyword confidence; manual category review recommended.',
    );
  }

  const reviewRequired = reviewReasons.length > 0;

  const reasoningFactors = [
    ...priority.reasoningFactors,
    recommendedDepartment.rationale,
    ...(safetyPathway.escalationProtocol ? [safetyPathway.escalationProtocol] : []),
    ...(possibleDuplicates.length > 0
      ? [
          `Duplicate check: top candidate ${possibleDuplicates[0].ticketCode} (${Math.round(
            possibleDuplicates[0].similarityScore * 100,
          )}% combined similarity).`,
        ]
      : ['Duplicate check: no similar active complaints found.']),
  ];

  const reasoningExplanation = [
    `Classified as ${suggestedCategory.replace('_', ' ')} (${Math.round(
      classification.confidence * 100,
    )}% rule confidence) and routed to ${recommendedDepartment.name} (${
      recommendedDepartment.code
    }).`,
    `Priority scored ${priority.priorityScore}/100 (${priority.priorityLevel.toUpperCase()}).`,
    ...(reviewReasons.length > 0 ? [`Review required: ${reviewReasons.join(' ')}`] : []),
  ].join(' ');

  const matchedSignals = Array.from(
    new Set([
      ...classification.matchedSignals,
      ...priority.matchedUrgencySignals,
      ...safetyPathway.matchedHazards,
    ]),
  ).slice(0, 8);

  return {
    engineLabel: 'AI-assisted intelligent triage engine',
    suggestedCategory,
    isCategoryAmbiguous,
    recommendedDepartment,
    priorityScore: priority.priorityScore,
    priorityLevel: priority.priorityLevel,
    scoreBreakdown: priority.scoreBreakdown,
    reasoningExplanation,
    reasoningFactors,
    possibleDuplicates,
    reviewRequired,
    reviewReasons,
    safetyPathway,
    confidence: classification.confidence,
    matchedSignals,
    estimatedSlaHours: PRIORITY_SLA_HOURS[priority.priorityLevel],
  };
}
