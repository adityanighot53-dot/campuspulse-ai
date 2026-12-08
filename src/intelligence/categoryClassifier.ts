import type { DepartmentRecommendation, IssueCategory } from '@/types';
import { CATEGORY_DEPARTMENT_CODE_MAP } from '@/utils';

const CATEGORY_KEYWORDS: Record<IssueCategory, string[]> = {
  electrical: [
    'power',
    'outage',
    'blackout',
    'breaker',
    'spark',
    'sparking',
    'short circuit',
    'outlet',
    'socket',
    'voltage',
    'light',
    'lights',
    'flicker',
    'flickering',
    'wiring',
  ],
  plumbing: [
    'leak',
    'leaking',
    'pipe',
    'water',
    'flood',
    'flooding',
    'drain',
    'clog',
    'clogged',
    'toilet',
    'faucet',
    'sewage',
    'overflow',
    'washroom',
  ],
  it_network: [
    'wifi',
    'wi-fi',
    'internet',
    'network',
    'eduroam',
    'router',
    'projector',
    'ethernet',
    'portal',
    'server',
    'hotspot',
    'av',
  ],
  facilities: [
    'hvac',
    'ac',
    'air conditioning',
    'heating',
    'elevator',
    'lift',
    'door',
    'lock',
    'window',
    'chair',
    'desk',
    'roof',
    'ceiling',
    'ventilation',
  ],
  safety_security: [
    'fire',
    'smoke',
    'alarm',
    'hazard',
    'theft',
    'trespass',
    'camera',
    'cctv',
    'emergency',
    'unsafe',
    'gas',
    'gas leak',
    'chemical',
    'harassment',
    'assault',
  ],
  sanitation: [
    'trash',
    'garbage',
    'cleaning',
    'restroom',
    'hygiene',
    'pest',
    'mold',
    'odor',
    'spill',
    'sanitation',
    'waste',
  ],
  hostel_housing: [
    'hostel',
    'dorm',
    'dormitory',
    'mattress',
    'laundry',
    'mess',
    'warden',
    'bunk',
    'hostel room',
  ],
  transport: [
    'shuttle',
    'bus',
    'parking',
    'gate',
    'traffic',
    'bicycle',
    'ev',
    'route',
    'commute',
  ],
  other: [],
};

const DEPARTMENT_NAMES: Record<string, string> = {
  ELEC: 'Electrical & Power Systems',
  PLMB: 'Plumbing & Water Works',
  ITNS: 'IT & Campus Network',
  FACL: 'Facilities & HVAC Maintenance',
  SECR: 'Campus Safety & Security',
  SANI: 'Sanitation & Housekeeping',
  HSTL: 'Hostel & Housing Operations',
  TRNS: 'Campus Transport Services',
  GENL: 'General Campus Operations',
};

export interface CategoryClassification {
  category: IssueCategory;
  confidence: number;
  matchedSignals: string[];
  isAmbiguous: boolean;
  competingCategories: IssueCategory[];
}

function escapeRegex(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(haystack: string, keyword: string): boolean {
  const pattern = new RegExp(`\\b${escapeRegex(keyword)}\\b`, 'i');
  return pattern.test(haystack);
}

export function classifyIssueCategory(
  title: string,
  description: string,
  fallback: IssueCategory = 'other',
): CategoryClassification {
  const haystack = `${title} ${description}`.toLowerCase();
  const scored: Array<{ category: IssueCategory; signals: string[] }> = [];

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS) as Array<
    [IssueCategory, string[]]
  >) {
    if (category === 'other') continue;
    const matched = keywords.filter((kw) => matchesKeyword(haystack, kw));
    if (matched.length > 0) {
      scored.push({ category, signals: matched });
    }
  }

  scored.sort((a, b) => b.signals.length - a.signals.length);

  if (scored.length === 0) {
    return {
      category: fallback,
      confidence: 0.3,
      matchedSignals: [],
      isAmbiguous: true,
      competingCategories: [],
    };
  }

  const top = scored[0];
  const runnerUp = scored[1];
  const isTieOrClose =
    Boolean(runnerUp) &&
    (top.signals.length - runnerUp.signals.length === 0 ||
      (runnerUp.signals.length >= 2 && top.signals.length - runnerUp.signals.length <= 1));

  const isWeakSingleSignal = top.signals.length === 1 && fallback === 'other' && Boolean(runnerUp);
  const isAmbiguous = isTieOrClose || isWeakSingleSignal;

  const confidenceBase = 0.54 + top.signals.length * 0.13;
  const confidencePenalty = isAmbiguous ? 0.16 : 0;
  const confidence = Number(
    Math.max(0.35, Math.min(0.95, confidenceBase - confidencePenalty)).toFixed(2),
  );

  return {
    category: top.category,
    confidence,
    matchedSignals: top.signals,
    isAmbiguous,
    competingCategories: scored
      .filter((entry) => top.signals.length - entry.signals.length <= 1)
      .map((entry) => entry.category),
  };
}

export function recommendDepartment(
  category: IssueCategory,
  safetyTriggered = false,
): DepartmentRecommendation {
  const effectiveCategory = safetyTriggered && category === 'other' ? 'safety_security' : category;
  const code = safetyTriggered
    ? CATEGORY_DEPARTMENT_CODE_MAP.safety_security
    : CATEGORY_DEPARTMENT_CODE_MAP[effectiveCategory];
  const name = DEPARTMENT_NAMES[code] ?? 'General Campus Operations';

  const rationale = safetyTriggered
    ? `Escalated to ${name} (${code}) via immediate safety review pathway.`
    : `Mapped from category "${effectiveCategory}" to ${name} (${code}).`;

  return {
    code,
    name,
    rationale,
  };
}
