import { useEffect, useState } from 'react';
import { BookOpen, UserPlus } from 'lucide-react';
import { fetchInstitutionClasses, type ClassItem } from '../../lib/classes';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface FacultyMember {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  assigned_class_id: string | null;
  assigned_subject: string | null;
}

export function InviteFacultyPanel() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const classRows = await fetchInstitutionClasses();
      if (!active) return;
      setClasses(classRows);
      if (classRows.length > 0) setSelectedClassId(classRows[0].id);

      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase
          .from('profiles')
          .select('id, full_name, email, role, assigned_class_id, assigned_subject')
          .in('role', ['faculty', 'hod'])
          .order('full_name', { ascending: true });

        if (active && data) {
          setFaculty(data as FacultyMember[]);
          if (data.length > 0) setSelectedFacultyId(data[0].id);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!selectedFacultyId) {
      setFeedback({ type: 'err', text: 'Select a faculty member.' });
      return;
    }
    if (!selectedClassId) {
      setFeedback({ type: 'err', text: 'Select a class to allocate.' });
      return;
    }
    if (!subjectName.trim()) {
      setFeedback({ type: 'err', text: 'Enter the subject name.' });
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setFeedback({ type: 'err', text: 'Supabase is not configured.' });
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        assigned_class_id: selectedClassId,
        assigned_subject: subjectName.trim(),
      })
      .eq('id', selectedFacultyId);

    setSaving(false);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }

    setFaculty((prev) =>
      prev.map((m) =>
        m.id === selectedFacultyId
          ? {
              ...m,
              assigned_class_id: selectedClassId,
              assigned_subject: subjectName.trim(),
            }
          : m
      )
    );
    setSubjectName('');
    setFeedback({ type: 'ok', text: 'Class & subject allocation saved.' });
  };

  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
          <UserPlus className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Invite Faculty / Staff &amp; Allocation</h2>
          <p className="text-xs text-slate-500">
            Assign each faculty member to a class and subject.
          </p>
        </div>
      </div>

      <form onSubmit={handleAssign} className="grid gap-3 sm:grid-cols-4">
        <select
          value={selectedFacultyId}
          onChange={(e) => setSelectedFacultyId(e.target.value)}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
        >
          {faculty.length === 0 ? (
            <option value="">No faculty found</option>
          ) : (
            faculty.map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name || f.email || 'Unnamed Staff'}
              </option>
            ))
          )}
        </select>

        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
        >
          {classes.length === 0 ? (
            <option value="">No classes available</option>
          ) : (
            classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))
          )}
        </select>

        <input
          type="text"
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          placeholder="Subject (e.g., Data Structures)"
          className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
        />

        <button
          type="submit"
          disabled={saving}
          className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Assign Class & Subject'}
        </button>
      </form>

      {feedback && (
        <div
          className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
            feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
        {faculty.length === 0 ? (
          <p className="py-5 text-center text-xs text-slate-500">No faculty members loaded yet.</p>
        ) : (
          faculty.map((member) => (
            <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  {member.full_name || member.email || 'Unnamed Staff'}
                </p>
                <p className="text-[11px] text-slate-500">{member.email || member.role.toUpperCase()}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {member.assigned_class_id ? (
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800">
                    {classMap.get(member.assigned_class_id) ?? member.assigned_class_id}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">No class</span>
                )}
                {member.assigned_subject && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800">
                    <BookOpen className="h-3 w-3" />
                    {member.assigned_subject}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
