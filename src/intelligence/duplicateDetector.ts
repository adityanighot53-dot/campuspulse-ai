import type { Complaint, DuplicateCandidate, IssueCategory } from '@/types';

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'been',
  'by',
  'for',
  'from',
  'has',
  'have',
  'in',
  'is',
  'it',
  'near',
  'of',
  'on',
  'or',
  'that',
  'the',
  'there',
  'this',
  'to',
  'was',
  'with',
]);

export function tokenizeForSimilarity(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  return new Set(tokens);
}

export function computeJaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;

  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) {
      intersection += 1;
    }
  }

  const union = a.size + b.size - intersection;
  if (union === 0) return 0;
  return Number((intersection / union).toFixed(3));
}

export interface DuplicateDetectionInput {
  title: string;
  description: string;
  category: IssueCategory;
  locationBuilding: string;
  locationDetail?: string;
}

export function detectDuplicateComplaints(
  input: DuplicateDetectionInput,
  existingComplaints: Complaint[],
  similarityThreshold = 0.45,
): DuplicateCandidate[] {
  const incomingTokens = tokenizeForSimilarity(
    `${input.title} ${input.description} ${input.locationDetail ?? ''}`,
  );
  if (incomingTokens.size === 0 || existingComplaints.length === 0) {
    return [];
  }

  const normalizedBuilding = input.locationBuilding.trim().toLowerCase();

  const candidates: DuplicateCandidate[] = [];

  for (const existing of existingComplaints) {
    if (existing.status === 'closed') continue;

    const existingTokens = tokenizeForSimilarity(
      `${existing.title} ${existing.description} ${existing.location_detail ?? ''}`,
    );

    const textSimilarity = computeJaccardSimilarity(incomingTokens, existingTokens);
    const categoryMatched = existing.category === input.category;
    const locationMatched =
      existing.location_building.trim().toLowerCase() === normalizedBuilding;

    // Combined weighted score: 65% Jaccard text similarity + 20% building + 15% category
    const combinedScore = Number(
      Math.min(
        1,
        textSimilarity * 0.65 + (locationMatched ? 0.2 : 0) + (categoryMatched ? 0.15 : 0),
      ).toFixed(2),
    );

    const qualifies =
      (textSimilarity >= 0.25 && combinedScore >= similarityThreshold) ||
      textSimilarity >= 0.6;

    if (qualifies) {
      candidates.push({
        complaintId: existing.id,
        ticketCode: existing.ticket_code,
        title: existing.title,
        status: existing.status,
        similarityScore: combinedScore,
        textSimilarity: Number(textSimilarity.toFixed(2)),
        categoryMatched,
        locationMatched,
        requiresHumanReview: true,
      });
    }
  }

  return candidates.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 5);
}
