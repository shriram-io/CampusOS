import { useRef } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import { downloadStudentTemplateCsv, parseStudentsCsv } from '../../lib/csvUtils';
import type { StudentRecord } from '../../types';

interface BulkImportBarProps {
  onImport: (newStudents: StudentRecord[]) => void;
}

export function BulkImportBar({ onImport }: BulkImportBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseStudentsCsv(text);
    if (parsed.length > 0) {
      onImport(parsed);
    }
    // Reset input so the same file can be re-uploaded if needed
    e.target.value = '';
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={downloadStudentTemplateCsv}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        Template
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
      >
        <Upload className="h-3.5 w-3.5" />
        Import CSV
      </button>
    </div>
  );
}
