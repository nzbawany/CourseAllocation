import * as XLSX from 'xlsx';
import type { Course, Teacher, TeacherWorkloadSummary } from '../types/workload';
import { calculateContactHours, parseCreditHours } from './calculations';

export interface ExcelCourseParseResult {
  rows: Array<{
    rowNumber: number;
    code: string;
    title: string;
    creditInput: string;
    theoryCredits: number;
    labCredits: number;
    batch: string;
    valid: boolean;
    error?: string;
  }>;
  detectedColumns: string[];
}

export interface ExcelTeacherParseResult {
  rows: Array<{
    rowNumber: number;
    name: string;
    designation: string;
    valid: boolean;
    error?: string;
  }>;
  detectedColumns: string[];
}

function normalizeHeader(header: string): string {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findColumnKey(
  normalizedMap: Map<string, string>,
  candidates: string[]
): string | undefined {
  for (const candidate of candidates) {
    if (normalizedMap.has(candidate)) {
      return normalizedMap.get(candidate);
    }
  }
  // Partial fallback
  for (const [norm, original] of normalizedMap.entries()) {
    if (candidates.some((c) => norm.includes(c))) {
      return original;
    }
  }
  return undefined;
}

async function readFirstSheetJson(file: File): Promise<{
  records: Record<string, unknown>[];
  headers: string[];
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded Excel file contains no worksheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const headerRows = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    defval: '',
  });
  const headers = (headerRows[0] ?? []).map((h) => String(h).trim()).filter(Boolean);

  return { records, headers };
}

export async function parseCoursesFromExcel(file: File): Promise<ExcelCourseParseResult> {
  const { records, headers } = await readFirstSheetJson(file);

  if (records.length === 0) {
    return { rows: [], detectedColumns: headers };
  }

  const sampleKeys = Object.keys(records[0]);
  const normMap = new Map<string, string>();
  for (const k of sampleKeys) {
    normMap.set(normalizeHeader(k), k);
  }

  const codeKey = findColumnKey(normMap, ['coursecode', 'code', 'subjectcode', 'courseid']);
  const titleKey = findColumnKey(normMap, [
    'coursetitle',
    'title',
    'coursename',
    'subjectname',
    'subject',
    'name',
  ]);
  const creditKey = findColumnKey(normMap, [
    'credithours',
    'credithour',
    'credits',
    'credit',
    'crhrs',
    'ch',
    'cr',
  ]);
  const theoryKey = findColumnKey(normMap, ['theorycredits', 'theorycr', 'theory', 'lecture']);
  const labKey = findColumnKey(normMap, ['labcredits', 'labcr', 'lab', 'practical']);
  const batchKey = findColumnKey(normMap, ['batch', 'section', 'class', 'program', 'semester']);

  const rows = records.map((rec, index) => {
    const rowNumber = index + 2; // 1-indexed + header row
    const code = codeKey ? String(rec[codeKey] ?? '').trim() : '';
    const title = titleKey ? String(rec[titleKey] ?? '').trim() : '';
    const batch = batchKey ? String(rec[batchKey] ?? '').trim() : '';

    let rawCredit = creditKey ? String(rec[creditKey] ?? '').trim() : '';
    if (!rawCredit && (theoryKey || labKey)) {
      const tVal = theoryKey ? String(rec[theoryKey] ?? '0').trim() || '0' : '0';
      const lVal = labKey ? String(rec[labKey] ?? '0').trim() || '0' : '0';
      rawCredit = `${tVal}+${lVal}`;
    }

    const parsedCredit = parseCreditHours(rawCredit);
    const errors: string[] = [];

    if (!code) errors.push('Missing Course Code');
    if (!title) errors.push('Missing Course Title');
    if (!parsedCredit.valid) errors.push(parsedCredit.error ?? 'Invalid Credit Hours');
    if (!batch) errors.push('Missing Batch');

    return {
      rowNumber,
      code,
      title,
      creditInput: parsedCredit.valid ? parsedCredit.normalized : rawCredit,
      theoryCredits: parsedCredit.theoryCredits,
      labCredits: parsedCredit.labCredits,
      batch,
      valid: errors.length === 0,
      error: errors.length > 0 ? errors.join('; ') : undefined,
    };
  });

  return {
    rows,
    detectedColumns: headers,
  };
}

