import type { Course, CourseAssignment, DepartmentThresholds, Teacher } from '../types/workload';

export const DESIGNATION_OPTIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Lab Engineer',
  'Visiting Faculty',
];

export const DEFAULT_THRESHOLDS: DepartmentThresholds = {
  minContactHours: 6,
  maxContactHours: 18,
};

export const SEED_TEACHERS: Teacher[] = [
  { id: 't_1', name: 'Dr. Ayesha Rahman', designation: 'Professor' },
  { id: 't_2', name: 'Dr. Tariq Mehmood', designation: 'Associate Professor' },
  { id: 't_3', name: 'Sanaullah Khan', designation: 'Assistant Professor' },
  { id: 't_4', name: 'Hina Farooq', designation: 'Lecturer' },
  { id: 't_5', name: 'Bilal Ahmed', designation: 'Lab Engineer' },
];

export const SEED_COURSES: Course[] = [
  {
    id: 'c_1',
    code: 'CS-101',
    title: 'Programming Fundamentals',
    creditInput: '2+1',
    theoryCredits: 2,
    labCredits: 1,
    batch: 'BSCS-2026-A',
  },
  {
    id: 'c_2',
    code: 'CS-201',
    title: 'Data Structures & Algorithms',
    creditInput: '3+1',
    theoryCredits: 3,
    labCredits: 1,
    batch: 'BSCS-2025-A',
  },
  {
    id: 'c_3',
    code: 'CS-304',
    title: 'Database Systems',
    creditInput: '2+1',
    theoryCredits: 2,
    labCredits: 1,
    batch: 'BSCS-2024-A',
  },
  {
    id: 'c_4',
    code: 'CS-312',
    title: 'Operating Systems',
    creditInput: '3+1',
    theoryCredits: 3,
    labCredits: 1,
    batch: 'BSCS-2024-B',
  },
  {
    id: 'c_5',
    code: 'CS-402',
    title: 'Theory of Automata',
    creditInput: '3+0',
    theoryCredits: 3,
    labCredits: 0,
    batch: 'BSCS-2023-A',
  },
  {
    id: 'c_6',
    code: 'CS-215',
    title: 'Computer Organization & Assembly',
    creditInput: '2+1',
    theoryCredits: 2,
    labCredits: 1,
    batch: 'BSCS-2025-B',
  },
  {
    id: 'c_7',
    code: 'CS-418',
    title: 'Machine Learning',
    creditInput: '2+1',
    theoryCredits: 2,
    labCredits: 1,
    batch: 'BSCS-2023-A',
  },
];

export const SEED_ASSIGNMENTS: CourseAssignment[] = [
  { id: 'a_1', courseId: 'c_1', teacherId: 't_4', scope: 'full', assignedAt: '2026-12-01T10:00:00Z' },
  { id: 'a_2', courseId: 'c_2', teacherId: 't_2', scope: 'theory', assignedAt: '2026-12-01T10:05:00Z' },
  { id: 'a_3', courseId: 'c_2', teacherId: 't_5', scope: 'lab', assignedAt: '2026-12-01T10:06:00Z' },
  { id: 'a_4', courseId: 'c_3', teacherId: 't_3', scope: 'full', assignedAt: '2026-12-01T10:10:00Z' },
  { id: 'a_5', courseId: 'c_4', teacherId: 't_3', scope: 'theory', assignedAt: '2026-12-01T10:12:00Z' },
  { id: 'a_6', courseId: 'c_4', teacherId: 't_5', scope: 'lab', assignedAt: '2026-12-01T10:15:00Z' },
  { id: 'a_7', courseId: 'c_5', teacherId: 't_1', scope: 'full', assignedAt: '2026-12-01T10:20:00Z' },
  { id: 'a_8', courseId: 'c_6', teacherId: 't_4', scope: 'full', assignedAt: '2026-12-01T10:25:00Z' },
  { id: 'a_9', courseId: 'c_7', teacherId: 't_1', scope: 'full', assignedAt: '2026-12-01T10:30:00Z' },
];
