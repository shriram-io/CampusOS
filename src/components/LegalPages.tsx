interface LegalPageProps {
  onBack: () => void;
}

export function PrivacyPolicyPage({ onBack }: LegalPageProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 text-slate-800">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 text-xs font-medium text-slate-600 transition hover:text-slate-900"
      >
        &larr; Back to CampusOS
      </button>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Privacy Policy</h1>
      <p className="mt-1 text-xs text-slate-500">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
        <section>
          <h2 className="text-base font-semibold text-slate-900">1. Information We Handle</h2>
          <p className="mt-1.5">
            CampusOS processes academic records including attendance counts, eligibility statuses,
            leave/OD requests, fee ledgers, and uploaded institutional documents for participating
            colleges, schools, and coaching institutes.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">2. Role-Based Isolation</h2>
          <p className="mt-1.5">
            Access is isolated by role (HOD, Faculty, Student) and institute ID. In production,
            PostgreSQL Row-Level Security (RLS) policies in Supabase restrict students to their own
            records and faculty to their assigned classrooms.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">3. Local Demo Mode</h2>
          <p className="mt-1.5">
            While running in local demo mode without Supabase credentials configured, all changes
            stay strictly inside your browser session and reset on refresh.
          </p>
        </section>
      </div>
    </main>
  );
}

export function TermsOfServicePage({ onBack }: LegalPageProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 text-slate-800">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 text-xs font-medium text-slate-600 transition hover:text-slate-900"
      >
        &larr; Back to CampusOS
      </button>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Terms of Service</h1>
      <p className="mt-1 text-xs text-slate-500">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
        <section>
          <h2 className="text-base font-semibold text-slate-900">1. Institutional Use</h2>
          <p className="mt-1.5">
            CampusOS provides attendance tracking, eligibility calculation, notice distribution, and
            document management tools for authorized institutional administrators, faculty, and students.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">2. Policy Configuration</h2>
          <p className="mt-1.5">
            Attendance thresholds (Combined, Weighted, or Separate) and OD/Late counting rules are
            defined by each institution&apos;s HOD or administrator.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">3. Account Responsibility</h2>
          <p className="mt-1.5">
            Administrators are responsible for assigning faculty and student roles only to authorized
            members of their institution.
          </p>
        </section>
      </div>
    </main>
  );
}

export function NotFoundPage({ onBack }: LegalPageProps) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">404 Error</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you are looking for does not exist or may have been moved.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="mt-6 rounded-lg bg-slate-900 px-5 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
      >
        Return to CampusOS
      </button>
    </main>
  );
}
