import { buildCampusIntelligenceSnapshot } from '@/intelligence';
import type { CampusIntelligenceSnapshot } from '@/types';
import { issuesService } from './issuesService';

export const intelligenceService = {
  async fetchCampusSnapshot(): Promise<CampusIntelligenceSnapshot> {
    const issues = await issuesService.listIssues();
    return buildCampusIntelligenceSnapshot(issues);
  },
};
