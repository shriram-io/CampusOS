import { useState } from 'react';
import { CalendarPlus, Check, Clock, X } from 'lucide-react';
import type { SessionType, UserRole } from '../../types';

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  type: 'Medical' | 'OD' | 'Personal';
  sessionType: SessionType;
  sessionsCount: number;
  date: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface LeaveRequestPanelProps {
  role: UserRole;
  requests: LeaveRequest[];
  currentStudent?: { id: string; name: string; rollNo: string };
  onSubmit?: (req: Omit<LeaveRequest, 'id' | 'status'>) => void;
  onAction?: (id: string, decision: 'approved' | 'rejected') => void;
}

export function LeaveRequestPanel({
  role,
  requests,
  currentStudent,
  onSubmit,
  onAction,
}: LeaveRequestPanelProps) {
  const [type, setType] = useState<'Medical' | 'OD' | 'Personal'>('OD');
  const [sessionType, setSessionType] = useState<SessionType>('theory');
  const [sessionsCount, setSessionsCount] = useState(2);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent || !onSubmit || !reason.trim()) return;
    onSubmit({
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      rollNo: currentStudent.rollNo,
      type,
      sessionType,
      sessionsCount,
      date,
      reason: reason.trim(),
    });
    setReason('');
  };

  const visibleRequests =
    role === 'student' && currentStudent
      ? requests.filter((r) => r.studentId === currentStudent.id)
      : requests;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            {role === 'student' ? 'Leave & OD Requests' : 'Leave / OD Approval Queue'}
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          {visibleRequests.filter((r) => r.status === 'pending').length} Pending
        </span>
      </div>

      {role === 'student' && currentStudent && (
        <form onSubmit={handleSubmit} className="mt-4 grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'Medical' | 'OD' | 'Personal')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="OD">On-Duty (OD)</option>
            <option value="Medical">Medical Leave</option>
            <option value="Personal">Personal Leave</option>
          </select>

          <select
            value={sessionType}
            onChange={(e) => setSessionType(e.target.value as SessionType)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="theory">Theory Lectures</option>
            <option value="practical">Practicals / Labs</option>
          </select>

          <input
            type="number"
            min={1}
            max={10}
            value={sessionsCount}
            onChange={(e) => setSessionsCount(Math.max(1, Number(e.target.value)))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
            placeholder="Sessions"
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
          />

          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief reason (e.g., Hackathon participation, fever)"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 sm:col-span-2 lg:col-span-3"
          />

          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Submit Request
          </button>
        </form>
      )}

      <div className="mt-4 divide-y divide-slate-100">
        {visibleRequests.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">No leave or OD requests yet.</p>
        ) : (
          visibleRequests.map((req) => (
            <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {role !== 'student' && (
                    <span className="mr-2 font-mono text-xs text-slate-400">{req.rollNo}</span>
                  )}
                  {role !== 'student' ? `${req.studentName} — ` : ''}
                  {req.type} ({req.sessionsCount} {req.sessionType})
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {req.date} • {req.reason}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {req.status === 'pending' && role !== 'student' && onAction ? (
                  <>
                    <button
                      onClick={() => onAction(req.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() => onAction(req.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      req.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : req.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {req.status === 'pending' && <Clock className="h-3 w-3" />}
                    {req.status}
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
