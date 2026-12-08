import { useCallback, useEffect, useState } from 'react';
import { intelligenceService, isSupabaseConfigured } from '@/services';
import type { CampusIntelligenceSnapshot } from '@/types';

export function useIntelligence() {
  const [snapshot, setSnapshot] = useState<CampusIntelligenceSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setSnapshot(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const result = await intelligenceService.fetchCampusSnapshot();
      setSnapshot(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compute campus intelligence.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { snapshot, isLoading, error, isConfigured: isSupabaseConfigured, refetch };
}
