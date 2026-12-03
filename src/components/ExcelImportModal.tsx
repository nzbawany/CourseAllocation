import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Upload, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  downloadCourseTemplate,
  downloadTeacherTemplate,
  parseCoursesFromExcel,
  parseTeachersFromExcel,
  type ExcelCourseParseResult,
  type ExcelTeacherParseResult,
} from '../utils/excel';
import { calculateContactHours } from '../utils/calculations';
import type { Course, Teacher } from '../types/workload';

interface ExcelImportModalProps {
  isOpen: boolean;
  initialTab?: 'courses' | 'teachers';
  onClose: () => void;
  onImportCourses: (courses: Omit<Course, 'id'>[], mode: 'append' | 'replace') => void;
  onImportTeachers: (teachers: Omit<Teacher, 'id'>[], mode: 'append' | 'replace') => void;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  initialTab = 'courses',
  onClose,
  onImportCourses,
  onImportTeachers,
}) => {
  const [activeTab, setActiveTab] = useState<'courses' | 'teachers'>(initialTab);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [fileName, setFileName] = useState<string>('');
  const [parseError, setParseError] = useState<string>('');
  const [courseResult, setCourseResult] = useState<ExcelCourseParseResult | null>(null);
  const [teacherResult, setTeacherResult] = useState<ExcelTeacherParseResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setFileName('');
      setParseError('');
      setCourseResult(null);
      setTeacherResult(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleTabSwitch = (tab: 'courses' | 'teachers') => {
    setActiveTab(tab);
    setFileName('');
    setParseError('');
    setCourseResult(null);
    setTeacherResult(null);
  };

  const handleFile = async (file: File) => {
    setParseError('');
    setFileName(file.name);
    try {
      if (activeTab === 'courses') {
        const res = await parseCoursesFromExcel(file);
        if (res.rows.length === 0) {
          setParseError('The worksheet appears empty. Please add course rows and try again.');
        }
        setCourseResult(res);
      } else {
        const res = await parseTeachersFromExcel(file);
        if (res.rows.length === 0) {
          setParseError('The worksheet appears empty. Please add teacher rows and try again.');
        }
        setTeacherResult(res);
      }
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Unable to parse spreadsheet. Ensure it is a valid .xlsx, .xls, or .csv file.'
      );
    }
  };

  const handleConfirmImport = () => {
    if (activeTab === 'courses' && courseResult) {
      const valid = courseResult.rows
        .filter((r) => r.valid)
        .map((r) => ({
          code: r.code,
          title: r.title,
          creditInput: r.creditInput,
          theoryCredits: r.theoryCredits,
          labCredits: r.labCredits,
          batch: r.batch,
        }));
      if (valid.length > 0) {
        onImportCourses(valid, importMode);
        onClose();
      }
    } else if (activeTab === 'teachers' && teacherResult) {
      const valid = teacherResult.rows
        .filter((r) => r.valid)
        .map((r) => ({
          name: r.name,
          designation: r.designation,
        }));
      if (valid.length > 0) {
        onImportTeachers(valid, importMode);
        onClose();
      }
    }
  };

  const validCourseCount = courseResult?.rows.filter((r) => r.valid).length ?? 0;
  const invalidCourseCount = (courseResult?.rows.length ?? 0) - validCourseCount;
  const validTeacherCount = teacherResult?.rows.filter((r) => r.valid).length ?? 0;
  const invalidTeacherCount = (teacherResult?.rows.length ?? 0) - validTeacherCount;
  const validCount = activeTab === 'courses' ? validCourseCount : validTeacherCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="excel-import-title"
    >
      <div className="w-full max-w-4xl rounded-lg border border-slate-200 bg-white shadow-xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="excel-import-title" className="text-lg font-semibold text-slate-900">
              Import Data from Excel Sheet
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Upload .xlsx, .xls, or .csv files to bulk load courses or faculty members.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5">
          {/* Type Switch + Template Download */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleTabSwitch('courses')}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'courses'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Import Courses
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch('teachers')}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'teachers'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Import Teachers
              </button>
            </div>

            <button
              type="button"
              onClick={
                activeTab === 'courses' ? downloadCourseTemplate : downloadTeacherTemplate
              }
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-slate-500" />
              Download {activeTab === 'courses' ? 'Course' : 'Teacher'} Template (.xlsx)
            </button>
          </div>

          {/* Expected Columns Note */}
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {activeTab === 'courses' ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium text-slate-800">Expected columns:</span>
                <span>Course Code</span>
                <span aria-hidden="true">·</span>
                <span>Course Title</span>
                <span aria-hidden="true">·</span>
                <span>Credit Hours (e.g. 2+1, 3+0, 0+1)</span>
                <span aria-hidden="true">·</span>
                <span>Batch</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium text-slate-800">Expected columns:</span>
                <span>Teacher Name</span>
                <span aria-hidden="true">·</span>
                <span>Designation</span>
              </div>
            )}
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-lg border border-dashed px-6 py-8 text-center transition-colors ${
              isDragging
                ? 'border-blue-500 bg-blue-50/50'
                : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
              {fileName ? (
                <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </div>
            {fileName ? (
              <div>
                <p className="text-sm font-medium text-slate-900">{fileName}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Click or drop another spreadsheet to replace this preview
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Click to choose an Excel file or drag and drop here
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports .xlsx, .xls, and .csv spreadsheets
                </p>
              </div>
            )}
          </div>

          {parseError && (
            <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Preview Results for Courses */}
          {activeTab === 'courses' && courseResult && courseResult.rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    {validCourseCount} valid rows ready
                  </span>
                  {invalidCourseCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                      <AlertCircle className="h-4 w-4" />
                      {invalidCourseCount} rows skipped due to errors
                    </span>
                  )}
                </div>

                <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      importMode === 'append'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Append to catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      importMode === 'replace'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Replace existing
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Course Code</th>
                      <th className="px-3 py-2.5">Course Title</th>
                      <th className="px-3 py-2.5">Batch</th>
                      <th className="px-3 py-2.5 text-right">Credits</th>
                      <th className="px-3 py-2.5 text-right">Weekly Contact</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {courseResult.rows.slice(0, 50).map((row) => {
                      const ch = calculateContactHours(row.theoryCredits, row.labCredits);
                      return (
                        <tr
                          key={row.rowNumber}
                          className={row.valid ? 'bg-white' : 'bg-red-50/40'}
                        >
                          <td className="px-3 py-2 font-mono-tabular text-xs text-slate-500">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2 font-mono-tabular font-medium text-slate-900">
                            {row.code || '—'}
                          </td>
                          <td className="px-3 py-2 text-slate-800">{row.title || '—'}</td>
                          <td className="px-3 py-2 text-slate-600">{row.batch || '—'}</td>
                          <td className="px-3 py-2 text-right font-mono-tabular text-slate-800">
                            {row.creditInput || '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono-tabular text-slate-600">
                            {row.valid
                              ? `${ch.theoryContactHours}h T + ${ch.labContactHours}h L = ${ch.totalContactHours}h`
                              : '—'}
                          </td>
                          <td className="px-3 py-2 text-xs">
                            {row.valid ? (
                              <span className="font-medium text-emerald-700">Ready</span>
                            ) : (
                              <span className="font-medium text-red-700">{row.error}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {courseResult.rows.length > 50 && (
                  <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                    Showing first 50 of {courseResult.rows.length} rows. All valid rows will be imported.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Preview Results for Teachers */}
          {activeTab === 'teachers' && teacherResult && teacherResult.rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    {validTeacherCount} valid rows ready
                  </span>
                  {invalidTeacherCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                      <AlertCircle className="h-4 w-4" />
                      {invalidTeacherCount} rows skipped due to errors
                    </span>
                  )}
                </div>

                <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      importMode === 'append'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Append to faculty
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      importMode === 'replace'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Replace existing
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Teacher Name</th>
                      <th className="px-3 py-2.5">Designation</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {teacherResult.rows.slice(0, 50).map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={row.valid ? 'bg-white' : 'bg-red-50/40'}
                      >
                        <td className="px-3 py-2 font-mono-tabular text-xs text-slate-500">
                          {row.rowNumber}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {row.name || '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">{row.designation || '—'}</td>
                        <td className="px-3 py-2 text-xs">
                          {row.valid ? (
                            <span className="font-medium text-emerald-700">Ready</span>
                          ) : (
                            <span className="font-medium text-red-700">{row.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 rounded-b-lg">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={validCount === 0}
            onClick={handleConfirmImport}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
          >
            Import {validCount > 0 ? `${validCount} ${activeTab === 'courses' ? 'Courses' : 'Teachers'}` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};
