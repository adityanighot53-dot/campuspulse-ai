import type {
  CampusIntelligenceAnalytics,
  CategoryDistributionPoint,
  Complaint,
  Department,
  DepartmentWorkloadPoint,
  FrequentLocationPoint,
  IntelligenceFilters,
  IssueCategory,
  OverdueComplaintItem,
  ResolutionTrendPoint,
} from '@/types';
import { ISSUE_CATEGORY_LABELS, PRIORITY_SLA_HOURS } from '@/utils';

const OPEN_STATUSES = new Set<Complaint['status']>([
  'submitted',
  'triaged',
  'in_progress',
  'pending_verification',
]);

const RESOLVED_STATUSES = new Set<Complaint['status']>(['resolved', 'closed']);

export function filterComplaintsForIntelligence(
  complaints: Complaint[],
  filters: IntelligenceFilters,
  referenceNow = Date.now(),
): Complaint[] {
  let minCreatedMs: number | null = null;
  let maxCreatedMs: number | null = null;

  if (filters.datePreset === '7d') {
    minCreatedMs = referenceNow - 7 * 24 * 3600 * 1000;
  } else if (filters.datePreset === '30d') {
    minCreatedMs = referenceNow - 30 * 24 * 3600 * 1000;
  } else if (filters.datePreset === '90d') {
    minCreatedMs = referenceNow - 90 * 24 * 3600 * 1000;
  } else if (filters.datePreset === 'custom') {
    if (filters.startDate) {
      const start = new Date(`${filters.startDate}T00:00:00`).getTime();
      if (!Number.isNaN(start)) minCreatedMs = start;
    }
    if (filters.endDate) {
      const end = new Date(`${filters.endDate}T23:59:59.999`).getTime();
      if (!Number.isNaN(end)) maxCreatedMs = end;
    }
  }

  return complaints.filter((complaint) => {
    const createdMs = new Date(complaint.created_at).getTime();
    if (minCreatedMs !== null && (Number.isNaN(createdMs) || createdMs < minCreatedMs)) {
      return false;
    }
    if (maxCreatedMs !== null && (Number.isNaN(createdMs) || createdMs > maxCreatedMs)) {
      return false;
    }
    if (filters.category !== 'all' && complaint.category !== filters.category) {
      return false;
    }
    if (filters.departmentId === 'unassigned') {
      if (complaint.assigned_department_id !== null) return false;
    } else if (filters.departmentId && complaint.assigned_department_id !== filters.departmentId) {
      return false;
    }
    return true;
  });
}

function toIsoDateKey(isoTimestamp: string): { dateKey: string; period: string } | null {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const period = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return { dateKey, period };
}

