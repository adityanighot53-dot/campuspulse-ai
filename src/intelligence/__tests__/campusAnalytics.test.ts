import { describe, expect, it } from 'vitest';
import type { Complaint, Department } from '@/types';
import {
  computeCampusIntelligenceAnalytics,
  filterComplaintsForIntelligence,
} from '../index';

const NOW = new Date('2026-12-08T12:00:00.000Z').getTime();

const DEPARTMENTS: Department[] = [
  {
    id: 'dept-itns',
    name: 'IT & Campus Network',
    code: 'ITNS',
    contact_email: null,
    sla_target_hours: 8,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'dept-plmb',
    name: 'Plumbing & Water Works',
    code: 'PLMB',
    contact_email: null,
    sla_target_hours: 12,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
];

function makeComplaint(overrides: Partial<Complaint> = {}): Complaint {
  return {
    id: 'c-1',
    ticket_code: 'CP-1001',
    title: 'Sample complaint',
    description: 'Detailed sample complaint description for testing.',
    category: 'it_network',
    priority: 'medium',
    status: 'submitted',
    reporter_id: 'u-1',
    assigned_department_id: 'dept-itns',
    assigned_to_id: null,
    location_building: 'Central Library',
    location_detail: null,
    people_affected: 5,
    resolution_notes: null,
    attachment_urls: [],
    ai_confidence: 0.8,
    ai_priority_score: 50,
    ai_summary: null,
    sla_due_at: '2026-12-08T16:00:00.000Z',
    resolved_at: null,
    created_at: '2026-12-07T10:00:00.000Z',
    updated_at: '2026-12-07T10:00:00.000Z',
    ...overrides,
  };
}

describe('Campus Intelligence Analytics', () => {
  it('returns clean empty metrics and zero fabricated values when given zero complaints', () => {
    const result = computeCampusIntelligenceAnalytics([], DEPARTMENTS, NOW);

    expect(result.summary).toEqual({
      totalComplaints: 0,
      openComplaints: 0,
      resolvedComplaints: 0,
      criticalHighComplaints: 0,
      activeCriticalHighComplaints: 0,
      overdueCount: 0,
      resolutionRatePercent: null,
    });
    expect(result.categoryDistribution).toEqual([]);
    expect(result.departmentWorkload).toEqual([]);
    expect(result.resolutionTrends).toEqual([]);
    expect(result.frequentLocations).toEqual([]);
    expect(result.overdueComplaints).toEqual([]);
  });

  it('filters complaints accurately by date range, category, and department', () => {
    const recentIt = makeComplaint({
      id: 'c-1',
      category: 'it_network',
      assigned_department_id: 'dept-itns',
      created_at: '2026-12-06T09:00:00.000Z',
    });
    const oldPlumbing = makeComplaint({
      id: 'c-2',
      category: 'plumbing',
      assigned_department_id: 'dept-plmb',
      created_at: '2026-09-01T09:00:00.000Z',
    });
    const unassigned = makeComplaint({
      id: 'c-3',
      category: 'plumbing',
      assigned_department_id: null,
      created_at: '2026-12-07T09:00:00.000Z',
    });

    const filtered7dIt = filterComplaintsForIntelligence(
      [recentIt, oldPlumbing, unassigned],
      { datePreset: '7d', category: 'it_network', departmentId: 'dept-itns' },
      NOW,
    );
    expect(filtered7dIt.map((c) => c.id)).toEqual(['c-1']);

    const filteredUnassigned = filterComplaintsForIntelligence(
      [recentIt, oldPlumbing, unassigned],
      { datePreset: 'all', category: 'all', departmentId: 'unassigned' },
      NOW,
    );
    expect(filteredUnassigned.map((c) => c.id)).toEqual(['c-3']);
  });

  it('computes KPIs, workload, locations, resolution trends, and overdue complaints accurately', () => {
    const overdueOpen = makeComplaint({
      id: 'c-1',
      ticket_code: 'CP-1001',
      category: 'it_network',
      priority: 'critical',
      status: 'in_progress',
      assigned_department_id: 'dept-itns',
      location_building: 'Central Library',
      people_affected: 40,
      created_at: '2026-12-06T08:00:00.000Z',
      sla_due_at: '2026-12-07T08:00:00.000Z', // 28h overdue relative to NOW
    });

    const resolvedPlumbing = makeComplaint({
      id: 'c-2',
      ticket_code: 'CP-1002',
      category: 'plumbing',
      priority: 'high',
      status: 'resolved',
      assigned_department_id: 'dept-plmb',
      location_building: 'Central Library',
      people_affected: 12,
      created_at: '2026-12-06T09:00:00.000Z',
      resolved_at: '2026-12-07T11:00:00.000Z',
      updated_at: '2026-12-07T11:00:00.000Z',
    });

    const analytics = computeCampusIntelligenceAnalytics(
      [overdueOpen, resolvedPlumbing],
      DEPARTMENTS,
      NOW,
    );

    expect(analytics.summary.totalComplaints).toBe(2);
    expect(analytics.summary.openComplaints).toBe(1);
    expect(analytics.summary.resolvedComplaints).toBe(1);
    expect(analytics.summary.criticalHighComplaints).toBe(2);
    expect(analytics.summary.activeCriticalHighComplaints).toBe(1);
    expect(analytics.summary.overdueCount).toBe(1);
    expect(analytics.summary.resolutionRatePercent).toBe(50);

    expect(analytics.departmentWorkload).toHaveLength(2);
    expect(analytics.frequentLocations[0].building).toBe('Central Library');
    expect(analytics.frequentLocations[0].peopleAffected).toBe(52);

    expect(analytics.overdueComplaints).toHaveLength(1);
    expect(analytics.overdueComplaints[0].complaint.ticket_code).toBe('CP-1001');
    expect(analytics.overdueComplaints[0].hoursOverdue).toBe(28);

    expect(analytics.resolutionTrends).toEqual([
      { dateKey: '2026-12-06', period: 'Dec 6', reported: 2, resolved: 0, criticalHigh: 2 },
      { dateKey: '2026-12-07', period: 'Dec 7', reported: 0, resolved: 1, criticalHigh: 0 },
    ]);
  });
});
