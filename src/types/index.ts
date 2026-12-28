export type UserRole = 'hod' | 'faculty' | 'student';
export type InstituteMode = 'college' | 'school' | 'coaching';
export type SessionType = 'theory' | 'practical';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'od';
export type PolicyMode = 'combined' | 'weighted' | 'separate';

export interface AttendancePolicy {
  mode: PolicyMode;
  requiredOverallPct: number;
  requiredTheoryPct: number;
  requiredPracticalPct: number;
  theoryWeight: number;     // e.g., 0.7 for 70%
  practicalWeight: number;  // e.g., 0.3 for 30%
  countLateAsPresent: boolean;
  countOdAsPresent: boolean;
}

export interface SessionCounts {
  theoryAttended: number;
  theoryTotal: number;
  practicalAttended: number;
  practicalTotal: number;
}

export interface AttendanceResult {
  theoryPct: number;
  practicalPct: number;
  overallPct: number;
  isEligible: boolean;
  statusLabel: 'Eligible' | 'At Risk' | 'Critical';
  lecturesNeededTheory: number;
  lecturesNeededPractical: number;
  lecturesNeededCombined: number;
  bufferTheory: number;
  bufferPractical: number;
  bufferCombined: number;
}

export interface StudentRecord {
  id: string;
  rollNo: string;
  name: string;
  email: string;
  classId: string;
  counts: SessionCounts;
  feesTotal: number;
  feesPaid: number;
}

export interface NoticeItem {
  id: string;
  title: string;
  category: 'Notice' | 'Assignment' | 'Exam' | 'Circular';
  subject: string;
  postedBy: string;
  date: string;
  dueDate?: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  category: 'Admission' | 'Marksheet' | 'Identity' | 'Receipt';
  uploadedAt: string;
  size: string;
  verified: boolean;
}
