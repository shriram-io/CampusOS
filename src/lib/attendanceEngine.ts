import type { AttendancePolicy, AttendanceResult, SessionCounts } from '../types';

function safePct(attended: number, total: number): number {
  if (total <= 0) return 100;
  return Number(((attended / total) * 100).toFixed(2));
}

function lecturesNeeded(attended: number, total: number, requiredPct: number): number {
  const r = requiredPct / 100;
  if (r <= 0 || r >= 1) return 0;
  if (total <= 0) return 0;
  if (attended / total >= r) return 0;
  return Math.max(0, Math.ceil((r * total - attended) / (1 - r)));
}

function safeBuffer(attended: number, total: number, requiredPct: number): number {
  const r = requiredPct / 100;
  if (r <= 0 || total <= 0) return 0;
  if (attended / total < r) return 0;
  return Math.max(0, Math.floor(attended / r - total));
}

export function calculateAttendance(
  counts: SessionCounts,
  policy: AttendancePolicy
): AttendanceResult {
  const theoryPct = safePct(counts.theoryAttended, counts.theoryTotal);
  const practicalPct = safePct(counts.practicalAttended, counts.practicalTotal);

  const combinedAttended = counts.theoryAttended + counts.practicalAttended;
  const combinedTotal = counts.theoryTotal + counts.practicalTotal;
  const combinedPct = safePct(combinedAttended, combinedTotal);

  let overallPct = combinedPct;
  let isEligible = combinedPct >= policy.requiredOverallPct;

  if (policy.mode === 'weighted') {
    const hasTheory = counts.theoryTotal > 0;
    const hasPractical = counts.practicalTotal > 0;
    if (hasTheory && hasPractical) {
      overallPct = Number(
        (theoryPct * policy.theoryWeight + practicalPct * policy.practicalWeight).toFixed(2)
      );
    } else if (hasTheory) {
      overallPct = theoryPct;
    } else if (hasPractical) {
      overallPct = practicalPct;
    }
    isEligible = overallPct >= policy.requiredOverallPct;
  } else if (policy.mode === 'separate') {
    overallPct = combinedPct;
    const theoryOk = counts.theoryTotal === 0 || theoryPct >= policy.requiredTheoryPct;
    const practicalOk = counts.practicalTotal === 0 || practicalPct >= policy.requiredPracticalPct;
    isEligible = theoryOk && practicalOk;
  }

  let statusLabel: 'Eligible' | 'At Risk' | 'Critical' = 'Eligible';
  if (!isEligible) {
    statusLabel = overallPct < policy.requiredOverallPct - 10 ? 'Critical' : 'At Risk';
  }

  return {
    theoryPct,
    practicalPct,
    overallPct,
    isEligible,
    statusLabel,
    lecturesNeededTheory: lecturesNeeded(counts.theoryAttended, counts.theoryTotal, policy.requiredTheoryPct),
    lecturesNeededPractical: lecturesNeeded(counts.practicalAttended, counts.practicalTotal, policy.requiredPracticalPct),
    lecturesNeededCombined: lecturesNeeded(combinedAttended, combinedTotal, policy.requiredOverallPct),
    bufferTheory: safeBuffer(counts.theoryAttended, counts.theoryTotal, policy.requiredTheoryPct),
    bufferPractical: safeBuffer(counts.practicalAttended, counts.practicalTotal, policy.requiredPracticalPct),
    bufferCombined: safeBuffer(combinedAttended, combinedTotal, policy.requiredOverallPct),
  };
}
