import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Download,
  FileSpreadsheet,
  GitPullRequest,
  Menu,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AssignCourseView } from './components/AssignCourseView';
import { CoursesView } from './components/CoursesView';
import { DashboardView } from './components/DashboardView';
import { ExcelImportModal } from './components/ExcelImportModal';
import { FacultyView } from './components/FacultyView';
import {
  DEFAULT_THRESHOLDS,
  SEED_ASSIGNMENTS,
  SEED_COURSES,
  SEED_TEACHERS,
} from './data/seedData';
import { usePersistentState } from './hooks/usePersistentState';
import type {
  AssignmentScope,
  Course,
  CourseAssignment,
  DepartmentThresholds,
  NavSection,
  Teacher,
} from './types/workload';
import { buildTeacherWorkloadSummaries, generateId } from './utils/calculations';
import { exportWorkloadSummaryExcel } from './utils/excel';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Workload Dashboard',
    breadcrumb: 'Workload Summary',
    icon: BarChart3,
  },
  {
    id: 'assign',
    label: 'Assign Courses',
    breadcrumb: 'Course Assignment',
    icon: GitPullRequest,
  },
  {
    id: 'courses',
    label: 'Courses',
    breadcrumb: 'Course Catalog',
    icon: BookOpen,
  },
  {
    id: 'faculty',
    label: 'Faculty',
    breadcrumb: 'Faculty Directory',
    icon: Users,
  },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [teachers, setTeachers] = usePersistentState<Teacher[]>(
    'facultyload_teachers_v1',
    SEED_TEACHERS
  );
  const [courses, setCourses] = usePersistentState<Course[]>(
    'facultyload_courses_v1',
    SEED_COURSES
  );
  const [assignments, setAssignments] = usePersistentState<CourseAssignment[]>(
    'facultyload_assignments_v1',
    SEED_ASSIGNMENTS
  );
  const [thresholds, setThresholds] = usePersistentState<DepartmentThresholds>(
    'facultyload_thresholds_v1',
    DEFAULT_THRESHOLDS
  );

  const [preselectedTeacherId, setPreselectedTeacherId] = useState<string | undefined>(
    undefined
  );
  const [excelModalState, setExcelModalState] = useState<{
    open: boolean;
    tab: 'courses' | 'teachers';
  }>({ open: false, tab: 'courses' });

  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<string>('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 4000);
  };

  const summaries = useMemo(
    () => buildTeacherWorkloadSummaries(teachers, courses, assignments, thresholds),
    [teachers, courses, assignments, thresholds]
  );

  const handleNavigate = (section: NavSection, teacherId?: string) => {
    setPreselectedTeacherId(teacherId);
    setActiveNav(section);
    setMobileMenuOpen(false);
  };

  // Course CRUD
  const handleAddCourse = (course: Omit<Course, 'id'>) => {
    setCourses((prev) => [{ ...course, id: generateId('c') }, ...prev]);
    showNotice(`Added ${course.code} (${course.creditInput}) to catalog.`);
  };

  const handleUpdateCourse = (id: string, patch: Omit<Course, 'id'>) => {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...patch, id } : c)));
    showNotice(`Updated ${patch.code}.`);
  };

  const handleDeleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
    setAssignments((prev) => prev.filter((a) => a.courseId !== id));
  };

  // Teacher CRUD
  const handleAddTeacher = (teacher: Omit<Teacher, 'id'>) => {
    setTeachers((prev) => [...prev, { ...teacher, id: generateId('t') }]);
    showNotice(`Added ${teacher.name} (${teacher.designation}).`);
  };

  const handleUpdateTeacher = (id: string, patch: Omit<Teacher, 'id'>) => {
    setTeachers((prev) => prev.map((t) => (t.id === id ? { ...patch, id } : t)));
    showNotice(`Updated ${patch.name}.`);
  };

  const handleDeleteTeacher = (id: string) => {
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    setAssignments((prev) => prev.filter((a) => a.teacherId !== id));
  };

  // Assignment CRUD
  const handleAssignCourse = (
    courseId: string,
    teacherId: string,
    scope: AssignmentScope
  ) => {
    const newAssignment: CourseAssignment = {
      id: generateId('a'),
      courseId,
      teacherId,
      scope,
      assignedAt: new Date().toISOString(),
    };
    setAssignments((prev) => [...prev, newAssignment]);
  };

  const handleRemoveAssignment = (assignmentId: string) => {
    setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
  };

  // Excel Imports
  const handleImportCourses = (
    imported: Omit<Course, 'id'>[],
    mode: 'append' | 'replace'
  ) => {
    const withIds: Course[] = imported.map((c) => ({ ...c, id: generateId('c') }));
    if (mode === 'replace') {
      setCourses(withIds);
      setAssignments([]);
      showNotice(`Replaced catalog with ${withIds.length} courses from Excel.`);
    } else {
      setCourses((prev) => [...prev, ...withIds]);
      showNotice(`Imported ${withIds.length} courses from Excel.`);
    }
  };

  const handleImportTeachers = (
    imported: Omit<Teacher, 'id'>[],
    mode: 'append' | 'replace'
  ) => {
    const withIds: Teacher[] = imported.map((t) => ({ ...t, id: generateId('t') }));
    if (mode === 'replace') {
      setTeachers(withIds);
      setAssignments([]);
      showNotice(`Replaced faculty roster with ${withIds.length} teachers from Excel.`);
    } else {
      setTeachers((prev) => [...prev, ...withIds]);
      showNotice(`Imported ${withIds.length} teachers from Excel.`);
    }
  };

  const handleLoadSampleData = () => {
    setTeachers(SEED_TEACHERS);
    setCourses(SEED_COURSES);
    setAssignments(SEED_ASSIGNMENTS);
    setThresholds(DEFAULT_THRESHOLDS);
    setConfirmClear(false);
    showNotice('Loaded sample Computer Science department schedule.');
  };

  const handleClearAll = () => {
    setTeachers([]);
    setCourses([]);
    setAssignments([]);
    setConfirmClear(false);
    showNotice('Cleared all courses, teachers, and assignments.');
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            FacultyLoad
          </span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-blue-700' : 'text-slate-400'}`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'courses' && (
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {courses.length}
                  </span>
                )}
                {item.id === 'faculty' && (
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {teachers.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Data Controls */}
        <div className="border-t border-slate-200 p-4 space-y-2">
          <button
            type="button"
            onClick={handleLoadSampleData}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
            Load Sample Data
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Data
            </button>
          ) : (
            <div className="rounded-md border border-red-200 bg-red-50 p-2.5 space-y-2">
              <p className="text-xs text-red-800 font-medium">
                Clear all courses and teachers?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex-1 rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white border-r border-slate-200">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                FacultyLoad
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Department Workload</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {currentNav.breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setExcelModalState({
                  open: true,
                  tab: activeNav === 'faculty' ? 'teachers' : 'courses',
                })
              }
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4 text-slate-500" />
              <span>Import Excel</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportWorkloadSummaryExcel(summaries, courses, teachers);
                showNotice('Exported faculty_workload_summary.xlsx');
              }}
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Export Summary</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-8 max-w-[1440px] w-full mx-auto">
          {notice && (
            <div className="mb-5 flex items-center justify-between rounded-md border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice('')}
                className="text-blue-700 hover:text-blue-900"
                aria-label="Dismiss message"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeNav === 'dashboard' && (
            <DashboardView
              teachers={teachers}
              courses={courses}
              assignments={assignments}
              thresholds={thresholds}
              onUpdateThresholds={setThresholds}
              onRemoveAssignment={handleRemoveAssignment}
              onNavigate={handleNavigate}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeNav === 'assign' && (
            <AssignCourseView
              courses={courses}
              teachers={teachers}
              assignments={assignments}
              thresholds={thresholds}
              preselectedTeacherId={preselectedTeacherId}
              onAssign={handleAssignCourse}
              onRemoveAssignment={handleRemoveAssignment}
              onNavigate={(sec) => handleNavigate(sec)}
            />
          )}

          {activeNav === 'courses' && (
            <CoursesView
              courses={courses}
              teachers={teachers}
              assignments={assignments}
              onAddCourse={handleAddCourse}
              onUpdateCourse={handleUpdateCourse}
              onDeleteCourse={handleDeleteCourse}
              onOpenExcelImport={() =>
                setExcelModalState({ open: true, tab: 'courses' })
              }
            />
          )}

          {activeNav === 'faculty' && (
            <FacultyView
              teachers={teachers}
              courses={courses}
              assignments={assignments}
              thresholds={thresholds}
              onAddTeacher={handleAddTeacher}
              onUpdateTeacher={handleUpdateTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onOpenExcelImport={() =>
                setExcelModalState({ open: true, tab: 'teachers' })
              }
            />
          )}
        </main>
      </div>

      <ExcelImportModal
        isOpen={excelModalState.open}
        initialTab={excelModalState.tab}
        onClose={() => setExcelModalState((s) => ({ ...s, open: false }))}
        onImportCourses={handleImportCourses}
        onImportTeachers={handleImportTeachers}
      />
    </div>
  );
}
