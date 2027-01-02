import { NoticesFeed } from './components/NoticesFeed';
import { DocumentVerificationPanel } from './features/hod/DocumentVerificationPanel';
import { NoticeComposerPanel } from './features/hod/NoticeComposerPanel';
import { InviteFacultyPanel } from './features/hod/InviteFacultyPanel';
import { FeesLedgerPanel as HodFeesLedgerPanel } from './features/hod/FeesLedgerPanel';
import { useEffect, useMemo, useState } from 'react';
import { fetchLiveStudents } from './lib/roster';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  AlertCircle,
  
  Bell,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Search,
  LogOut, User,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Download } from 'lucide-react';
import { SiteFooter } from './components/SiteFooter';
import { PrivacyPolicyPage, TermsOfServicePage, NotFoundPage } from './components/LegalPages';
import { OtpAuthScreen } from './components/OtpAuthScreen';
import { WhatIfSimulator } from './features/attendance/WhatIfSimulator';
import { SubjectBreakdown } from './features/attendance/SubjectBreakdown';
import { DocumentVaultPanel } from './features/documents/DocumentVaultPanel';
import { NoticesPanel, type NoticeItem } from './features/notices/NoticesPanel';
import { ClassAssignmentMatrix } from './features/hod/ClassAssignmentMatrix';
import { StaffInvitePanel } from './features/hod/StaffInvitePanel';
import { InstitutionSettingsPanel } from './features/hod/InstitutionSettingsPanel';
import { DailyAttendanceOverview } from './features/hod/DailyAttendanceOverview';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { FeesLedgerPanel, type FeePayment } from './features/fees/FeesLedgerPanel';
import { LectureSheet } from './features/attendance/LectureSheet';
import { computeEligibility } from './lib/eligibility';
import { LeaveRequestPanel, type LeaveRequest } from './features/attendance/LeaveRequestPanel';
import { BulkImportBar } from './features/attendance/BulkImportBar';
import { exportBatchCsv } from './lib/csvUtils';
import { StatCard } from './components/StatCard';
import { calculateAttendance } from './lib/attendanceEngine';
import {
  DEFAULT_POLICY,
  INITIAL_DOCUMENTS,
  INITIAL_NOTICES,
  INITIAL_STUDENTS,
} from './lib/mockData';
import type {
  AttendancePolicy,
  AttendanceStatus,
  InstituteMode,
  PolicyMode,
  SessionType,
  StudentRecord,
  UserRole,
} from './types';

