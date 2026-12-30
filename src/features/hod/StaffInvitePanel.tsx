import { useEffect, useState } from 'react';
import { MailPlus, ShieldCheck, Trash2, Users } from 'lucide-react';
import {
  fetchStaffInvitesFromDb,
  inviteStaffByEmail,
  removeStaffInvite,
  type StaffInviteRow,
} from '../../lib/staff';

export function StaffInvitePanel() {
  const [invites, setInvites] = useState<StaffInviteRow[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'faculty' | 'hod'>('faculty');
  const [loading, setLoading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetchStaffInvitesFromDb().then((rows) => {
      if (active) setInvites(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    const { invite, error } = await inviteStaffByEmail(email, fullName, role);
    setLoading(false);

    if (error || !invite) {
      setMessage({ type: 'err', text: error ?? 'Could not save invite.' });
      return;
    }

    setInvites((prev) => [invite, ...prev.filter((i) => i.email !== invite.email)]);
    setFullName('');
    setEmail('');
    setMessage({
      type: 'ok',
      text: `${invite.full_name} (${invite.email}) is now authorized as ${invite.role.toUpperCase()}.`,
    });
  };

  const handleRemove = async (inv: StaffInviteRow) => {
    setMessage(null);
    setRemovingId(inv.id);

    const { error } = await removeStaffInvite(inv.id);
    setRemovingId(null);

    if (error) {
      setMessage({ type: 'err', text: error });
      return;
    }

    setInvites((prev) => prev.filter((i) => i.id !== inv.id));
    setMessage({
      type: 'ok',
      text: `Removed ${inv.full_name} (${inv.email}) from the authorized staff list.`,
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Users className="h-5 w-5 text-blue-900" />
        <div>
          <h3 className="text-base font-semibold text-slate-900">Invite Faculty / Staff</h3>
          <p className="text-xs text-slate-500">
            Authorized emails are automatically promoted to Faculty on sign-up or sign-in.
          </p>
        </div>
      </div>

      <form onSubmit={handleInvite} className="grid gap-3 sm:grid-cols-4">
        <input
          type="text"
          required
          placeholder="Full Name (e.g. Prof. S. Nair)"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-900"
        />
        <input
          type="email"
          required
          placeholder="staff@college.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-900"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'faculty' | 'hod')}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-900"
        >
          <option value="faculty">Faculty</option>
          <option value="hod">HOD</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
        >
          <MailPlus className="h-4 w-4" />
          {loading ? 'Saving...' : 'Assign Role'}
        </button>
      </form>

      {message && (
        <div
          className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
            message.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {invites.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 font-medium">Email</th>
                <th className="py-2 pr-3 font-medium">Role</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invites.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2 pr-3 font-medium text-slate-800">{inv.full_name}</td>
                  <td className="py-2 pr-3 text-slate-600">{inv.email}</td>
                  <td className="py-2 pr-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-blue-900">
                      <ShieldCheck className="h-3 w-3" />
                      {inv.role}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemove(inv)}
                      disabled={removingId === inv.id}
                      className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      title="Remove faculty invite"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
