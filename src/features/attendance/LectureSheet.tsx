import { useState } from 'react';
import { CheckCheck, ClipboardCheck, Clock } from 'lucide-react';
import type { StudentRecord } from '../../types';

export type MarkStatus = 'present' | 'absent' | 'od_leave';

interface LectureSheetProps {
  students: StudentRecord[];
  onSubmitLecture?: (payload: {
    subjectCode: string;
    lectureDate: string;
    slot: string;
    topic: string;
    marks: Record<string, MarkStatus>;
    submittedAt: string;
  }) => void;
}

const SUBJECT_OPTIONS = [
  { code: 'CS301', label: 'CS301 — Data Structures & Algorithms' },
  { code: 'MA302', label: 'MA302 — Engineering Mathematics III' },
  { code: 'CS303', label: 'CS303 — Computer Architecture' },
];

export function LectureSheet({ students, onSubmitLecture }: LectureSheetProps) {
  const [subjectCode, setSubjectCode] = useState(SUBJECT_OPTIONS[0].code);
  const [lectureDate, setLectureDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState('Slot 1 (09:00 AM)');
  const [topic, setTopic] = useState('');
  const [marks, setMarks] = useState<Record<string, MarkStatus>>(() =>
    Object.fromEntries(students.map((s) => [s.id, 'present' as MarkStatus]))
  );
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const handleMarkAllPresent = () => {
    setMarks(Object.fromEntries(students.map((s) => [s.id, 'present' as MarkStatus])));
  };

  const setStudentMark = (studentId: string, status: MarkStatus) => {
    setMarks((prev) => ({ ...prev, [studentId]: status }));
  };

  const presentCount = students.filter((s) => (marks[s.id] ?? 'present') === 'present').length;
  const absentCount = students.filter((s) => marks[s.id] === 'absent').length;
  const odCount = students.filter((s) => marks[s.id] === 'od_leave').length;

  const handleSubmit = () => {
    const submittedAt = new Date().toISOString();
    onSubmitLecture?.({
      subjectCode,
      lectureDate,
      slot,
      topic: topic.trim(),
      marks,
      submittedAt,
    });
    setSubmittedNotice(
      `Saved ${subjectCode} (${lectureDate}, ${slot}) — ${presentCount} P, ${absentCount} A, ${odCount} OD. Editable for 24h.`
    );
    setTimeout(() => setSubmittedNotice(null), 4000);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 rounded-t-xl border-b border-slate-200 bg-white/95 p-4 backdrop-blur-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-slate-800" />
            <h2 className="text-sm font-semibold text-slate-900">Mobile Lecture Attendance Sheet</h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            <Clock className="h-3 w-3" />
            24h edit window
          </span>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={subjectCode}
            onChange={(e) => setSubjectCode(e.target.value)}
            className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-slate-900"
          >
            {SUBJECT_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={lectureDate}
            onChange={(e) => setLectureDate(e.target.value)}
            className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 tabular-nums outline-none focus:border-slate-900"
          />

          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-slate-900"
          >
            <option>Slot 1 (09:00 AM)</option>
            <option>Slot 2 (10:00 AM)</option>
            <option>Slot 3 (11:15 AM)</option>
            <option>Slot 4 (02:00 PM)</option>
          </select>

          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic taught (optional)"
            className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-slate-900"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            Tap <strong className="text-slate-700">P / A / OD</strong> for each student (44px targets).
          </p>
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 transition hover:bg-slate-100"
          >
            <CheckCheck className="h-4 w-4 text-emerald-600" />
            Mark All Present
          </button>
        </div>
      </div>

      {/* Scrollable Student Rows */}
      <div className="divide-y divide-slate-100">
        {students.map((student) => {
          const current = marks[student.id] ?? 'present';
          return (
            <div
              key={student.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-[140px]">
                <p className="font-mono text-[11px] text-slate-400 tabular-nums">{student.rollNo}</p>
                <p className="text-sm font-medium text-slate-900">{student.name}</p>
              </div>

              <div className="flex items-center gap-1.5" role="group" aria-label={`Attendance for ${student.name}`}>
                <button
                  type="button"
                  onClick={() => setStudentMark(student.id, 'present')}
                  className={`min-h-[44px] min-w-[44px] rounded-lg px-3 text-xs font-semibold transition ${
                    current === 'present'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  P
                </button>
                <button
                  type="button"
                  onClick={() => setStudentMark(student.id, 'absent')}
                  className={`min-h-[44px] min-w-[44px] rounded-lg px-3 text-xs font-semibold transition ${
                    current === 'absent'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => setStudentMark(student.id, 'od_leave')}
                  className={`min-h-[44px] min-w-[48px] rounded-lg px-3 text-xs font-semibold transition ${
                    current === 'od_leave'
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  OD
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sticky Bottom Submit Bar */}
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50/95 p-4 backdrop-blur-xs">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums">
          <span className="text-emerald-700">Present: {presentCount}</span>
          <span className="text-rose-700">Absent: {absentCount}</span>
          <span className="text-amber-700">OD: {odCount}</span>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="min-h-[44px] rounded-lg bg-slate-900 px-5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          Submit Lecture Sheet
        </button>
      </div>

      {submittedNotice && (
        <div className="border-t border-emerald-100 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {submittedNotice}
        </div>
      )}
    </section>
  );
}
