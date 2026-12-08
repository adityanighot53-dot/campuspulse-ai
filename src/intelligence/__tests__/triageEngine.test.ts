import { describe, expect, it } from 'vitest';
import type { Complaint } from '@/types';
import {
  classifyIssueCategory,
  computeJaccardSimilarity,
  detectDuplicateComplaints,
  runSmartTriage,
  tokenizeForSimilarity,
} from '../index';

function makeExistingComplaint(overrides: Partial<Complaint> = {}): Complaint {
  const now = new Date().toISOString();
  return {
    id: 'cmp-existing-1',
    ticket_code: 'CP-1042',
    title: 'Eduroam Wi-Fi router down on Central Library second floor',
    description:
      'Students cannot connect laptops to Eduroam Wi-Fi near the second floor reading room.',
    category: 'it_network',
    priority: 'high',
    status: 'in_progress',
    reporter_id: 'user-1',
    assigned_department_id: 'dept-itns',
    assigned_to_id: null,
    location_building: 'Central Library',
    location_detail: 'Floor 2 Reading Room',
    people_affected: 45,
    resolution_notes: null,
    attachment_urls: [],
    ai_confidence: 0.85,
    ai_priority_score: 72,
    ai_summary: null,
    sla_due_at: null,
    resolved_at: null,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe('CampusPulse Smart Triage Engine', () => {
  it('handles a normal non-urgent complaint without triggering safety or review flags', () => {
    const result = runSmartTriage(
      {
        title: 'Broken chair desk hinge in hostel room',
        description:
          'One wooden chair and desk hinge inside my hostel room is loose and needs tightening.',
        userCategory: 'facilities',
        userSeverity: 'low',
        locationBuilding: 'North Hostel Complex',
        locationDetail: 'Room 114',
        peopleAffected: 1,
      },
      [makeExistingComplaint()],
    );

    expect(result.engineLabel).toBe('AI-assisted intelligent triage engine');
    expect(result.suggestedCategory).toBe('facilities');
    expect(result.recommendedDepartment.code).toBe('FACL');
    expect(result.priorityLevel).toBe('low');
    expect(result.priorityScore).toBeLessThan(30);
    expect(result.safetyPathway.triggered).toBe(false);
    expect(result.possibleDuplicates).toHaveLength(0);
    expect(result.reviewRequired).toBe(false);
    expect(result.reasoningExplanation).toContain('Facilities & HVAC Maintenance');
  });

  it('triggers the immediate safety review pathway and critical priority for urgent hazard reports', () => {
    const result = runSmartTriage({
      title: 'Electrical panel sparking with smoke during lab exam',
      description:
        'Live wire sparking and smoke coming from the breaker box in the chemistry laboratory during an examination.',
      userSeverity: 'high',
      locationBuilding: 'Innovation & Labs Complex',
      locationDetail: 'Lab 302',
      peopleAffected: 120,
    });

    expect(result.safetyPathway.triggered).toBe(true);
    expect(result.safetyPathway.urgencyTag).toBe('immediate_safety_review');
    expect(result.safetyPathway.matchedHazards).toEqual(
      expect.arrayContaining(['smoke', 'sparking', 'live wire']),
    );
    expect(result.recommendedDepartment.code).toBe('SECR');
    expect(result.priorityLevel).toBe('critical');
    expect(result.priorityScore).toBeGreaterThanOrEqual(75);
    expect(result.scoreBreakdown.peopleAffectedPoints).toBe(20);
    expect(result.scoreBreakdown.operationalImpactPoints).toBeGreaterThanOrEqual(10);
    expect(result.reviewRequired).toBe(true);
    expect(result.reviewReasons.some((r) => r.includes('Immediate safety review pathway'))).toBe(
      true,
    );
  });

  it('flags ambiguous or multi-category overlapping complaints for human review', () => {
    const classification = classifyIssueCategory(
      'Light flickering and door lock loose',
      'The ceiling light is flickering while the door lock is jammed.',
    );
    expect(classification.isAmbiguous).toBe(true);
    expect(classification.competingCategories.length).toBeGreaterThanOrEqual(2);

    const vagueResult = runSmartTriage({
      title: 'Strange noise near hallway corner',
      description: 'Something feels unusual in the corridor since morning.',
      locationBuilding: 'Academic Block A',
      peopleAffected: 4,
    });

    expect(vagueResult.suggestedCategory).toBe('other');
    expect(vagueResult.isCategoryAmbiguous).toBe(true);
    expect(vagueResult.reviewRequired).toBe(true);
    expect(vagueResult.reviewReasons.some((r) => r.toLowerCase().includes('confidence'))).toBe(
      true,
    );
  });

  it('detects potential duplicate complaints via Jaccard similarity, category, and location while requiring human confirmation', () => {
    const existing = makeExistingComplaint();
    const tokensA = tokenizeForSimilarity(
      'Eduroam Wi-Fi router down in Central Library second floor reading room',
    );
    const tokensB = tokenizeForSimilarity(`${existing.title} ${existing.description}`);
    const jaccard = computeJaccardSimilarity(tokensA, tokensB);
    expect(jaccard).toBeGreaterThan(0.35);

    const duplicates = detectDuplicateComplaints(
      {
        title: 'Eduroam Wi-Fi router down on Central Library second floor',
        description:
          'Unable to connect laptops to Eduroam Wi-Fi in the second floor reading room.',
        category: 'it_network',
        locationBuilding: 'Central Library',
        locationDetail: 'Floor 2 Reading Room',
      },
      [existing],
    );

    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].complaintId).toBe(existing.id);
    expect(duplicates[0].ticketCode).toBe('CP-1042');
    expect(duplicates[0].categoryMatched).toBe(true);
    expect(duplicates[0].locationMatched).toBe(true);
    expect(duplicates[0].requiresHumanReview).toBe(true);

    const fullResult = runSmartTriage(
      {
        title: 'Eduroam Wi-Fi router down on Central Library second floor',
        description:
          'Unable to connect laptops to Eduroam Wi-Fi in the second floor reading room.',
        userCategory: 'it_network',
        userSeverity: 'high',
        locationBuilding: 'Central Library',
        locationDetail: 'Floor 2 Reading Room',
        peopleAffected: 35,
      },
      [existing],
    );

    expect(fullResult.possibleDuplicates).toHaveLength(1);
    expect(fullResult.reviewRequired).toBe(true);
    expect(fullResult.reviewReasons.some((r) => r.includes('duplicate'))).toBe(true);
  });
});
