export type EligibilityBand = 'safe' | 'borderline' | 'at_risk';

export interface EligibilitySummary {
  percentage: number;
  band: EligibilityBand;
  label: string;
  requiredConsecutive: number;
  safeBuffer: number;
  actionMessage: string;
}

/**
 * Pure attendance eligibility calculator matching PRD formula:
 * - If A / T < R: required consecutive lectures = ceil((R * T - A) / (1 - R))
 * - If A / T >= R: safe buffer lectures = floor((A / R) - T)
 */
export function computeEligibility(
  attended: number,
  total: number,
  thresholdPct = 75
): EligibilitySummary {
  const safeAttended = Math.max(0, attended);
  const safeTotal = Math.max(0, total);
  const r = Math.min(0.99, Math.max(0.01, thresholdPct / 100));

  if (safeTotal === 0) {
    return {
      percentage: 100,
      band: 'safe',
      label: 'Safe',
      requiredConsecutive: 0,
      safeBuffer: 0,
      actionMessage: 'No lectures conducted yet.',
    };
  }

  const ratio = safeAttended / safeTotal;
  const percentage = Math.round(ratio * 1000) / 10;

  if (ratio < r) {
    const required = Math.max(1, Math.ceil((r * safeTotal - safeAttended) / (1 - r)));
    return {
      percentage,
      band: 'at_risk',
      label: 'At Risk',
      requiredConsecutive: required,
      safeBuffer: 0,
      actionMessage: `Attend ${required} more consecutive lecture${required === 1 ? '' : 's'} to reach ${thresholdPct}%.`,
    };
  }

  const buffer = Math.max(0, Math.floor(safeAttended / r - safeTotal));
  const isBorderline = percentage < thresholdPct + 5;

  return {
    percentage,
    band: isBorderline ? 'borderline' : 'safe',
    label: isBorderline ? 'Borderline' : 'Safe',
    requiredConsecutive: 0,
    safeBuffer: buffer,
    actionMessage:
      buffer === 0
        ? `Right on ${thresholdPct}%. Attend the next lecture to stay eligible.`
        : `Safe buffer: you can miss up to ${buffer} lecture${buffer === 1 ? '' : 's'} and stay >= ${thresholdPct}%.`,
  };
}
