import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Printer, X } from 'lucide-react';
import type {
  ActiveTab,
  ERaporState,
  KokurikulerTemplate,
  SchoolInfo,
  Student,
  Subject,
} from './types/erapor';
import {
  createDummyDataState,
  DEFAULT_KOKURIKULER_TEMPLATES,
} from './data/defaults';
import {
  applyCurriculumTpsToState,
  detectExplicitGradeFromKelas,
  detectGradeLevelFromKelas,
  getDefaultKelasLabelForFase,
  getFaseForGradeLevel,
} from './data/tpTemplates';
import {
  loadERaporState,
  saveERaporState,
} from './utils/storage';
import { exportERaporExcel, importERaporExcel } from './utils/excel';
import { DashboardView } from './components/DashboardView';
import { SchoolSettingsView } from './components/SchoolSettingsView';
import { StudentManagementView } from './components/StudentManagementView';
import { GradeSpreadsheetView } from './components/GradeSpreadsheetView';
import { KokurikulerInputView } from './components/KokurikulerInputView';
import { TpBankView } from './components/TpBankView';
import { LegerView } from './components/LegerView';
import { ReportCardView } from './components/ReportCardView';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'dashboard', label: 'Ringkasan' },
  { id: 'sekolah', label: 'Sekolah' },
  { id: 'siswa', label: 'Data Siswa' },
  { id: 'nilai', label: 'Input Nilai' },
  { id: 'kokurikuler', label: 'Input Kokurikuler' },
  { id: 'tp', label: 'Bank TP' },
  { id: 'leger', label: 'Leger' },
];