export function App() {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [instituteMode, setInstituteMode] = useState<InstituteMode>('college');
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    (async () => {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId || !active) return;
      const { data: profile } = await supabase
        .from('profiles')
        .select('institution_id')
        .eq('id', userId)
        .maybeSingle();
      if (!profile?.institution_id || !active) return;
      const { data: inst } = await supabase
        .from('institutions')
        .select('institute_mode')
        .eq('id', profile.institution_id)
        .maybeSingle();
      if (active && inst?.institute_mode && ['college', 'school', 'coaching'].includes(inst.institute_mode)) {
        setInstituteMode(inst.institute_mode as InstituteMode);
      }
    })();
    return () => { active = false; };
  }, []);
  const [policy, setPolicy] = useState<AttendancePolicy>(DEFAULT_POLICY);
  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const availableClasses = Array.from(new Set(students.map((s) => s.classId).filter(Boolean))).sort();
  useEffect(() => {
  if (!isSupabaseConfigured || !role) return;

  let cancelled = false;
  (async () => {
    const liveStudents = await fetchLiveStudents();
    if (cancelled || liveStudents.length === 0) return;

    setStudents(
  liveStudents.map((s) => ({
    id: s.id,
    rollNo: s.roll_no,
    name: s.full_name,
    email: s.email,
    classId: s.classroom_id,
    counts: {
      theoryAttended: 0,
      theoryTotal: 0,
      practicalAttended: 0,
      practicalTotal: 0,
    },
    feesTotal: s.fees_total,
    feesPaid: s.fees_paid,
  }))
);
  })();

  return () => {
    cancelled = true;
  };
}, [role]);
  const [sessionType, setSessionType] = useState<SessionType>('theory');
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(INITIAL_STUDENTS.map((s) => [s.id, 'present']))
  );
  const [toast, setToast] = useState<string | null>(null);
  const [documents, setDocuments] = useState(INITIAL_DOCUMENTS);
  const [feePayments, setFeePayments] = useState<FeePayment[]>([
    {
      id: 'fp-1',
      receiptNo: 'RCPT-2026-001',
      amount: 45000,
      paidOn: '2026-08-12',
      note: 'Semester I tuition installment',
    },
    {
      id: 'fp-2',
      receiptNo: 'RCPT-2026-002',
      amount: 15000,
      paidOn: '2026-10-05',
      note: 'Lab & exam fee installment',
    },
  ]);

  const handleAddFeePayment = (payment: Omit<FeePayment, 'id'>) => {
    setFeePayments((prev) => [...prev, { ...payment, id: 'fp-' + Date.now() }]);
    setToast('Recorded payment: ' + payment.receiptNo);
    setTimeout(() => setToast(null), 3000);
  };

  const [notices, setNotices] = useState<NoticeItem[]>([
    {
      id: 'n-1',
      title: 'SY-CSE-A Practical Submission Deadline',
      category: 'Assignment',
      author: 'HOD Office',
      date: '2026-12-28',
      body: 'Submit Data Structures lab journals before Friday 4:00 PM.',
    },
    {
      id: 'n-2',
      title: 'Minimum 75% Attendance Policy Reminder',
      category: 'Circular',
      author: 'HOD Office',
      date: '2026-12-26',
      body: 'Verify your Theory and Practical percentages before end-sem form filling.',
    },
  ]);

  const handleAddNotice = (notice: NoticeItem) => {
    setNotices((prev) => [notice, ...prev]);
    setToast('Posted notice: ' + notice.title);
    setTimeout(() => setToast(null), 3000);
  };

  const handleDeleteNotice = (id: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
    setToast('Notice removed.');
    setTimeout(() => setToast(null), 3000);
  };

  const handleUploadDocument = (doc: (typeof INITIAL_DOCUMENTS)[number]) => {
    setDocuments((prev) => [doc, ...prev]);
    setToast(`Uploaded ${doc.name} (Pending HOD verification).`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleVerifyDocument = (id: string) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, verified: true } : d)));
    setToast('Document verified.');
    setTimeout(() => setToast(null), 3000);
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setToast('Document removed.');
    setTimeout(() => setToast(null), 3000);
  };
  const [legalPage, setLegalPage] = useState<'none' | 'privacy' | 'terms' | '404'>(() => { const p = window.location.pathname; if (p === '/privacy') return 'privacy'; if (p === '/terms') return 'terms'; if (p === '/' || p === '') return 'none'; return '404'; });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Eligible' | 'At Risk' | 'Critical'>('All');
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([
    {
      id: 'lr-1',
      studentId: 's2',
      studentName: 'Meera Kulkarni',
      rollNo: 'CS-202',
      type: 'OD',
      sessionType: 'theory',
      sessionsCount: 2,
      date: '2026-12-27',
      reason: 'Represented college at regional coding hackathon',
      status: 'pending',
    },
  ]);

  const handleBulkImport = (newStudents: StudentRecord[]) => {
    setStudents((prev) => [...prev, ...newStudents]);
    setMarks((prev) => ({
      ...prev,
      ...Object.fromEntries(newStudents.map((s) => [s.id, 'present' as AttendanceStatus])),
    }));
    setToast(`Imported ${newStudents.length} students into SY-CSE-A.`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleLeaveSubmit = (req: Omit<LeaveRequest, 'id' | 'status'>) => {
    const newReq: LeaveRequest = {
      ...req,
      id: `lr-${Date.now()}`,
      status: 'pending',
    };
    setLeaveRequests((prev) => [newReq, ...prev]);
    setToast('Leave / OD request submitted for approval.');
    setTimeout(() => setToast(null), 3000);
  };

  const handleLeaveAction = (id: string, decision: 'approved' | 'rejected') => {
    const target = leaveRequests.find((r) => r.id === id);
    if (!target || target.status !== 'pending') return;

    setLeaveRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: decision } : r))
    );

    if (decision === 'approved') {
      setStudents((prev) =>
        prev.map((student) => {
          if (student.id !== target.studentId) return student;
          if (target.sessionType === 'theory') {
            return {
              ...student,
              counts: {
                ...student.counts,
                theoryAttended: student.counts.theoryAttended + target.sessionsCount,
                theoryTotal: student.counts.theoryTotal + target.sessionsCount,
              },
            };
          }
          return {
            ...student,
            counts: {
              ...student.counts,
              practicalAttended: student.counts.practicalAttended + target.sessionsCount,
              practicalTotal: student.counts.practicalTotal + target.sessionsCount,
            },
          };
        })
      );
      setToast(`Approved ${target.studentName}'s ${target.type} (+${target.sessionsCount} ${target.sessionType}).`);
    } else {
      setToast(`Rejected ${target.studentName}'s ${target.type} request.`);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const selectedStudent = students[1] ?? students[0]; // Meera Kulkarni (borderline example)

  const evaluated = useMemo(
    () =>
      students.map((student) => ({
        student,
        result: calculateAttendance(student.counts, policy),
      })),
    [students, policy]
  );

  const filteredEvaluated = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluated.filter(({ student, result }) => {
      const matchesQuery =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.rollNo.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || result.statusLabel === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [evaluated, searchQuery, statusFilter]);

  const classStats = useMemo(() => {
    const avgPct =
      evaluated.reduce((sum, item) => sum + item.result.overallPct, 0) /
      Math.max(1, evaluated.length);
    const eligibleCount = evaluated.filter((item) => item.result.isEligible).length;
    const totalPendingFees = students.reduce(
      (sum, s) => sum + (s.feesTotal - s.feesPaid),
      0
    );
    return {
      avgPct: avgPct.toFixed(1),
      eligibleCount,
      atRiskCount: students.length - eligibleCount,
      totalPendingFees,
    };
  }, [evaluated, students]);

  const handleLockAttendance = async () => {
    let presentCount = 0;
    let absentCount = 0;

    setStudents((prev) =>
      prev.map((student) => {
        const status = marks[student.id] ?? 'present';
        const isPresent =
          status === 'present' ||
          (status === 'late' && policy.countLateAsPresent) ||
          (status === 'od' && policy.countOdAsPresent);

        if (isPresent) presentCount += 1;
        else absentCount += 1;

        if (sessionType === 'theory') {
          return {
            ...student,
            counts: {
              ...student.counts,
              theoryTotal: student.counts.theoryTotal + 1,
              theoryAttended: student.counts.theoryAttended + (isPresent ? 1 : 0),
            },
          };
        }
        return {
          ...student,
          counts: {
            ...student.counts,
            practicalTotal: student.counts.practicalTotal + 1,
            practicalAttended: student.counts.practicalAttended + (isPresent ? 1 : 0),
          },
        };
      })
    );

    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (userId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('institution_id, full_name')
          .eq('id', userId)
          .single();

        const targetClass =
          selectedClassFilter !== 'ALL'
            ? selectedClassFilter
            : students[0]?.classId ?? '';

        if (profile?.institution_id && targetClass) {
          const { error } = await supabase.from('attendance_sessions').insert({
            institution_id: profile.institution_id,
            classroom_id: targetClass,
            subject_name: `${sessionType.toUpperCase()} Lecture`,
            faculty_name: profile.full_name || 'Faculty',
            session_date: new Date().toISOString().slice(0, 10),
            lecture_slot: sessionType === 'theory' ? 'Theory' : 'Practical',
            present_count: presentCount,
            absent_count: absentCount,
            created_by: userId,
          });

          if (error) {
            console.error('Failed to save attendance session:', error.message);
            setToast(`Locked locally, DB save failed: ${error.message}`);
            setTimeout(() => setToast(null), 5000);
            return;
          }
        } else {
          console.warn('Missing institution_id or targetClass for attendance_sessions insert', {
            institution_id: profile?.institution_id,
            targetClass,
          });
        }
      }
    }

    setToast(`Locked ${sessionType.toUpperCase()} attendance (${presentCount} present, ${absentCount} absent).`);
    setTimeout(() => setToast(null), 3000);
  };

  const studentEval = calculateAttendance(selectedStudent.counts, policy);

  if (legalPage === '404') {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <div className="flex-1">
          <NotFoundPage
            onBack={() => {
              window.history.pushState({}, '', '/');
              setLegalPage('none');
            }}
          />
        </div>
        <SiteFooter onNavigate={setLegalPage} />
      </div>
    );
  }

  if (legalPage === 'privacy') {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <div className="flex-1"><PrivacyPolicyPage onBack={() => setLegalPage('none')} /></div>
        <SiteFooter onNavigate={setLegalPage} />
      </div>
    );
  }

  if (legalPage === 'terms') {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <div className="flex-1"><TermsOfServicePage onBack={() => setLegalPage('none')} /></div>
        <SiteFooter onNavigate={setLegalPage} />
      </div>
    );
  }

  if (!role) {
    return (
      <OtpAuthScreen
        onAuthenticated={({ role: nextRole, fullName, newStudent }) => {
          if (newStudent) {
            setStudents((prev) => [newStudent, ...prev]);
            setToast(`Welcome ${fullName}! Added to HOD student roster.`);
            setTimeout(() => setToast(null), 4000);
          }
          setRole(nextRole);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900">CampusOS</h1>
              <p className="text-xs text-slate-500 capitalize">{instituteMode} Workspace • {selectedClassFilter === 'ALL' ? 'All Classes' : selectedClassFilter}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Institute Mode Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(['college', 'school', 'coaching'] as InstituteMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setInstituteMode(mode)}
                  className={`rounded-md px-2.5 py-1.5 font-medium capitalize transition ${
                    instituteMode === mode
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Active Role Badge & Sign Out */}
            <span className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-semibold uppercase text-slate-700">
              {role}
            </span>
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <User className="h-3.5 w-3.5" />
              Edit Profile
            </button>
            <button
              onClick={() => setRole(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        {toast && (
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </div>
        )}

        {/* HOD VIEW */}
        {role === 'hod' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Class Average"
                value={`${classStats.avgPct}%`}
                hint={`Policy: ${policy.mode} (${policy.requiredOverallPct}% min)`}
                icon={<Users className="h-5 w-5" />}
              />
              <StatCard
                label="Eligible Students"
                value={classStats.eligibleCount}
                hint={`Out of ${students.length} total`}
                icon={<ShieldCheck className="h-5 w-5" />}
                tone="emerald"
              />
              <StatCard
                label="At Risk / Below Goal"
                value={classStats.atRiskCount}
                hint="Needs attendance recovery"
                icon={<AlertCircle className="h-5 w-5" />}
                tone={classStats.atRiskCount > 0 ? 'rose' : 'emerald'}
              />
              <StatCard
                label="Pending Fees"
                value={`₹${classStats.totalPendingFees.toLocaleString('en-IN')}`}
                hint="Across enrolled batch"
                icon={<Wallet className="h-5 w-5" />}
                tone="amber"
              />
            </div>

            {/* Policy Configuration */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Attendance Calculation Policy</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Switch rules anytime—every student percentage and eligibility status updates instantaneously.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                  {(['combined', 'weighted', 'separate'] as PolicyMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setPolicy((p) => ({ ...p, mode }))}
                      className={`rounded-md px-3 py-1.5 font-medium capitalize transition ${
                        policy.mode === mode
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Student Overview Table */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-slate-900">Batch Attendance &amp; Fee Ledger</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedClassFilter('ALL')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                        selectedClassFilter === 'ALL'
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      All Classes
                    </button>
                    {availableClasses.map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setSelectedClassFilter(cls)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                          selectedClassFilter === cls
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BulkImportBar onImport={handleBulkImport} />
                    <button
                    onClick={() => exportBatchCsv(students, policy)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50 px-6 py-3">
                <div className="relative w-full max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, roll no, or email..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-slate-900"
                  />
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                  {(['All', 'Eligible', 'At Risk', 'Critical'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        statusFilter === status
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Roll No</th>
                      <th className="px-6 py-3">Student</th>
                      <th className="px-6 py-3">Theory</th>
                      <th className="px-6 py-3">Practical</th>
                      <th className="px-6 py-3">Overall</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Fees Pending</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEvaluated.map(({ student, result }) => (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-500">{student.rollNo}</td>
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          {student.name}
                          {student.classId && (
                            <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              {student.classId}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-slate-600">
                          {student.counts.theoryAttended}/{student.counts.theoryTotal} ({result.theoryPct}%)
                        </td>
                        <td className="px-6 py-3.5 text-slate-600">
                          {student.counts.practicalAttended}/{student.counts.practicalTotal} ({result.practicalPct}%)
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-slate-900">{result.overallPct}%</td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              result.isEligible
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {result.statusLabel}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-medium text-slate-700">
                          ₹{(student.feesTotal - student.feesPaid).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <LeaveRequestPanel
              role="hod"
              requests={leaveRequests}
              onAction={handleLeaveAction}
            />

            <DocumentVaultPanel
              role="hod"
              documents={documents}
              onVerify={handleVerifyDocument}
              onDelete={handleDeleteDocument}
            />

            <NoticesPanel role="hod" notices={notices} onAdd={handleAddNotice} onDelete={handleDeleteNotice} />

            <ClassAssignmentMatrix />

            <StaffInvitePanel />

            <InstitutionSettingsPanel />

            <DocumentVerificationPanel />
        <NoticeComposerPanel />
        <InviteFacultyPanel />
        <HodFeesLedgerPanel />
        <DailyAttendanceOverview />

            <FeesLedgerPanel
              role="hod"
              studentName={selectedStudent.name}
              totalFee={selectedStudent.feesTotal}
              payments={feePayments}
              onAddPayment={handleAddFeePayment}
            />
          </div>
        )}

        {/* FACULTY VIEW */}
        {role === 'faculty' && (
          <div className="space-y-6">
            <NoticesFeed role="faculty" />
            <NoticesFeed role="faculty" />
            <LectureSheet
              students={students}
              onSubmitLecture={({ subjectCode, lectureDate, slot }) => {
                setToast('Saved ' + subjectCode + ' (' + lectureDate + ', ' + slot + ')');
                setTimeout(() => setToast(null), 3500);
              }}
            />
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Mark Classroom Attendance</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Assigned Class: SY-CSE-A • Toggle Theory or Practical and lock the session.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                    {(['theory', 'practical'] as SessionType[]).map((type) => (
                      <button
                        key={type}
                        onClick={() => setSessionType(type)}
                        className={`rounded-md px-3 py-1.5 font-medium capitalize transition ${
                          sessionType === type
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleLockAttendance}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    Save &amp; Lock Attendance
                  </button>
                </div>
              </div>

              <div className="mt-6 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {students.map((student) => (
                  <div
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        <span className="mr-2 font-mono text-xs text-slate-400">{student.rollNo}</span>
                        {student.name}
                      </p>
                    </div>
                    <div className="inline-flex gap-1.5">
                      {(['present', 'absent', 'late', 'od'] as AttendanceStatus[]).map((status) => (
                        <button
                          key={status}
                          onClick={() => setMarks((prev) => ({ ...prev, [student.id]: status }))}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold uppercase transition ${
                            marks[student.id] === status
                              ? status === 'present'
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : status === 'absent'
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-amber-500 bg-amber-500 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <LeaveRequestPanel
              role="faculty"
              requests={leaveRequests}
              onAction={handleLeaveAction}
            />
          </div>
        )}

        {/* STUDENT VIEW */}
        {role === 'student' && (
          <div className="space-y-6">
            <NoticesFeed role="student" />
            <NoticesFeed role="student" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Overall Attendance"
                value={`${studentEval.overallPct}%`}
                hint={studentEval.statusLabel}
                icon={<Building2 className="h-5 w-5" />}
                tone={studentEval.isEligible ? 'emerald' : 'rose'}
              />
              <StatCard
                label="Theory Lectures"
                value={`${selectedStudent.counts.theoryAttended}/${selectedStudent.counts.theoryTotal}`}
                hint={
                  studentEval.lecturesNeededTheory > 0
                    ? `Attend next ${studentEval.lecturesNeededTheory} to hit ${policy.requiredTheoryPct}%`
                    : `Safe buffer: ${studentEval.bufferTheory} lectures`
                }
                icon={<BookOpen className="h-5 w-5" />}
              />
              <StatCard
                label="Practicals"
                value={`${selectedStudent.counts.practicalAttended}/${selectedStudent.counts.practicalTotal}`}
                hint={
                  studentEval.lecturesNeededPractical > 0
                    ? `Attend next ${studentEval.lecturesNeededPractical} to hit ${policy.requiredPracticalPct}%`
                    : `Safe buffer: ${studentEval.bufferPractical} labs`
                }
                icon={<ClipboardCheck className="h-5 w-5" />}
              />
              <StatCard
                label="Pending Fees"
                value={`₹${(selectedStudent.feesTotal - selectedStudent.feesPaid).toLocaleString('en-IN')}`}
                hint={`Paid ₹${selectedStudent.feesPaid.toLocaleString('en-IN')} of ₹${selectedStudent.feesTotal.toLocaleString('en-IN')}`}
                icon={<Wallet className="h-5 w-5" />}
                tone="amber"
              />
            </div>

            {(() => {
              const totalAttended = selectedStudent.counts.theoryAttended + selectedStudent.counts.practicalAttended;
              const totalConducted = selectedStudent.counts.theoryTotal + selectedStudent.counts.practicalTotal;
              const elig = computeEligibility(totalAttended, totalConducted, 75);
              const bannerStyle =
                elig.band === 'safe'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : elig.band === 'borderline'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900';
              return (
                <div className={`rounded-xl border px-4 py-3 text-xs ${bannerStyle}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      Eligibility Status: {elig.label} ({elig.percentage}%)
                    </span>
                    <span className="tabular-nums font-medium">{elig.actionMessage}</span>
                  </div>
                </div>
              );
            })()}

            <SubjectBreakdown policy={policy} />

            <WhatIfSimulator baseCounts={selectedStudent.counts} policy={policy} />

            <LeaveRequestPanel
              role="student"
              requests={leaveRequests}
              currentStudent={{
                id: selectedStudent.id,
                name: selectedStudent.name,
                rollNo: selectedStudent.rollNo,
              }}
              onSubmit={handleLeaveSubmit}
            />

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Notices */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-slate-600" />
                  <h2 className="text-sm font-semibold text-slate-900">Notices &amp; Assignments</h2>
                </div>
                <div className="mt-4 space-y-3">
                  {INITIAL_NOTICES.map((notice) => (
                    <div key={notice.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {notice.category}
                        </span>
                        <span className="text-[11px] text-slate-500">{notice.date}</span>
                      </div>
                      <p className="mt-2 text-sm font-medium text-slate-900">{notice.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {notice.subject} • {notice.postedBy}
                        {notice.dueDate ? ` • Due ${notice.dueDate}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
              <DocumentVaultPanel
                role="student"
                documents={documents}
                onUpload={handleUploadDocument}
              />

              <NoticesPanel role="student" notices={notices} />

              <FeesLedgerPanel
                role="student"
                studentName={selectedStudent.name}
                totalFee={selectedStudent.feesTotal}
                payments={feePayments}
              />
            </div>
          </div>
        )}
      </main>

      <SiteFooter onNavigate={setLegalPage} />
      <ProfileSettingsModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        role={role}
        userEmail=""
      />
    </div>
  );
}

export default App;































