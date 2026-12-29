import { useState } from 'react';
import { IndianRupee, Plus, ReceiptText } from 'lucide-react';
import type { UserRole } from '../../types';

export interface FeePayment {
  id: string;
  receiptNo: string;
  amount: number;
  paidOn: string;
  note: string;
}

interface FeesLedgerPanelProps {
  role: UserRole;
  studentName: string;
  totalFee: number;
  payments: FeePayment[];
  onAddPayment?: (payment: Omit<FeePayment, 'id'>) => void;
}

export function FeesLedgerPanel({
  role,
  studentName,
  totalFee,
  payments,
  onAddPayment,
}: FeesLedgerPanelProps) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const pending = Math.max(0, totalFee - totalPaid);
  const canRecord = role === 'hod' && Boolean(onAddPayment);

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Payment amount must be greater than 0.');
      return;
    }
    if (totalPaid + num > totalFee && !note.trim()) {
      setError('Add an adjustment note for payments exceeding the assigned fee.');
      return;
    }
    onAddPayment?.({
      receiptNo: `RCPT-${new Date().getFullYear()}-${String(payments.length + 1).padStart(3, '0')}`,
      amount: num,
      paidOn: new Date().toISOString().slice(0, 10),
      note: note.trim() || 'Installment payment',
    });
    setAmount('');
    setNote('');
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ReceiptText className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Fees Ledger {role === 'hod' ? `— ${studentName}` : ''}
          </h2>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
            pending === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}
        >
          {pending === 0 ? 'Fully Paid' : `Pending: ₹${pending.toLocaleString('en-IN')}`}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Total Fee</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            ₹{totalFee.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700">Paid</p>
          <p className="mt-1 text-lg font-semibold text-emerald-800 tabular-nums">
            ₹{totalPaid.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-rose-700">Pending</p>
          <p className="mt-1 text-lg font-semibold text-rose-800 tabular-nums">
            ₹{pending.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {canRecord && (
        <form onSubmit={handleRecord} className="mt-4 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-36">
              <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount"
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-7 pr-2.5 text-xs text-slate-800 tabular-nums outline-none focus:border-slate-900"
              />
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note / transaction ref..."
              className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Payment
            </button>
          </div>
          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        </form>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-medium uppercase tracking-wide text-slate-400">
              <th className="py-2 pr-4">Receipt No</th>
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Note</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-slate-500">
                  No fee payments recorded yet.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-mono text-slate-600">{p.receiptNo}</td>
                  <td className="py-2.5 pr-4 text-slate-600 tabular-nums">{p.paidOn}</td>
                  <td className="py-2.5 pr-4 text-slate-700">{p.note}</td>
                  <td className="py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
