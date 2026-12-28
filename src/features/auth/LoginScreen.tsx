import { useState } from 'react';
import { GraduationCap, Lock, ShieldCheck, UserCheck, Users } from 'lucide-react';
import type { InstituteMode, UserRole } from '../../types';

interface LoginScreenProps {
  instituteMode: InstituteMode;
  onModeChange: (mode: InstituteMode) => void;
  onLogin: (role: UserRole) => void;
}

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  subtitle: string;
  demoEmail: string;
  icon: typeof ShieldCheck;
  badge: string;
}[] = [
  {
    role: 'hod',
    title: 'HOD / Admin',
    subtitle: 'Attendance policies, batch ledger, fee oversight & CSV exports.',
    demoEmail: 'hod.verma@campusos.edu',
    icon: ShieldCheck,
    badge: 'Full Dept Access',
  },
  {
    role: 'faculty',
    title: 'Faculty / Staff',
    subtitle: 'Mark Theory & Practical sessions and approve Leave / OD requests.',
    demoEmail: 'prof.nair@campusos.edu',
    icon: UserCheck,
    badge: 'Assigned Classes',
  },
  {
    role: 'student',
    title: 'Student',
    subtitle: 'Personal attendance %, What-If Simulator, documents, notices & fees.',
    demoEmail: 'meera.k@campusos.edu',
    icon: Users,
    badge: 'Read + Requests',
  },
];

export function LoginScreen({ instituteMode, onModeChange, onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('meera.k@campusos.edu');
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(selectedRole);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-12 text-slate-900">
      <div className="w-full max-w-4xl">
        {/* Brand Header */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
            Sign in to CampusOS
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Role-isolated workspace for attendance, documents, notices &amp; fee tracking.
          </p>

          {/* Institute Mode Switch */}
          <div className="mt-4 inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs shadow-xs">
            {(['college', 'school', 'coaching'] as InstituteMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onModeChange(mode)}
                className={`rounded-md px-3 py-1.5 font-medium capitalize transition ${
                  instituteMode === mode
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Demo Role Selector (Left) */}
          <div className="space-y-3 lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Select workspace role (Demo Mode)
            </p>
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              const active = selectedRole === card.role;
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(card.role);
                    setEmail(card.demoEmail);
                  }}
                  className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-slate-900 bg-white shadow-sm ring-1 ring-slate-900'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`rounded-lg p-2.5 ${
                      active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{card.title}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{card.subtitle}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-400">{card.demoEmail}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sign In Card (Right) */}
          <form
            onSubmit={handleFormSubmit}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <Lock className="h-3.5 w-3.5" />
                Local Auth Preview
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Institute Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  defaultValue="demo-password"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Enter {selectedRole.toUpperCase()} Workspace
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
