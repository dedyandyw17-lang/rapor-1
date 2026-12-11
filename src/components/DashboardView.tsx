import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Building2,
  Camera,
  Database,
  Download,
  Printer,
  Table2,
  Upload,
  Users,
} from 'lucide-react';
import type { ActiveTab, ERaporState } from '../types/erapor';
import { computeClassSubjectAverages, computeStudentAverage } from '../utils/description';

interface DashboardViewProps {
  state: ERaporState;
  onNavigate: (tab: ActiveTab) => void;
  onLoadDummy: () => void;
  onExportExcel: () => void;
  onImportExcelClick: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onLoadDummy,
  onExportExcel,
  onImportExcelClick,
}) => {
  const classAverages = useMemo(
    () => computeClassSubjectAverages(state.students, state.subjects),
    [state.students, state.subjects]
  );

  const overallAverage = useMemo(() => {
    if (state.students.length === 0) return 0;
    const avgs = state.students
      .map((s) => computeStudentAverage(s, state.subjects))
      .filter((v) => v > 0);
    if (avgs.length === 0) return 0;
    return Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 10) / 10;
  }, [state.students, state.subjects]);

  const gradeCompletion = useMemo(() => {
    const totalCells = state.students.length * state.subjects.length;
    if (totalCells === 0) return { filled: 0, total: 0, pct: 0 };
    let filled = 0;
    for (const student of state.students) {
      for (const subject of state.subjects) {
        const s = student.grades[subject.id]?.score;
        if (typeof s === 'number' && !Number.isNaN(s)) filled += 1;
      }
    }
    return {
      filled,
      total: totalCells,
      pct: Math.round((filled / totalCells) * 100),
    };
  }, [state.students, state.subjects]);

  const chartData = useMemo(
    () =>
      state.subjects.map((s) => ({
        name: s.code,
        fullName: s.name,
        rataRata: classAverages[s.id] ?? 0,
      })),
    [state.subjects, classAverages]
  );

  return (
    <div className="space-y-6">
      {/* Summary Header & Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900">
              {state.school.namaSekolah || 'E-Rapor Kurikulum Merdeka'}
            </h1>
            <p className="text-sm text-slate-600">
              Kelas {state.school.kelas} · Fase {state.school.fase} · Semester {state.school.semester} · Tahun Pelajaran {state.school.tahunPelajaran}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onLoadDummy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-blue-700" />
              <span>Isi Data Contoh</span>
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-emerald-700" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={onImportExcelClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>Import Excel</span>
            </button>
          </div>
        </div>

        {/* 4-column Key Metrics Strip */}
        <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500">Peserta Didik</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {state.students.length}
              <span className="text-sm font-normal text-slate-500"> / 50</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Mata Pelajaran</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {state.subjects.length}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Rata-rata Kelas</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {overallAverage > 0 ? overallAverage.toFixed(1) : '-'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Kelengkapan Nilai</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {gradeCompletion.pct}%
              <span className="text-xs font-normal text-slate-500 ml-1.5">
                ({gradeCompletion.filled}/{gradeCompletion.total})
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Chart + Workflow Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Rata-rata Capaian Kelas per Mata Pelajaran
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pembandingan nilai rata-rata kelas untuk setiap muatan pelajaran Fase {state.school.fase}
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  formatter={(value) => [`${value ?? 0}`, 'Rata-rata Kelas']}
                />
                <Bar
                  dataKey="rataRata"
                  fill="#1d4ed8"
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Alur Kerja & Pindai Foto AI
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih langkah atau unggah foto dokumen pada masing-masing modul
            </p>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => onNavigate('sekolah')}
              className="w-full p-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    1. Pengaturan Sekolah & Wali Kelas
                  </p>
                  <p className="text-xs text-slate-600">
                    Dukung salin otomatis dari foto kop surat / SK
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('siswa')}
              className="w-full p-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    2. Data Siswa, Kokurikuler & Ekskul
                  </p>
                  <p className="text-xs text-slate-600">
                    Ekstrak daftar hadir dari foto hingga 50 siswa
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('nilai')}
              className="w-full p-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Table2 className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    3. Input Nilai Spreadsheet & Checklist TP
                  </p>
                  <p className="text-xs text-slate-600">
                    Navigasi panah ala Excel + salin nilai dari foto leger
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('kokurikuler')}
              className="w-full p-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Table2 className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    4. Input &amp; Pilihan Kokurikuler
                  </p>
                  <p className="text-xs text-slate-600">
                    Pilih dan sesuaikan kegiatan kokurikuler yang dicetak di rapor
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('rapor')}
              className="w-full p-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Printer className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    5. Pratinjau & Cetak Rapor A4/F4
                  </p>
                  <p className="text-xs text-slate-600">
                    Cetak per siswa atau massal satu kelas sekaligus
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5 text-xs text-slate-600">
            <Camera className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              Semua data tersimpan otomatis di browser (<code className="font-mono">localStorage</code>). Gunakan Export Excel (format leger & format resmi E-Rapor SD) untuk cadangan atau impor nilai dari Excel.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
