import type { IssueCategory, SafetyPathwayResult } from '@/types';

const IMMEDIATE_HAZARD_TERMS: readonly string[] = [
  'fire',
  'smoke',
  'gas leak',
  'sparking',
  'short circuit',
  'electrocution',
  'live wire',
  'exposed wire',
  'chemical spill',
  'biohazard',
  'collapse',
  'structural crack',
  'broken glass',
  'assault',
  'harassment',
  'intruder',
  'theft',
  'weapon',
  'emergency',
  'unsafe',
  'evacuate',
];

function containsHazardTerm(haystack: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(haystack);
}

export function evaluateSafetyPathway(
  title: string,
  description: string,
  category: IssueCategory,
): SafetyPathwayResult {
  const haystack = `${title} ${description}`.toLowerCase();
  const matchedHazards = IMMEDIATE_HAZARD_TERMS.filter((term) =>
    containsHazardTerm(haystack, term),
  );

  const triggered = category === 'safety_security' || matchedHazards.length > 0;

  if (!triggered) {
    return {
      triggered: false,
      urgencyTag: 'standard',
      matchedHazards: [],
      escalationProtocol: null,
    };
  }

  return {
    triggered: true,
    urgencyTag: 'immediate_safety_review',
    matchedHazards,
    escalationProtocol:
      'Immediate human safety review required: route directly to Campus Safety & Security (SECR) duty officer before standard SLA batching.',
  };
}
