import { useEffect, useState } from 'react';
import { Building2, Check, Copy, Save } from 'lucide-react';
import {
  fetchMyInstitution,
  updateMyInstitution,
  type InstitutionInfo,
} from '../../lib/institution';

interface InstitutionSettingsPanelProps {
  onUpdated?: (inst: InstitutionInfo) => void;
}

export function InstitutionSettingsPanel({ onUpdated }: InstitutionSettingsPanelProps) {
  const [institution, setInstitution] = useState<InstitutionInfo | null>(null);
  const [name, setName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetchMyInstitution().then((inst) => {
      if (!active || !inst) return;
      setInstitution(inst);
      setName(inst.name);
      setBranchName(inst.branch_name);
      setJoinCode(inst.join_code ?? '');
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!institution) return;
    setMessage(null);
    setSaving(true);

    const { institution: updated, error } = await updateMyInstitution(institution.id, {
      name,
      branch_name: branchName,
      join_code: joinCode,
    });
    setSaving(false);

    if (error || !updated) {
      setMessage({ type: 'err', text: error ?? 'Could not save institution settings.' });
      return;
    }

    setInstitution(updated);
    onUpdated?.(updated);
    setMessage({ type: 'ok', text: 'College & branch details saved.' });
  };

  const handleCopyInviteLink = () => {
    if (!joinCode.trim()) return;
    const url = `${window.location.origin}/?code=${encodeURIComponent(joinCode.trim().toUpperCase())}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!institution) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-blue-900" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">College &amp; Branch Settings</h3>
            <p className="text-xs text-slate-500">
              Displayed across Student, Faculty, and HOD workspaces. Share the invite link with students.
            </p>
          </div>
        </div>
        {joinCode.trim() && (
          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Link Copied!' : 'Copy Invite Link'}
          </button>
        )}
      </div>

      <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-4">
        <input
          type="text"
          required
          placeholder="College Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-900 sm:col-span-2"
        />
        <input
          type="text"
          required
          placeholder="Branch / Department (e.g. CSE)"
          value={branchName}
          onChange={(e) => setBranchName(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-900"
        />
        <div className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Join Code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm uppercase outline-none focus:border-blue-900"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? '...' : 'Save'}
          </button>
        </div>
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
    </div>
  );
}
