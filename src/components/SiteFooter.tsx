export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-5 text-xs text-slate-500 sm:flex-row">
        <p>© {new Date().getFullYear()} CampusOS. Academic &amp; Attendance Operating System.</p>
        <div className="flex items-center gap-5">
          <a href="#privacy" className="transition hover:text-slate-900">Privacy Policy</a>
          <a href="#terms" className="transition hover:text-slate-900">Terms of Service</a>
          <span className="inline-flex items-center gap-1.5 text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Local Mode Ready
          </span>
        </div>
      </div>
    </footer>
  );
}
