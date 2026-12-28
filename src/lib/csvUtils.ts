import type { AttendancePolicy, StudentRecord } from '../types';
import { calculateAttendance } from './attendanceEngine';

export function exportBatchCsv(students: StudentRecord[], policy: AttendancePolicy): void {
  const headers = [
    'Roll No',
    'Name',
    'Email',
    'Theory Attended',
    'Theory Total',
    'Theory %',
    'Practical Attended',
    'Practical Total',
    'Practical %',
    'Overall %',
    'Status',
    'Fees Total',
    'Fees Paid',
    'Fees Pending',
  ];

  const rows = students.map((s) => {
    const res = calculateAttendance(s.counts, policy);
    return [
      s.rollNo,
      `"${s.name}"`,
      s.email,
      s.counts.theoryAttended,
      s.counts.theoryTotal,
      res.theoryPct,
      s.counts.practicalAttended,
      s.counts.practicalTotal,
      res.practicalPct,
      res.overallPct,
      res.statusLabel,
      s.feesTotal,
      s.feesPaid,
      s.feesTotal - s.feesPaid,
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `campusos_attendance_report_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadStudentTemplateCsv(): void {
  const sample = [
    'Roll No,Name,Email,Theory Attended,Theory Total,Practical Attended,Practical Total,Fees Total,Fees Paid',
    'CS-205,Priya Sharma,priya.s@campusos.edu,36,45,14,16,85000,60000',
    'CS-206,Omkar Jadhav,omkar.j@campusos.edu,31,45,11,16,85000,85000',
  ].join('\n');

  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'campusos_student_import_template.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseStudentsCsv(csvText: string, classId = 'sy-cse-a'): StudentRecord[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  // Skip header row
  return lines.slice(1).map((line, index) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const rollNo = cols[0] || `CS-${300 + index}`;
    const name = cols[1] || 'Unnamed Student';
    const email = cols[2] || `${rollNo.toLowerCase()}@campusos.edu`;
    const theoryAttended = Math.max(0, Number(cols[3]) || 0);
    const theoryTotal = Math.max(theoryAttended, Number(cols[4]) || 0);
    const practicalAttended = Math.max(0, Number(cols[5]) || 0);
    const practicalTotal = Math.max(practicalAttended, Number(cols[6]) || 0);
    const feesTotal = Math.max(0, Number(cols[7]) || 85000);
    const feesPaid = Math.min(feesTotal, Math.max(0, Number(cols[8]) || 0));

    return {
      id: `imp-${Date.now()}-${index}`,
      rollNo,
      name,
      email,
      classId,
      counts: {
        theoryAttended,
        theoryTotal,
        practicalAttended,
        practicalTotal,
      },
      feesTotal,
      feesPaid,
    };
  });
}
