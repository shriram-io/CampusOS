# CampusOS Project Rules
1. Enforce all HOD / Teacher / Student permissions via Supabase RLS.
2. Never commit .env files or service_role keys to GitHub.
3. Keep admission documents in a private bucket with signed URLs only (<= 10 min expiry).
4. Zero TypeScript `any`. Run `npx tsc --noEmit && npm run build` before push.
5. Keep attendance eligibility math in pure functions inside `src/lib/`.
6. Preserve audit trails (`updated_by`, `updated_at`) — never hard-delete attendance or fee payments.
7. Mobile-first attendance sheet: verify at 360px width with 44px minimum touch targets.
8. Use Conventional Commits: feat:, fix:, docs:, refactor:, chore:.
