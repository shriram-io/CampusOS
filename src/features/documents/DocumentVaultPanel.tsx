import { useRef, useState } from 'react';
import { CheckCircle2, FileText, Trash2, Upload } from 'lucide-react';
import type { DocumentItem, UserRole } from '../../types';

interface DocumentVaultPanelProps {
  role: UserRole;
  documents: DocumentItem[];
  onUpload?: (doc: DocumentItem) => void;
  onVerify?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function DocumentVaultPanel({
  role,
  documents,
  onUpload,
  onVerify,
  onDelete,
}: DocumentVaultPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<DocumentItem['category']>('Marksheet');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpload) return;

    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const newDoc: DocumentItem = {
      id: `doc-${Date.now()}`,
      name: file.name,
      category,
      uploadedAt: new Date().toISOString().slice(0, 10),
      size: sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
      verified: false,
    };

    onUpload(newDoc);
    e.target.value = '';
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            {role === 'hod' ? 'Document Verification Queue' : 'Document Vault'}
          </h2>
        </div>

        {role === 'student' && onUpload && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentItem['category'])}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="Admission">Admission</option>
              <option value="Marksheet">Marksheet</option>
              <option value="Identity">Identity</option>
              <option value="Receipt">Receipt</option>
            </select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Document
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 divide-y divide-slate-100">
        {documents.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">No documents uploaded yet.</p>
        ) : (
          documents.map((doc) => (
            <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                <p className="text-xs text-slate-500">
                  {doc.category} • {doc.size} • {doc.uploadedAt}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    doc.verified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {doc.verified ? 'Verified' : 'Pending'}
                </span>

                {role === 'hod' && !doc.verified && onVerify && (
                  <button
                    type="button"
                    onClick={() => onVerify(doc.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verify
                  </button>
                )}

                {role === 'hod' && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(doc.id)}
                    className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    title="Remove document"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
