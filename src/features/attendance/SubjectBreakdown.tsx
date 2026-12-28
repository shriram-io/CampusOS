import { BookOpenCheck } from 'lucide-react';
import { calculateAttendance } from '../../lib/attendanceEngine';
import type { AttendancePolicy } from '../../types';

interface SubjectMetric {
  code: string;
  name: string;
  faculty: string;
  theoryAttended: number;
  theoryTotal: number;
  practicalAttended: number;
  practicalTotal: number;
}

const DEMO_SUBJECTS: SubjectMetric[] = [
  {
    code: 'CS301',
    name: 'Data Structures & Algorithms',
    faculty: 'Prof. S. Nair',
    theoryAttended: 12,
    theoryTotal: 15,
    practicalAttended: 6,
    practicalTotal: 6,
  },
  {
    code: 'MA302',
    name: 'Engineering Mathematics III',
    faculty: 'Prof. A. Kale',
    theoryAttended: 9,
    theoryTotal: 15,
    practicalAttended: 0,
    practicalTotal: 0,
  },
  {
    code: 'CS303',
    name: 'Computer Architecture',
    faculty: 'Prof. P. Deshpande',
    theoryAttended: 8,
    theoryTotal: 15,
    practicalAttended: 6,
    practicalTotal: 10,
  },
];

interface SubjectBreakdownProps {
  policy: AttendancePolicy;
}

export function SubjectBreakdown({ policy }: SubjectBreakdownProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2">
        <BookOpenCheck className="h-4 w-4 text-slate-700" />
        <h2 className="text-sm font-semibold text-slate-900">Subject-Wise Attendance</h2>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {DEMO_SUBJECTS.map((subj) => {
          const result = calculateAttendance(
            {
              theoryAttended: subj.theoryAttended,
              theoryTotal: subj.theoryTotal,
              practicalAttended: subj.practicalAttended,
              practicalTotal: subj.practicalTotal,
            },
            policy
          );
          const barColor = result.isEligible ? 'bg-emerald-500' : 'bg-rose-500';

          return (
            <div
              key={subj.code}
              className="rounded-lg border border-slate-100 bg-slate-50 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-slate-400">{subj.code}</span>
                  <h3 className="text-sm font-semibold text-slate-900">{subj.name}</h3>
                  <p className="text-xs text-slate-500">{subj.faculty}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    result.isEligible
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {result.overallPct}%
                </span>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${Math.min(100, result.overallPct)}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] text-slate-600">
                <span>
                  Theory: {subj.theoryAttended}/{subj.theoryTotal}
                </span>
                {subj.practicalTotal > 0 ? (
                  <span>
                    Practical: {subj.practicalAttended}/{subj.practicalTotal}
                  </span>
                ) : (
                  <span className="text-slate-400">No Lab</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
