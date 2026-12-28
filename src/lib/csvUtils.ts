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
