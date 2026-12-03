export type AssignmentScope = 'full' | 'theory' | 'lab';

export type NavSection = 'dashboard' | 'assign' | 'courses' | 'faculty';

export interface Course {
  id: string;
  code: string;
  title: string;
  creditInput: string; // e.g. "2+1", "3+0", "0+1"
  theoryCredits: number;
  labCredits: number;
  batch: string;
}

export interface Teacher {
  id: string;
  name: string;
  designation: string;
}

export interface CourseAssignment {
  id: string;
  courseId: string;
  teacherId: string;
  scope: AssignmentScope;
  assignedAt: string;
}

export interface AssignmentWorkloadDetail {
  assignmentId: string;
  course: Course;
  scope: AssignmentScope;
  theoryCredits: number;
  labCredits: number;
  totalCredits: number;
  theoryContactHours: number; // 1 theory cr = 1 hr/wk
  labContactHours: number;    // 1 lab cr = 3 hrs/wk
  totalContactHours: number;
}

export type WorkloadStatus = 'Light' | 'Standard' | 'Overload';

export interface TeacherWorkloadSummary {
  teacher: Teacher;
  assignments: AssignmentWorkloadDetail[];
  courseCount: number;
  theoryCredits: number;
  labCredits: number;
  totalCredits: number;
  theoryContactHours: number;
  labContactHours: number;
  totalContactHours: number;
  status: WorkloadStatus;
}

export interface DepartmentThresholds {
  minContactHours: number; // below this is Light
  maxContactHours: number; // above this is Overload
}
