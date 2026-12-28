import { useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import { calculateAttendance } from '../../lib/attendanceEngine';
import type { AttendancePolicy, SessionCounts } from '../../types';

interface WhatIfSimulatorProps {
  baseCounts: SessionCounts;
  policy: AttendancePolicy;
}

export function WhatIfSimulator({ baseCounts, policy }: WhatIfSimulatorProps) {
  const [attendTheory, setAttendTheory] = useState(0);
  const [missTheory, setMissTheory] = useState(0);
  const [attendPractical, setAttendPractical] = useState(0);
  const [missPractical, setMissPractical] = useState(0);

  const projectedCounts: SessionCounts = {
    theoryAttended: baseCounts.theoryAttended + attendTheory,
    theoryTotal: baseCounts.theoryTotal + attendTheory + missTheory,
    practicalAttended: baseCounts.practicalAttended + attendPractical,
    practicalTotal: baseCounts.practicalTotal + attendPractical + missPractical,
  };

  const projected = calculateAttendance(projectedCounts, policy);

  const reset = () => {
    setAttendTheory(0);
    setMissTheory(0);
    setAttendPractical(0);
    setMissPractical(0);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">What-If Attendance Simulator</h2>
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="space-y-4">
          <label className="block text-xs font-medium text-slate-700">
            Attend next <span className="font-semibold text-emerald-700">{attendTheory}</span> Theory lectures
            <input
              type="range"
              min={0}
              max={25}
              value={attendTheory}
              onChange={(e) => setAttendTheory(Number(e.target.value))}
              className="mt-1.5 w-full accent-emerald-600"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Miss next <span className="font-semibold text-rose-700">{missTheory}</span> Theory lectures
            <input
              type="range"
              min={0}
              max={15}
              value={missTheory}
              onChange={(e) => setMissTheory(Number(e.target.value))}
              className="mt-1.5 w-full accent-rose-600"
            />
          </label>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-medium text-slate-700">
            Attend next <span className="font-semibold text-emerald-700">{attendPractical}</span> Practicals
            <input
              type="range"
              min={0}
              max={15}
              value={attendPractical}
              onChange={(e) => setAttendPractical(Number(e.target.value))}
              className="mt-1.5 w-full accent-emerald-600"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Miss next <span className="font-semibold text-rose-700">{missPractical}</span> Practicals
            <input
              type="range"
              min={0}
              max={10}
              value={missPractical}
              onChange={(e) => setMissPractical(Number(e.target.value))}
              className="mt-1.5 w-full accent-rose-600"
            />
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-slate-500">Projected Overall</span>
            <p className="text-lg font-semibold text-slate-900">{projected.overallPct}%</p>
          </div>
          <div>
            <span className="text-slate-500">Theory</span>
            <p className="font-semibold text-slate-800">{projected.theoryPct}%</p>
          </div>
          <div>
            <span className="text-slate-500">Practical</span>
            <p className="font-semibold text-slate-800">{projected.practicalPct}%</p>
          </div>
        </div>
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            projected.isEligible
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-rose-100 text-rose-800'
          }`}
        >
          {projected.isEligible ? 'Eligible under current policy' : projected.statusLabel}
        </span>
      </div>
    </section>
  );
}
