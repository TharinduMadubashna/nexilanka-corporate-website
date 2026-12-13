/**
 * Homepage Stats Counter JSON Schema Validator & Content Body Parser (DEF-04)
 * Validates dynamic stats metrics for Section ID 6 ('stats_counter').
 */

export interface StatMetricItem {
  id: string;
  label: string;
  value: string;
  subtext: string;
  colorTheme: 'blue' | 'orange' | 'dark' | 'ocean';
}

export const DEFAULT_STATS_COUNTER_METRICS: StatMetricItem[] = [
  {
    id: 'stat_1',
    label: 'Digital Disciplines',
    value: '5 Core Pillars',
    subtext: 'Web, Marketing, Branding, Mail & Cloud',
    colorTheme: 'blue',
  },
  {
    id: 'stat_2',
    label: 'Web Packages',
    value: 'From LKR 25,000',
    subtext: 'Starter • Business • Pro Tier Offerings',
    colorTheme: 'orange',
  },
  {
    id: 'stat_3',
    label: 'Software Commerce',
    value: 'Digital Hub Ecosystem',
    subtext: 'Licensed Software Facilitation',
    colorTheme: 'blue',
  },
  {
    id: 'stat_4',
    label: 'Concept Portfolio',
    value: '6 Concept Demos',
    subtext: 'Interactive Mockup Showcase',
    colorTheme: 'dark',
  },
];

const VALID_COLOR_THEMES = new Set<string>(['blue', 'orange', 'dark', 'ocean']);

/**
 * Strips dangerous HTML/script tags from input strings.
 */
function sanitizeText(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>?/gm, '').trim();
}

/**
 * Validates and parses raw content body string into a structured array of StatMetricItem.
 * Returns default metrics if input is empty, null, or undefined.
 * Throws structured Error if JSON is malformed or schema constraints are violated.
 */
export function validateAndParseStatsCounter(rawContent: string | null | undefined): StatMetricItem[] {
  if (!rawContent || rawContent.trim() === '') {
    return DEFAULT_STATS_COUNTER_METRICS;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
  } catch (err: any) {
    throw new Error(`MALFORMED_STATS_JSON: Failed to parse JSON content: ${err.message}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error('INVALID_STATS_SCHEMA: Expected JSON array of stat metric objects');
  }

  if (parsed.length === 0 || parsed.length > 4) {
    throw new Error(`INVALID_STATS_COUNT: Expected between 1 and 4 metric items, received ${parsed.length}`);
  }

  const validatedItems: StatMetricItem[] = [];

  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`INVALID_STAT_ITEM_${i}: Item must be a valid non-null object`);
    }

    const rawId = sanitizeText((item as any).id) || `stat_${i + 1}`;
    const rawLabel = sanitizeText((item as any).label);
    const rawValue = sanitizeText((item as any).value);
    const rawSubtext = sanitizeText((item as any).subtext);
    const rawTheme = typeof (item as any).colorTheme === 'string' && VALID_COLOR_THEMES.has((item as any).colorTheme)
      ? (item as any).colorTheme
      : 'blue';

    if (!rawLabel || rawLabel.length === 0 || rawLabel.length > 60) {
      throw new Error(`INVALID_STAT_LABEL_${i}: Metric label is required and must be 1-60 characters`);
    }

    if (!rawValue || rawValue.length === 0 || rawValue.length > 50) {
      throw new Error(`INVALID_STAT_VALUE_${i}: Metric value is required and must be 1-50 characters`);
    }

    validatedItems.push({
      id: rawId,
      label: rawLabel,
      value: rawValue,
      subtext: rawSubtext.slice(0, 100),
      colorTheme: rawTheme as StatMetricItem['colorTheme'],
    });
  }

  return validatedItems;
}
