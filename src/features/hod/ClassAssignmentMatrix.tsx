import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { createInstitutionClass, fetchInstitutionClasses } from '../../lib/classes';
import { fetchStaffInvitesFromDb } from '../../lib/staff';
import { BookOpen, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';

export interface ClassRecord {
  id: string;
  name: string;
  semester: string;
  academicYear: string;
  minAttendancePct: number;
}

export interface SubjectAssignment {
  id: string;
  classId: string;
  code: string;
  name: string;
  teacherName: string;
}

const AVAILABLE_TEACHERS = [
  'Prof. S. Nair',
  'Prof. A. Kale',
  'Prof. P. Deshpande',
  'Prof. R. Kulkarni',
];

export function ClassAssignmentMatrix() {
  const [teachers, setTeachers] = useState<string[]>(AVAILABLE_TEACHERS);

  useEffect(() => {
    let active = true;
    fetchStaffInvitesFromDb().then((invites) => {
      if (!active || invites.length === 0) return;
      const liveNames = invites
        .filter((i) => i.role === 'faculty')
        .map((i) => i.full_name);
      if (liveNames.length > 0) {
        setTeachers(Array.from(new Set([...liveNames, ...AVAILABLE_TEACHERS])));
        setTeacherName(liveNames[0]);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const [classes, setClasses] = useState<ClassRecord[]>([
    {
      id: 'cls-se-cse-a',
      name: 'SE-CSE-A',
      semester: 'Sem III',
      academicYear: '2026-27',
      minAttendancePct: 75,
    },
    {
      id: 'cls-se-cse-b',
      name: 'SE-CSE-B',
      semester: 'Sem III',
      academicYear: '2026-27',
      minAttendancePct: 75,
    },
  ]);

  const [subjects, setSubjects] = useState<SubjectAssignment[]>([
    {
      id: 'sub-1',
      classId: 'cls-se-cse-a',
      code: 'CS301',
      name: 'Data Structures & Algorithms',
      teacherName: 'Prof. S. Nair',
    },
    {
      id: 'sub-2',
      classId: 'cls-se-cse-a',
      code: 'MA302',
      name: 'Engineering Mathematics III',
      teacherName: 'Prof. A. Kale',
    },
    {
      id: 'sub-3',
      classId: 'cls-se-cse-b',
      code: 'CS303',
      name: 'Computer Architecture',
      teacherName: 'Prof. P. Deshpande',
    },
  ]);

  const [className, setClassName] = useState('');
  const [semester, setSemester] = useState('Sem III');
  const [threshold, setThreshold] = useState(75);

  const [selectedClassId, setSelectedClassId] = useState('cls-se-cse-a');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [teacherName, setTeacherName] = useState(teachers[0]);
  const [subjectError, setSubjectError] = useState<string | null>(null);

    useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    fetchInstitutionClasses().then((rows) => {
      if (!active || rows.length === 0) return;
      setClasses(
        rows.map((r) => ({
          id: r.id,
          name: r.name,
          year: r.year_level,
          division: r.name.split('-').pop() ?? 'A',
          semester: 'Sem 3',
          academicYear: '2026-27',
          minAttendancePct: 75,
        }))
      );
      setSelectedClassId((prev) => prev || rows[0].id);
    });
    return () => {
      active = false;
    };
  }, []);

useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    supabase
      .from('subjects')
      .select('id, class_id, code, name, teacher_id, profiles ( full_name )')
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return;
        setSubjects(
          data.map((row: any) => ({
            id: row.id,
            classId: row.class_id,
            code: row.code,
            name: row.name,
            teacherName: row.profiles?.full_name ?? 'Unassigned',
          }))
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = className.trim();
    if (!cleanName) return;

    const { item, error } = await createInstitutionClass(cleanName, '2nd Year');
    if (error || !item) {
      setSubjectError(error ?? 'Could not save class.');
      return;
    }

    setSubjectError(null);
    setClasses((prev) => {
      if (prev.some((cls) => cls.id === item.id)) return prev;
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          year: item.year_level,
          division: item.name.split('-').pop() ?? 'A',
          semester: 'Sem 3',
          academicYear: '2026-27',
          minAttendancePct: 75,
        },
      ];
    });
    setSelectedClassId(item.id);
    setClassName('');
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) {
      setSubjectError('Please select a class first.');
      return;
    }
    if (!subjectName.trim()) {
      setSubjectError('Please enter a subject name before assigning.');
      return;
    }
    setSubjectError(null);

    const name = subjectName.trim();
    const code =
      subjectCode.trim().toUpperCase() ||
      name
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4) ||
      'SUB';
    let finalId = `sub-${Date.now()}`;

    if (isSupabaseConfigured && supabase) {
      const { data: teacherProfile } = await supabase
        .from('profiles')
        .select('id')
        .ilike('full_name', teacherName)
        .maybeSingle();

      const { data: inserted } = await supabase
        .from('subjects')
        .insert({
          class_id: selectedClassId,
          code,
          name,
          teacher_id: teacherProfile?.id ?? null,
        })
        .select('id')
        .single();

      if (inserted?.id) finalId = inserted.id;
    }

    setSubjects((prev) => [
      ...prev,
      {
        id: finalId,
        classId: selectedClassId,
        code,
        name,
        teacherName,
      },
    ]);
    setSubjectCode('');
    setSubjectName('');
  };

  const handleRemoveSubject = async (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    if (isSupabaseConfigured && supabase && !id.startsWith('sub-')) {
      await supabase.from('subjects').delete().eq('id', id);
    }
  };

  const activeClass = classes.find((c) => c.id === selectedClassId) ?? classes[0];
  const classSubjects = subjects.filter((s) => s.classId === activeClass?.id);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Class &amp; Teacher Assignment Matrix
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          {classes.length} classes • {subjects.length} active assignments
        </span>
      </div>

      {/* Add Class Form */}
      <form
        onSubmit={handleAddClass}
        className="mt-4 flex flex-wrap items-end gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3.5"
      >
        <div className="min-w-[140px] flex-1">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">New Class</label>
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g., TE-CSE-A"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
          />
        </div>
        <div className="w-28">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Semester</label>
          <input
            type="text"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
          />
        </div>
        <div className="w-28">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Min %</label>
          <input
            type="number"
            min={50}
            max={100}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 tabular-nums outline-none focus:border-slate-900"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Class
        </button>
      </form>

      {/* Class Selector Tabs */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {classes.map((cls) => (
          <button
            key={cls.id}
            type="button"
            onClick={() => setSelectedClassId(cls.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              activeClass?.id === cls.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {cls.name}
            <span className="opacity-70">({cls.minAttendancePct}%)</span>
          </button>
        ))}
      </div>

      {/* Assign Teacher to Subject Form */}
      <form
        onSubmit={handleAddSubject}
        className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"
      >
        <input
          type="text"
          value={subjectCode}
          onChange={(e) => setSubjectCode(e.target.value)}
          placeholder="Code (optional)"
          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
        />
        <input
          type="text"
          value={subjectName}
          onChange={(e) => { setSubjectName(e.target.value); if (subjectError) setSubjectError(null); }}
          placeholder="Subject name"
          className="min-w-[160px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
        />
        <select
          value={teacherName}
          onChange={(e) => setTeacherName(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
        >
          {teachers.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-900 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 transition hover:bg-slate-50"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Assign
        </button>
      </form>
      {subjectError && (
        <p className="mt-2 text-xs font-medium text-rose-600">{subjectError}</p>
      )}

      {/* Active Assignments Table */}
      <div className="mt-3 divide-y divide-slate-100">
        {classSubjects.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            No subjects assigned to {activeClass?.name} yet.
          </p>
        ) : (
          classSubjects.map((sub) => (
            <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <span className="mr-2 font-mono text-[11px] text-slate-400">{sub.code}</span>
                <span className="text-xs font-semibold text-slate-900">{sub.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                  {sub.teacherName}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSubject(sub.id)}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Revoke assignment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}