export async function parseTeachersFromExcel(file: File): Promise<ExcelTeacherParseResult> {
  const { records, headers } = await readFirstSheetJson(file);

  if (records.length === 0) {
    return { rows: [], detectedColumns: headers };
  }

  const sampleKeys = Object.keys(records[0]);
  const normMap = new Map<string, string>();
  for (const k of sampleKeys) {
    normMap.set(normalizeHeader(k), k);
  }

  const nameKey = findColumnKey(normMap, [
    'teachername',
    'facultyname',
    'instructorname',
    'name',
    'teacher',
    'instructor',
    'faculty',
  ]);
  const designationKey = findColumnKey(normMap, [
    'designation',
    'rank',
    'title',
    'role',
    'position',
  ]);

  const rows = records.map((rec, index) => {
    const rowNumber = index + 2;
    const name = nameKey ? String(rec[nameKey] ?? '').trim() : '';
    const designation = designationKey ? String(rec[designationKey] ?? '').trim() : '';

    const errors: string[] = [];
    if (!name) errors.push('Missing Teacher Name');
    if (!designation) errors.push('Missing Designation');

    return {
      rowNumber,
      name,
      designation,
      valid: errors.length === 0,
      error: errors.length > 0 ? errors.join('; ') : undefined,
    };
  });

  return {
    rows,
    detectedColumns: headers,
  };
}

