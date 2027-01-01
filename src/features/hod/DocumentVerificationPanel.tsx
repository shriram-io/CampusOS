import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, X } from 'lucide-react';
import { fetchInstitutionClasses, type ClassItem } from '../../lib/classes';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface StudentDocRow {
  id: string;
  fullName: string;
  rollNo: string;
  classId: string;
  className: string;
  documents: { key: string; label: string; verified: boolean }[];
}

const DEFAULT_DOCS = [
  { key: 'id_proof', label: 'College ID / Aadhar Proof', verified: false },
  { key: 'marksheet', label: 'Previous Semester Marksheet', verified: false },
  { key: 'fee_receipt', label: 'Admission Fee Receipt', verified: false },
];

export function DocumentVerificationPanel() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [students, setStudents] = useState<StudentDocRow[]>([]);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const classRows = await fetchInstitutionClasses();
      if (!active) return;
      setClasses(classRows);
      if (classRows.length > 0) {
        setSelectedClassId((prev) => prev || classRows[0].id);
      }

      if (isSupabaseConfigured && supabase) {
        const { data: enrollments } = await supabase
          .from('enrollments')
          .select('classroom_id, profiles:student_id ( id, full_name, roll_no )');

        if (active && enrollments) {
          const classMap = new Map(classRows.map((c) => [c.id, c.name]));
          const mapped: StudentDocRow[] = enrollments
            .map((row: any) => {
              const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
              if (!p?.id) return null;
              return {
                id: p.id,
                fullName: p.full_name || 'Unnamed Student',
                rollNo: p.roll_no || '—',
                classId: row.classroom_id,
                className: classMap.get(row.classroom_id) || row.classroom_id,
                documents: DEFAULT_DOCS.map((d) => ({ ...d })),
              };
            })
            .filter(Boolean) as StudentDocRow[];
          setStudents(mapped);
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const visibleStudents = useMemo(() => {
    if (!selectedClassId) return students;
    return students.filter((s) => s.classId === selectedClassId);
  }, [students, selectedClassId]);

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? null;

  const hasMissingDocs = (s: StudentDocRow) => s.documents.some((d) => !d.verified);

  const toggleVerifyDoc = (studentId: string, docKey: string) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              documents: s.documents.map((d) =>
                d.key === docKey ? { ...d, verified: !d.verified } : d
              ),
            }
          : s
      )
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Document Verification Queue</h2>
            <p className="text-xs text-slate-500">
              Select a class to inspect students. A red dot marks pending documents.
            </p>
          </div>
        </div>
      </div>

      {/* Class Selector Buttons */}
      <div className="mb-4 flex flex-wrap gap-2">
        {classes.length === 0 ? (
          <p className="text-xs text-slate-500">No classes found. Add a class in the Class Assignment Matrix.</p>
        ) : (
          classes.map((cls) => {
            const active = selectedClassId === cls.id;
            const pendingCount = students.filter(
              (s) => s.classId === cls.id && hasMissingDocs(s)
            ).length;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => {
                  setSelectedClassId(cls.id);
                  setActiveStudentId(null);
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{cls.name}</span>
                {pendingCount > 0 && (
                  <span
                    className={`inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-semibold ${
                      active ? 'bg-rose-400 text-white' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Student List */}
      {loading ? (
        <p className="py-6 text-center text-xs text-slate-500">Loading students...</p>
      ) : visibleStudents.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          No students enrolled in this class yet.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {visibleStudents.map((student) => {
            const flagged = hasMissingDocs(student);
            return (
              <button
                key={student.id}
                type="button"
                onClick={() => setActiveStudentId(student.id)}
                className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-50"
              >
                <div className="flex items-center gap-2.5">
                  {flagged ? (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500"
                      title="Pending documents"
                    />
                  ) : (
                    <span className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-xs font-medium text-slate-900">{student.fullName}</p>
                    <p className="text-[11px] text-slate-500">
                      {student.rollNo} • {student.className}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-slate-500">
                  {flagged ? 'Review docs →' : 'Cleared'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Student Document Drawer / Modal */}
      {activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{activeStudent.fullName}</h3>
                <p className="text-xs text-slate-500">
                  {activeStudent.rollNo} • {activeStudent.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudentId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {activeStudent.documents.map((doc) => (
                <div
                  key={doc.key}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-4 w-4 ${doc.verified ? 'text-emerald-600' : 'text-slate-300'}`}
                    />
                    <span className="text-xs font-medium text-slate-800">{doc.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleVerifyDoc(activeStudent.id, doc.key)}
                    className={`rounded-lg px-3 py-1 text-[11px] font-medium transition ${
                      doc.verified
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {doc.verified ? 'Verified' : 'Verify'}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveStudentId(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
