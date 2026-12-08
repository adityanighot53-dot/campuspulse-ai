import type { Issue, SlaRiskForecast } from '@/types';
import { PRIORITY_SLA_HOURS } from '@/utils';

export function evaluateSlaRisks(issues: Issue[], referenceTime = Date.now()): SlaRiskForecast[] {
  const openIssues = issues.filter(
    (issue) => issue.status !== 'resolved' && issue.status !== 'closed',
  );

  return openIssues
    .map((issue) => {
      const createdAtMs = new Date(issue.created_at).getTime();
      const targetHours = PRIORITY_SLA_HOURS[issue.priority];
      const dueMs = issue.sla_due_at
        ? new Date(issue.sla_due_at).getTime()
        : createdAtMs + targetHours * 3600 * 1000;

      const hoursRemaining = (dueMs - referenceTime) / (3600 * 1000);
      const elapsedRatio = Math.max(
        0,
        Math.min(1.5, (referenceTime - createdAtMs) / Math.max(1, dueMs - createdAtMs)),
      );

      const breachProbability = Math.min(99, Math.max(5, Math.round(elapsedRatio * 80)));
      let riskLevel: SlaRiskForecast['riskLevel'] = 'nominal';
      if (hoursRemaining <= 2 || breachProbability >= 80) {
        riskLevel = 'imminent';
      } else if (hoursRemaining <= 8 || breachProbability >= 55) {
        riskLevel = 'elevated';
      }

      return {
        issueId: issue.id,
        ticketCode: issue.ticket_code,
        title: issue.title,
        hoursRemaining: Number(hoursRemaining.toFixed(1)),
        breachProbability,
        riskLevel,
      };
    })
    .sort((a, b) => b.breachProbability - a.breachProbability);
}
