import type { AttendancePolicy, DocumentItem, NoticeItem, StudentRecord } from '../types';

export const DEFAULT_POLICY: AttendancePolicy = {
  mode: 'weighted',
  requiredOverallPct: 75,
  requiredTheoryPct: 75,
  requiredPracticalPct: 80,
  theoryWeight: 0.7,
  practicalWeight: 0.3,
  countLateAsPresent: true,
  countOdAsPresent: true,
};

export const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: 's1',
    rollNo: 'CS-201',
    name: 'Aarav Deshmukh',
    email: 'aarav.d@campusos.edu',
    classId: 'sy-cse-a',
    counts: { theoryAttended: 38, theoryTotal: 45, practicalAttended: 14, practicalTotal: 16 },
    feesTotal: 85000,
    feesPaid: 85000,
  },
  {
    id: 's2',
    rollNo: 'CS-202',
    name: 'Meera Kulkarni',
    email: 'meera.k@campusos.edu',
    classId: 'sy-cse-a',
    counts: { theoryAttended: 29, theoryTotal: 45, practicalAttended: 12, practicalTotal: 16 },
    feesTotal: 85000,
    feesPaid: 55000,
  },
  {
    id: 's3',
    rollNo: 'CS-203',
    name: 'Rohan Patil',
    email: 'rohan.p@campusos.edu',
    classId: 'sy-cse-a',
    counts: { theoryAttended: 22, theoryTotal: 45, practicalAttended: 10, practicalTotal: 16 },
    feesTotal: 85000,
    feesPaid: 42500,
  },
  {
    id: 's4',
    rollNo: 'CS-204',
    name: 'Sneha Joshi',
    email: 'sneha.j@campusos.edu',
    classId: 'sy-cse-a',
    counts: { theoryAttended: 41, theoryTotal: 45, practicalAttended: 15, practicalTotal: 16 },
    feesTotal: 85000,
    feesPaid: 70000,
  },
];

export const INITIAL_NOTICES: NoticeItem[] = [
  {
    id: 'n1',
    title: 'Data Structures Lab Assignment 4 Submission',
    category: 'Assignment',
    subject: 'Data Structures',
    postedBy: 'Prof. S. Nair',
    date: '2026-12-26',
    dueDate: '2027-01-03',
  },
  {
    id: 'n2',
    title: 'Minimum 75% Attendance Circular for Mid-Sem Eligibility',
    category: 'Circular',
    subject: 'Department',
    postedBy: 'Dr. R. Verma (HOD)',
    date: '2026-12-24',
  },
  {
    id: 'n3',
    title: 'Engineering Mathematics III Unit Test Schedule',
    category: 'Exam',
    subject: 'Mathematics III',
    postedBy: 'Prof. A. Kale',
    date: '2026-12-22',
    dueDate: '2027-01-08',
  },
];

export const INITIAL_DOCUMENTS: DocumentItem[] = [
  { id: 'd1', name: 'CAP_Allotment_Letter.pdf', category: 'Admission', uploadedAt: '2025-09-02', size: '420 KB', verified: true },
  { id: 'd2', name: 'HSC_Marksheet_12th.pdf', category: 'Marksheet', uploadedAt: '2025-09-02', size: '680 KB', verified: true },
  { id: 'd3', name: 'Semester_1_Receipt.pdf', category: 'Receipt', uploadedAt: '2026-01-15', size: '215 KB', verified: true },
  { id: 'd4', name: 'College_ID_Card_Scan.pdf', category: 'Identity', uploadedAt: '2025-09-05', size: '310 KB', verified: false },
];
