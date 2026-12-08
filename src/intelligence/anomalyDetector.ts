import type {
  CampusIntelligenceSnapshot,
  CategoryTrendPoint,
  HotspotCluster,
  Issue,
} from '@/types';
import { evaluateSlaRisks } from './slaPredictor';

export function detectHotspots(issues: Issue[]): HotspotCluster[] {
  const clusterMap = new Map<string, HotspotCluster>();

  for (const issue of issues) {
    const key = `${issue.location_building}::${issue.category}`;
    const existing = clusterMap.get(key) ?? {
      building: issue.location_building,
      category: issue.category,
      issueCount: 0,
      openCount: 0,
      criticalCount: 0,
      riskScore: 0,
    };

    existing.issueCount += 1;
    const isOpen = issue.status !== 'resolved' && issue.status !== 'closed';
    if (isOpen) existing.openCount += 1;
    if (issue.priority === 'critical' || issue.priority === 'high') {
      existing.criticalCount += 1;
    }

    existing.riskScore = Math.min(
      100,
      existing.openCount * 18 + existing.criticalCount * 22 + existing.issueCount * 8,
    );

    clusterMap.set(key, existing);
  }

  return Array.from(clusterMap.values()).sort((a, b) => b.riskScore - a.riskScore);
}

export function buildTrendSeries(issues: Issue[]): CategoryTrendPoint[] {
  if (issues.length === 0) return [];

  const buckets = new Map<string, CategoryTrendPoint>();
  const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

  for (const issue of issues) {
    const date = new Date(issue.created_at);
    if (Number.isNaN(date.getTime())) continue;
    const period = formatter.format(date);
    const point = buckets.get(period) ?? {
      period,
      total: 0,
      resolved: 0,
      critical: 0,
    };
    point.total += 1;
    if (issue.status === 'resolved' || issue.status === 'closed') point.resolved += 1;
    if (issue.priority === 'critical') point.critical += 1;
    buckets.set(period, point);
  }

  return Array.from(buckets.values()).slice(-14);
}

export function buildCampusIntelligenceSnapshot(issues: Issue[]): CampusIntelligenceSnapshot {
  const hotspots = detectHotspots(issues);
  const slaRisks = evaluateSlaRisks(issues);
  const trends = buildTrendSeries(issues);

  const openCount = issues.filter(
    (issue) => issue.status !== 'resolved' && issue.status !== 'closed',
  ).length;
  const imminentCount = slaRisks.filter((risk) => risk.riskLevel === 'imminent').length;

  const healthIndex =
    issues.length === 0
      ? null
      : Math.max(0, Math.min(100, Math.round(100 - openCount * 2.5 - imminentCount * 6)));

  const topHotspot = hotspots[0];
  const topAnomalyNote = topHotspot
    ? `Elevated ${topHotspot.category.replace('_', ' ')} concentration detected in ${topHotspot.building} (${topHotspot.openCount} active).`
    : null;

  return {
    generatedAt: new Date().toISOString(),
    totalAnalyzed: issues.length,
    healthIndex,
    hotspots,
    slaRisks,
    trends,
    topAnomalyNote,
  };
}