export function computeCampusIntelligenceAnalytics(
  complaints: Complaint[],
  departments: Department[],
  referenceNow = Date.now(),
): CampusIntelligenceAnalytics {
  const deptLookup = new Map<string, Department>(
    departments.map((dept) => [dept.id, dept]),
  );

  let openComplaints = 0;
  let resolvedComplaints = 0;
  let criticalHighComplaints = 0;
  let activeCriticalHighComplaints = 0;

  const categoryMap = new Map<IssueCategory, CategoryDistributionPoint>();
  const workloadMap = new Map<string, DepartmentWorkloadPoint>();
  const trendMap = new Map<string, ResolutionTrendPoint>();
  const locationMap = new Map<
    string,
    {
      building: string;
      totalCount: number;
      openCount: number;
      criticalHighCount: number;
      peopleAffected: number;
      categoryCounts: Map<IssueCategory, number>;
    }
  >();
  const overdueComplaints: OverdueComplaintItem[] = [];

  for (const complaint of complaints) {
    const isOpen = OPEN_STATUSES.has(complaint.status);
    const isResolved = RESOLVED_STATUSES.has(complaint.status);
    const isCriticalHigh =
      complaint.priority === 'critical' || complaint.priority === 'high';

    if (isOpen) openComplaints += 1;
    if (isResolved) resolvedComplaints += 1;
    if (isCriticalHigh) criticalHighComplaints += 1;
    if (isOpen && isCriticalHigh) activeCriticalHighComplaints += 1;

    // 1. Category distribution
    const catPoint = categoryMap.get(complaint.category) ?? {
      category: complaint.category,
      label: ISSUE_CATEGORY_LABELS[complaint.category],
      count: 0,
      openCount: 0,
      resolvedCount: 0,
    };
    catPoint.count += 1;
    if (isOpen) catPoint.openCount += 1;
    if (isResolved) catPoint.resolvedCount += 1;
    categoryMap.set(complaint.category, catPoint);

    // 2. Department workload
    const dept = complaint.assigned_department_id
      ? deptLookup.get(complaint.assigned_department_id)
      : undefined;
    const deptKey = dept?.id ?? (complaint.assigned_department_id ?? 'unassigned');
    const deptCode = dept?.code ?? (complaint.assigned_department_id ? 'DEPT' : 'UNASGN');
    const deptName =
      dept?.name ?? (complaint.assigned_department_id ? 'Assigned Department' : 'Unassigned');

    const deptPoint = workloadMap.get(deptKey) ?? {
      departmentId: deptKey,
      code: deptCode,
      name: deptName,
      open: 0,
      resolved: 0,
      criticalHigh: 0,
      total: 0,
    };
    deptPoint.total += 1;
    if (isOpen) deptPoint.open += 1;
    if (isResolved) deptPoint.resolved += 1;
    if (isCriticalHigh) deptPoint.criticalHigh += 1;
    workloadMap.set(deptKey, deptPoint);

    // 3. Resolution trends (reported on created_at day, resolved on resolved_at/updated_at day)
    const createdBucket = toIsoDateKey(complaint.created_at);
    if (createdBucket) {
      const point = trendMap.get(createdBucket.dateKey) ?? {
        dateKey: createdBucket.dateKey,
        period: createdBucket.period,
        reported: 0,
        resolved: 0,
        criticalHigh: 0,
      };
      point.reported += 1;
      if (isCriticalHigh) point.criticalHigh += 1;
      trendMap.set(createdBucket.dateKey, point);
    }

    if (isResolved) {
      const resolvedBucket = toIsoDateKey(complaint.resolved_at ?? complaint.updated_at);
      if (resolvedBucket) {
        const point = trendMap.get(resolvedBucket.dateKey) ?? {
          dateKey: resolvedBucket.dateKey,
          period: resolvedBucket.period,
          reported: 0,
          resolved: 0,
          criticalHigh: 0,
        };
        point.resolved += 1;
        trendMap.set(resolvedBucket.dateKey, point);
      }
    }

    // 4. Frequent campus locations
    const building = complaint.location_building.trim() || 'Unspecified Location';
    const locEntry = locationMap.get(building) ?? {
      building,
      totalCount: 0,
      openCount: 0,
      criticalHighCount: 0,
      peopleAffected: 0,
      categoryCounts: new Map<IssueCategory, number>(),
    };
    locEntry.totalCount += 1;
    if (isOpen) locEntry.openCount += 1;
    if (isCriticalHigh) locEntry.criticalHighCount += 1;
    locEntry.peopleAffected += Math.max(1, complaint.people_affected || 1);
    locEntry.categoryCounts.set(
      complaint.category,
      (locEntry.categoryCounts.get(complaint.category) ?? 0) + 1,
    );
    locationMap.set(building, locEntry);

    // 5. Overdue complaints
    if (isOpen) {
      const createdMs = new Date(complaint.created_at).getTime();
      const dueMs = complaint.sla_due_at
        ? new Date(complaint.sla_due_at).getTime()
        : createdMs + PRIORITY_SLA_HOURS[complaint.priority] * 3600 * 1000;

      if (!Number.isNaN(dueMs) && referenceNow > dueMs) {
        const hoursOverdue = Number(((referenceNow - dueMs) / (3600 * 1000)).toFixed(1));
        overdueComplaints.push({
          complaint,
          hoursOverdue,
          dueAt: new Date(dueMs).toISOString(),
          departmentLabel: dept ? `${dept.code} · ${dept.name}` : 'Unassigned',
        });
      }
    }
  }

  const categoryDistribution = Array.from(categoryMap.values()).sort(
    (a, b) => b.count - a.count,
  );

  const departmentWorkload = Array.from(workloadMap.values()).sort(
    (a, b) => b.total - a.total,
  );

  const resolutionTrends = Array.from(trendMap.values())
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(-30);

  const frequentLocations: FrequentLocationPoint[] = Array.from(locationMap.values())
    .map((entry) => {
      let topCategory: IssueCategory = 'other';
      let topCount = -1;
      for (const [cat, count] of entry.categoryCounts.entries()) {
        if (count > topCount) {
          topCount = count;
          topCategory = cat;
        }
      }
      return {
        building: entry.building,
        totalCount: entry.totalCount,
        openCount: entry.openCount,
        criticalHighCount: entry.criticalHighCount,
        peopleAffected: entry.peopleAffected,
        topCategory,
      };
    })
    .sort((a, b) => b.totalCount - a.totalCount || b.openCount - a.openCount);

  overdueComplaints.sort((a, b) => b.hoursOverdue - a.hoursOverdue);

  const totalComplaints = complaints.length;
  const resolutionRatePercent =
    totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : null;

  return {
    summary: {
      totalComplaints,
      openComplaints,
      resolvedComplaints,
      criticalHighComplaints,
      activeCriticalHighComplaints,
      overdueCount: overdueComplaints.length,
      resolutionRatePercent,
    },
    categoryDistribution,
    departmentWorkload,
    resolutionTrends,
    frequentLocations,
    overdueComplaints,
  };
}