export default function App() {
  const [state, setState] = useState<ERaporState>(() => loadERaporState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveERaporState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  const handleSchoolChange = (updatedSchool: SchoolInfo) => {
    const prevSchool = state.school;
    const faseChanged = updatedSchool.fase !== prevSchool.fase;
    const kelasChanged = updatedSchool.kelas !== prevSchool.kelas;

    let nextSchool = { ...updatedSchool };
    let shouldSyncTps = false;

    if (faseChanged) {
      const currentGrade = detectGradeLevelFromKelas(nextSchool.kelas, prevSchool.fase);
      if (getFaseForGradeLevel(currentGrade) !== nextSchool.fase) {
        nextSchool.kelas = getDefaultKelasLabelForFase(nextSchool.fase);
      }
      shouldSyncTps = true;
    } else if (kelasChanged) {
      const explicitGrade = detectExplicitGradeFromKelas(nextSchool.kelas);
      if (explicitGrade !== null) {
        const expectedFase = getFaseForGradeLevel(explicitGrade);
        const prevGrade = detectGradeLevelFromKelas(prevSchool.kelas, prevSchool.fase);
        if (expectedFase !== nextSchool.fase) {
          nextSchool.fase = expectedFase;
        }
        if (explicitGrade !== prevGrade || expectedFase !== prevSchool.fase) {
          shouldSyncTps = true;
        }
      }
    }

    if (shouldSyncTps) {
      const { subjects: syncedSubjects, students: syncedStudents } =
        applyCurriculumTpsToState(
          state.subjects,
          state.students,
          nextSchool.fase,
          nextSchool.kelas
        );
      setState((prev) => ({
        ...prev,
        school: nextSchool,
        subjects: syncedSubjects,
        students: syncedStudents,
      }));
      notify(
        'success',
        `Fase ${nextSchool.fase} (Kelas ${nextSchool.kelas}) diterapkan. Bank TP dan deskripsi rapor otomatis disesuaikan.`
      );
      return;
    }

    setState((prev) => ({ ...prev, school: nextSchool }));
  };

  const handleSyncTpsToCurrentPhase = () => {
    const { subjects: syncedSubjects, students: syncedStudents } =
      applyCurriculumTpsToState(
        state.subjects,
        state.students,
        state.school.fase,
        state.school.kelas
      );
    setState((prev) => ({
      ...prev,
      subjects: syncedSubjects,
      students: syncedStudents,
    }));
    notify(
      'success',
      `Seluruh Bank TP disesuaikan ke Fase ${state.school.fase} · Kelas ${state.school.kelas}.`
    );
  };

  const handleStudentsChange = (students: Student[]) => {
    setState((prev) => ({ ...prev, students }));
  };

  const handleSubjectsChange = (subjects: Subject[]) => {
    setState((prev) => ({ ...prev, subjects }));
  };

  const handleKokurikulerTemplatesChange = (
    kokurikulerTemplates: KokurikulerTemplate[]
  ) => {
    setState((prev) => ({ ...prev, kokurikulerTemplates }));
  };

  const handleLoadDummy = () => {
    setState(createDummyDataState());
    notify('success', 'Data contoh Kelas 5 Fase C berhasil dimuat.');
  };

  const handleExportExcel = () => {
    exportERaporExcel(state);
    notify('success', 'File Excel (.xlsx) format E-Rapor SD berhasil diunduh.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importERaporExcel(file, state);
      setState(imported);
      notify(
        'success',
        `Data Excel berhasil diimpor (${imported.students.length} siswa).`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Gagal membaca file Excel.'
      );
    } finally {
      if (importInputRef.current) {
        importInputRef.current.value = '';
      }
    }
  };

  const activeSubjects = state.subjects.filter((s) => s.enabled !== false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <input
        ref={importInputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            E-Rapor Merdeka
          </button>

          <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-blue-700 border-blue-700 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('rapor')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'rapor'
                  ? 'bg-slate-900 text-white'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Rapor</span>
            </button>
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="md:hidden border-t border-slate-200 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-blue-700 font-semibold underline underline-offset-4'
                    : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
        {toast && (
          <div
            role="status"
            className={`no-print mb-5 px-4 py-3 rounded-lg border flex items-center justify-between gap-3 text-sm ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            state={{ ...state, subjects: activeSubjects }}
            onNavigate={setActiveTab}
            onLoadDummy={handleLoadDummy}
            onExportExcel={handleExportExcel}
            onImportExcelClick={() => importInputRef.current?.click()}
          />
        )}

        {activeTab === 'sekolah' && (
          <SchoolSettingsView
            school={state.school}
            subjects={state.subjects}
            onChange={handleSchoolChange}
            onSubjectsChange={handleSubjectsChange}
            onNotify={notify}
          />
        )}

        {activeTab === 'siswa' && (
          <StudentManagementView
            students={state.students}
            subjects={activeSubjects}
            onChange={handleStudentsChange}
            onNotify={notify}
          />
        )}

        {activeTab === 'nilai' && (
          <GradeSpreadsheetView
            students={state.students}
            subjects={activeSubjects}
            onChange={handleStudentsChange}
            onNotify={notify}
          />
        )}

        {activeTab === 'kokurikuler' && (
          <KokurikulerInputView
            students={state.students}
            templates={
              state.kokurikulerTemplates ?? DEFAULT_KOKURIKULER_TEMPLATES
            }
            onStudentsChange={handleStudentsChange}
            onTemplatesChange={handleKokurikulerTemplatesChange}
            onGoToReport={() => setActiveTab('rapor')}
            onNotify={notify}
          />
        )}

        {activeTab === 'tp' && (
          <TpBankView
            school={state.school}
            subjects={state.subjects}
            onChange={handleSubjectsChange}
            onSchoolChange={handleSchoolChange}
            onResetTpsForPhase={handleSyncTpsToCurrentPhase}
            onNotify={notify}
          />
        )}

        {activeTab === 'leger' && (
          <LegerView
            state={state}
            subjects={activeSubjects}
            onNotify={notify}
          />
        )}

        {activeTab === 'rapor' && (
          <ReportCardView
            school={state.school}
            subjects={activeSubjects}
            students={state.students}
          />
        )}
      </main>
    </div>
  );
}