export function downloadCourseTemplate() {
  const data = [
    {
      'Course Code': 'CS-101',
      'Course Title': 'Programming Fundamentals',
      'Credit Hours': '2+1',
      Batch: 'BSCS-2026-A',
    },
    {
      'Course Code': 'CS-201',
      'Course Title': 'Data Structures & Algorithms',
      'Credit Hours': '3+1',
      Batch: 'BSCS-2025-A',
    },
    {
      'Course Code': 'CS-402',
      'Course Title': 'Theory of Automata',
      'Credit Hours': '3+0',
      Batch: 'BSCS-2023-A',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(data);
  sheet['!cols'] = [{ wch: 15 }, { wch: 34 }, { wch: 15 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Courses');
  XLSX.writeFile(wb, 'courses_template.xlsx');
}

export function downloadTeacherTemplate() {
  const data = [
    { 'Teacher Name': 'Dr. Ayesha Rahman', Designation: 'Professor' },
    { 'Teacher Name': 'Sanaullah Khan', Designation: 'Assistant Professor' },
    { 'Teacher Name': 'Hina Farooq', Designation: 'Lecturer' },
  ];
  const sheet = XLSX.utils.json_to_sheet(data);
  sheet['!cols'] = [{ wch: 28 }, { wch: 24 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Teachers');
  XLSX.writeFile(wb, 'teachers_template.xlsx');
}

export function exportWorkloadSummaryExcel(
  summaries: TeacherWorkloadSummary[],
  courses: Course[],
  teachers: Teacher[]
) {
  const summaryRows: Array<{
    'Teacher Name': string;
    Designation: string;
    'Assigned Courses': number;
    'Theory Credit Hrs': number;
    'Lab Credit Hrs': number;
    'Total Credit Hrs': number;
    'Theory Contact Hrs/Wk (1:1)': number;
    'Lab Contact Hrs/Wk (1:3)': number;
    'Total Weekly Contact Hrs': number;
    'Workload Status': string;
  }> = summaries.map((s) => ({
    'Teacher Name': s.teacher.name,
    Designation: s.teacher.designation,
    'Assigned Courses': s.courseCount,
    'Theory Credit Hrs': s.theoryCredits,
    'Lab Credit Hrs': s.labCredits,
    'Total Credit Hrs': s.totalCredits,
    'Theory Contact Hrs/Wk (1:1)': s.theoryContactHours,
    'Lab Contact Hrs/Wk (1:3)': s.labContactHours,
    'Total Weekly Contact Hrs': s.totalContactHours,
    'Workload Status': s.status,
  }));

  const totals = summaries.reduce(
    (acc, s) => ({
      courses: acc.courses + s.courseCount,
      tCr: acc.tCr + s.theoryCredits,
      lCr: acc.lCr + s.labCredits,
      totCr: acc.totCr + s.totalCredits,
      tHrs: acc.tHrs + s.theoryContactHours,
      lHrs: acc.lHrs + s.labContactHours,
      totHrs: acc.totHrs + s.totalContactHours,
    }),
    { courses: 0, tCr: 0, lCr: 0, totCr: 0, tHrs: 0, lHrs: 0, totHrs: 0 }
  );

  summaryRows.push({
    'Teacher Name': 'DEPARTMENT TOTAL',
    Designation: `${teachers.length} Faculty`,
    'Assigned Courses': totals.courses,
    'Theory Credit Hrs': totals.tCr,
    'Lab Credit Hrs': totals.lCr,
    'Total Credit Hrs': totals.totCr,
    'Theory Contact Hrs/Wk (1:1)': totals.tHrs,
    'Lab Contact Hrs/Wk (1:3)': totals.lHrs,
    'Total Weekly Contact Hrs': totals.totHrs,
    'Workload Status': '',
  });

  const assignmentRows = summaries.flatMap((s) =>
    s.assignments.map((a) => ({
      'Teacher Name': s.teacher.name,
      Designation: s.teacher.designation,
      'Course Code': a.course.code,
      'Course Title': a.course.title,
      Batch: a.course.batch,
      'Course Credits': a.course.creditInput,
      'Assigned Scope':
        a.scope === 'full' ? 'Theory + Lab' : a.scope === 'theory' ? 'Theory Only' : 'Lab Only',
      'Theory Credit Hrs': a.theoryCredits,
      'Lab Credit Hrs': a.labCredits,
      'Theory Hrs/Wk': a.theoryContactHours,
      'Lab Hrs/Wk': a.labContactHours,
      'Total Contact Hrs/Wk': a.totalContactHours,
    }))
  );

  const catalogRows = courses.map((c) => {
    const ch = calculateContactHours(c.theoryCredits, c.labCredits);
    return {
      'Course Code': c.code,
      'Course Title': c.title,
      Batch: c.batch,
      'Credit Hours': c.creditInput,
      'Theory Credits': c.theoryCredits,
      'Lab Credits': c.labCredits,
      'Weekly Theory Hrs': ch.theoryContactHours,
      'Weekly Lab Hrs': ch.labContactHours,
      'Total Weekly Contact Hrs': ch.totalContactHours,
    };
  });

  const wb = XLSX.utils.book_new();
  const s1 = XLSX.utils.json_to_sheet(summaryRows);
  s1['!cols'] = [
    { wch: 24 },
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 15 },
    { wch: 24 },
    { wch: 22 },
    { wch: 22 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, s1, 'Workload Summary');

  const s2 = XLSX.utils.json_to_sheet(
    assignmentRows.length > 0
      ? assignmentRows
      : [{ Info: 'No course assignments recorded yet.' }]
  );
  s2['!cols'] = [
    { wch: 22 },
    { wch: 20 },
    { wch: 13 },
    { wch: 30 },
    { wch: 15 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 13 },
    { wch: 13 },
    { wch: 12 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, s2, 'Course Assignments');

  const s3 = XLSX.utils.json_to_sheet(
    catalogRows.length > 0 ? catalogRows : [{ Info: 'No courses in catalog.' }]
  );
  s3['!cols'] = [
    { wch: 14 },
    { wch: 30 },
    { wch: 15 },
    { wch: 13 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
    { wch: 15 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, s3, 'Course Catalog');

  XLSX.writeFile(wb, 'faculty_workload_summary.xlsx');
}
