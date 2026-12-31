import { Fragment, useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, ClipboardList, Users } from 'lucide-react';
import {
  fetchAttendanceSessionsByDate,
  type AttendanceSessionRow,
} from '../../lib/attendanceSessions';

const YEAR_FILTERS = ['All Years', '1st Year', '2nd Year', '3rd Year', '4th Year'] as const;

export function DailyAttendanceOverview() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [yearFilter, setYearFilter] = useState<(typeof YEAR_FILTERS)[number]>('All Years');
  const [sessions, setSessions] = useState<AttendanceSessionRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAttendanceSessionsByDate(selectedDate).then((rows) => {
      if (!active) return;
      setSessions(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const filteredSessions = useMemo(() => {
    if (yearFilter === 'All Years') return sessions;
    return sessions.filter((s) => s.year_level === yearFilter);
  }, [sessions, yearFilter]);

  const summary = useMemo(() => {
    const totalPresent = filteredSessions.reduce((acc, s) => acc + s.present_count, 0);
    const totalAbsent = filteredSessions.reduce((acc, s) => acc + s.absent_count, 0);
    const totalStudents = totalPresent + totalAbsent;
    const avgPercent = totalStudents > 0 ? Math.round((totalPresent / totalStudents) * 100) : 0;
    return {
      lectures: filteredSessions.length,
      totalPresent,
      totalAbsent,
      avgPercent,
    };
  }, [filteredSessions]);

  const getBadgeStyle = (pct: number) => {
    if (pct >= 75) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (pct >= 60) return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Header & Date Picker */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-blue-900" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Daily Lecture Attendance
            </h3>
            <p className="text-xs text-slate-500">
              Every lecture submitted by faculty across your branch (1st to 4th Year).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[38px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-900"
          />
        </div>
      </div>

      {/* Year Filter Pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {YEAR_FILTERS.map((year) => (
          <button
            key={year}
            type="button"
            onClick={() => setYearFilter(year)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              yearFilter === year
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {year}
          </button>
        ))}
      </div>

      {/* Summary Strip */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">Lectures Taken</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.lectures}</p>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">Avg Attendance</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{summary.avgPercent}%</p>
        </div>
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
          <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Total Present
          </p>
          <p className="mt-1 text-lg font-semibold text-emerald-900">{summary.totalPresent}</p>
        </div>
        <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
          <p className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
            <Users className="h-3.5 w-3.5" /> Total Absent
          </p>
          <p className="mt-1 text-lg font-semibold text-rose-900">{summary.totalAbsent}</p>
        </div>
      </div>

      {/* Sessions Table */}
      {loading ? (
        <p className="py-6 text-center text-xs text-slate-500">Loading daily attendance...</p>
      ) : filteredSessions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 py-8 text-center">
          <p className="text-xs font-medium text-slate-600">
            No lectures recorded for {selectedDate} ({yearFilter}).
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Attendance sessions appear here automatically once faculty submit a lecture.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Class</th>
                <th className="py-2 pr-3 font-medium">Subject &amp; Slot</th>
                <th className="py-2 pr-3 font-medium">Faculty</th>
                <th className="py-2 pr-3 font-medium">Present / Total</th>
                <th className="py-2 text-right font-medium">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSessions.map((s) => {
                const total = s.present_count + s.absent_count;
                const pct = total > 0 ? Math.round((s.present_count / total) * 100) : 0;
                const isExpanded = expandedId === s.id;
                const records = s.student_records ?? [];
                const presentStudents = records.filter((r) => r.status === 'present');
                const absentStudents = records.filter((r) => r.status === 'absent');
                return (
                  <Fragment key={s.id}>
                  <tr
                    onClick={() => setExpandedId(isExpanded ? null : s.id)}
                    className="cursor-pointer transition hover:bg-slate-50"
                    title="Click to view present and absent students"
                  >
                    <td className="py-2.5 pr-3">
                      <span className="font-medium text-slate-900">{s.classroom_name}</span>
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {s.year_level}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">
                      <div className="font-medium">{s.subject_name}</div>
                      <div className="text-[11px] text-slate-400">{s.lecture_slot}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{s.faculty_name}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">
                      {s.present_count} / {total}
                    </td>
                    <td className="py-2.5 text-right">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getBadgeStyle(
                          pct
                        )}`}
                      >
                        {pct}%
                      </span>
                    </td>
                                    </tr>
                  {isExpanded && (
                    <tr className="bg-slate-50/80">
                      <td colSpan={5} className="px-4 py-3">
                        {records.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No individual student snapshot saved for this lecture. Lock a new attendance session as Faculty to see present/absent names here.
                          </p>
                        ) : (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                                Present ({presentStudents.length})
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {presentStudents.length === 0 ? (
                                  <span className="text-xs text-emerald-700/70">None</span>
                                ) : (
                                  presentStudents.map((st, idx) => (
                                    <span
                                      key={`${st.rollNo}-${idx}`}
                                      className="rounded-md bg-white px-2 py-1 text-xs font-medium text-emerald-900 shadow-2xs ring-1 ring-emerald-200"
                                    >
                                      {st.rollNo} · {st.name}
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>
                            <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-rose-800">
                                Absent ({absentStudents.length})
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {absentStudents.length === 0 ? (
                                  <span className="text-xs text-rose-700/70">None</span>
                                ) : (
                                  absentStudents.map((st, idx) => (
                                    <span
                                      key={`${st.rollNo}-${idx}`}
                                      className="rounded-md bg-white px-2 py-1 text-xs font-medium text-rose-900 shadow-2xs ring-1 ring-rose-200"
                                    >
                                      {st.rollNo} · {st.name}
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

