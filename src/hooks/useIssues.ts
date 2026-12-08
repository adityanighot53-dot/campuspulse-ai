import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateIssueStats, isSupabaseConfigured, issuesService } from '@/services';
import type { Issue, IssueFilters, IssueStatsSummary } from '@/types';

interface UseIssuesResult {
  issues: Issue[];
  stats: IssueStatsSummary;
  isLoading: boolean;
  error: string | null;
  isConfigured: boolean;
  refetch: () => Promise<void>;
}

export function useIssues(filters?: IssueFilters, subscribeRealtime = false): UseIssuesResult {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const statusFilter = filters?.status;
  const priorityFilter = filters?.priority;
  const categoryFilter = filters?.category;
  const searchFilter = filters?.search;
  const reporterFilter = filters?.reporterId;
  const departmentFilter = filters?.departmentId;

  const refetch = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setIssues([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await issuesService.listIssues({
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        search: searchFilter,
        reporterId: reporterFilter,
        departmentId: departmentFilter,
      });
      setIssues(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load issues.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchFilter,
    reporterFilter,
    departmentFilter,
  ]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  useEffect(() => {
    if (!subscribeRealtime || !isSupabaseConfigured) return;
    return issuesService.subscribeToIssues(() => {
      void refetch();
    });
  }, [subscribeRealtime, refetch]);

  const stats = useMemo(() => calculateIssueStats(issues), [issues]);

  return {
    issues,
    stats,
    isLoading,
    error,
    isConfigured: isSupabaseConfigured,
    refetch,
  };
}
