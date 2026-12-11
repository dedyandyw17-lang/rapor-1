import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Search,
  Table2,
} from 'lucide-react';
import type { ERaporState, Student, Subject } from '../types/erapor';
import { computeStudentAverage } from '../utils/description';
import { exportLegerExcel } from '../utils/excel';

interface LegerViewProps {
  state: ERaporState;
  subjects: Subject[];
  onNotify: (type: 'success' | 'error', message: string) => void;
}

type SortMode = 'default' | 'rank_asc' | 'rank_desc' | 'name_asc';

interface ComputedLegerRow {
  student: Student;
  originalIndex: number;
  sum: number;
  avg: number;
  validCount: number;
  rank: number | null;
}

export const LegerView: React.FC<LegerViewProps> = ({
  state,
  subjects,
  onNotify,
}) => {
  const { school, students } = state;
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [showAttendance, setShowAttendance] = useState(true);
  const [showEkskul, setShowEkskul] = useState(true);

  const legerData = useMemo(() => {
    const baseRows = students.map((student, originalIndex) => {
      let sum = 0;
      let validCount = 0;
      subjects.forEach((subj) => {
        const val = student.grades[subj.id]?.score;
        if (typeof val === 'number' && !Number.isNaN(val)) {
          sum += val;
          validCount += 1;
        }
      });
      const avg = computeStudentAverage(student, subjects);
      return {
        student,
        originalIndex,
        sum,
        avg,
        validCount,
        rank: null as number | null,
      };
    });

    // Compute class ranking (handles ties cleanly)
    const ranked = [...baseRows]
      .filter((r) => r.validCount > 0)
      .sort((a, b) => b.avg - a.avg || b.sum - a.sum);

    const rankMap = new Map<string, number>();
    let currentRank = 0;
    let prevAvg = -1;
    let prevSum = -1;
    ranked.forEach((row, idx) => {
      if (row.avg !== prevAvg || row.sum !== prevSum) {
        currentRank = idx + 1;
        prevAvg = row.avg;
        prevSum = row.sum;
      }
      rankMap.set(row.student.id, currentRank);
    });

    const rowsWithRank: ComputedLegerRow[] = baseRows.map((row) => ({
      ...row,
      rank: rankMap.get(row.student.id) ?? null,
    }));

    // Per-subject stats across the entire class
    const subjectStats = subjects.map((subj) => {
      const vals = students
        .map((s) => s.grades[subj.id]?.score)
        .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
      if (vals.length === 0) {
        return { avg: null, max: null, min: null, count: 0 };
      }
      const total = vals.reduce((a, b) => a + b, 0);
      return {
        avg: total / vals.length,
        max: Math.max(...vals),
        min: Math.min(...vals),
        count: vals.length,
      };
    });

    const validStudentAvgs = rowsWithRank.filter((r) => r.avg > 0);
    const overallClassAvg =
      validStudentAvgs.length > 0
        ? validStudentAvgs.reduce((acc, r) => acc + r.avg, 0) /
          validStudentAvgs.length
        : 0;

    const topStudent = ranked[0] ?? null;

    let bestSubject: { name: string; avg: number } | undefined;
    for (let idx = 0; idx < subjectStats.length; idx += 1) {
      const st = subjectStats[idx];
      if (st.avg !== null && (!bestSubject || st.avg > bestSubject.avg)) {
        bestSubject = {
          name: subjects[idx].shortName || subjects[idx].name,
          avg: st.avg,
        };
      }
    }

    const totalPossibleCells = students.length * subjects.length;
    const totalFilledCells = rowsWithRank.reduce(
      (acc, r) => acc + r.validCount,
      0
    );

    return {
      rowsWithRank,
      subjectStats,
      overallClassAvg,
      topStudent,
      bestSubject,
      totalPossibleCells,
      totalFilledCells,
    };
  }, [students, subjects]);

  const displayedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? legerData.rowsWithRank
      : legerData.rowsWithRank.filter(
          (r) =>
            r.student.namaLengkap.toLowerCase().includes(q) ||
            r.student.nisn.toLowerCase().includes(q) ||
            r.student.nis.toLowerCase().includes(q)
        );

    const copy = [...filtered];
    if (sortMode === 'rank_asc') {
      copy.sort((a, b) => {
        if (a.rank === null && b.rank === null) return a.originalIndex - b.originalIndex;
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        return a.rank - b.rank || a.originalIndex - b.originalIndex;
      });
    } else if (sortMode === 'rank_desc') {
      copy.sort((a, b) => {
        if (a.avg === 0 && b.avg === 0) return a.originalIndex - b.originalIndex;
        if (a.avg === 0) return 1;
        if (b.avg === 0) return -1;
        return a.avg - b.avg || a.sum - b.sum;
      });
    } else if (sortMode === 'name_asc') {
      copy.sort((a, b) =>
        a.student.namaLengkap.localeCompare(b.student.namaLengkap, 'id')
      );
    }
    return copy;
  }, [legerData.rowsWithRank, searchQuery, sortMode]);

  const handleDownloadLeger = () => {
    exportLegerExcel({ ...state, subjects });
    onNotify('success', 'File Excel Leger Nilai kelas berhasil diunduh.');
  };

  const handlePrintLeger = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Control Card */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Table2 className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-semibold">
                Leger Nilai Kelas {school.kelas}
              </h2>
              <span className="text-sm text-slate-500 font-mono tabular-nums">
                ({students.length} siswa · {subjects.length} mapel)
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Rekapitulasi nilai seluruh mata pelajaran, jumlah nilai, rata-rata, peringkat kelas, absensi, dan ekstrakurikuler siap cetak maupun ekspor Excel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadLeger}
              disabled={students.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Download Leger (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintLeger}
              disabled={students.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Leger</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">
              Rata-rata Kelas
            </p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              {legerData.overallClassAvg > 0
                ? legerData.overallClassAvg.toFixed(1)
                : '-'}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">
              Peringkat 1 Sementara
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
              {legerData.topStudent
                ? `${legerData.topStudent.student.namaLengkap} (${legerData.topStudent.avg.toFixed(1)})`
                : '-'}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">
              Mapel Rata-rata Tertinggi
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
              {legerData.bestSubject
                ? `${legerData.bestSubject.name} (${legerData.bestSubject.avg.toFixed(1)})`
                : '-'}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">
              Kelengkapan Nilai
            </p>
            <p className="text-xl font-semibold font-mono tabular-nums text-blue-700 mt-1">
              {legerData.totalPossibleCells > 0
                ? `${Math.round(
                    (legerData.totalFilledCells /
                      legerData.totalPossibleCells) *
                      100
                  )}%`
                : '0%'}
            </p>
          </div>
        </div>

        {/* Filters & Toggles */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NISN, atau NIS..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              aria-label="Urutkan leger"
            >
              <option value="default">Urutan Daftar Siswa</option>
              <option value="rank_asc">Peringkat (Tertinggi)</option>
              <option value="rank_desc">Rata-rata (Terendah)</option>
              <option value="name_asc">Nama Siswa (A–Z)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showAttendance}
                onChange={(e) => setShowAttendance(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Tampilkan Absensi (S/I/A)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showEkskul}
                onChange={(e) => setShowEkskul(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Tampilkan Ekstrakurikuler</span>
            </label>
          </div>
        </div>
      </div>

      {/* Printable & Scrollable Leger Table Container */}
      <div className="leger-print-sheet bg-white border border-slate-200 rounded-xl p-5">
        {/* Official Leger Header (Visible nicely on print and cleanly framed on screen) */}
        <div className="pb-4 mb-4 border-b border-slate-200 print:border-black flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 print:text-black uppercase tracking-tight">
              LEGER NILAI PESERTA DIDIK
            </h3>
            <p className="text-xs text-slate-600 print:text-black mt-0.5">
              {school.namaSekolah} · NPSN {school.npsn || '-'}
            </p>
          </div>
          <div className="text-xs text-slate-600 print:text-black sm:text-right space-y-0.5">
            <p className="font-medium">
              Kelas {school.kelas} · Fase {school.fase} · Semester{' '}
              {school.semester}
            </p>
            <p>
              Tahun Pelajaran {school.tahunPelajaran} · Wali Kelas:{' '}
              {school.waliKelas || '-'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 print:border-none rounded-lg">
          <table className="leger-print-table w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-2.5 text-center font-semibold w-10 border-r border-slate-200">
                  No
                </th>
                <th className="py-2.5 px-3 font-semibold min-w-[190px] border-r border-slate-200 md:sticky md:left-0 bg-slate-50 z-10 print:static">
                  Nama Peserta Didik
                </th>
                {subjects.map((subj) => (
                  <th
                    key={subj.id}
                    title={subj.name}
                    className="py-2.5 px-2 text-center font-semibold min-w-[60px] border-r border-slate-200"
                  >
                    <div>{subj.code}</div>
                    <div className="text-[10px] font-normal text-slate-500 print:text-black truncate max-w-[74px] mx-auto">
                      {subj.shortName || subj.name}
                    </div>
                  </th>
                ))}
                <th className="py-2.5 px-2.5 text-center font-semibold min-w-[60px] bg-blue-50/70 text-blue-900 border-r border-slate-200">
                  Jml
                </th>
                <th className="py-2.5 px-2.5 text-center font-semibold min-w-[62px] bg-blue-50/70 text-blue-900 border-r border-slate-200">
                  Rata²
                </th>
                <th className="py-2.5 px-2 text-center font-semibold min-w-[54px] bg-blue-50/70 text-blue-900 border-r border-slate-200">
                  Rank
                </th>
                {showAttendance && (
                  <>
                    <th
                      className="py-2.5 px-2 text-center font-semibold w-10 border-r border-slate-200"
                      title="Sakit (hari)"
                    >
                      S
                    </th>
                    <th
                      className="py-2.5 px-2 text-center font-semibold w-10 border-r border-slate-200"
                      title="Izin (hari)"
                    >
                      I
                    </th>
                    <th
                      className="py-2.5 px-2 text-center font-semibold w-10 border-r border-slate-200"
                      title="Tanpa Keterangan / Alpha (hari)"
                    >
                      A
                    </th>
                  </>
                )}
                {showEkskul && (
                  <th className="py-2.5 px-3 font-semibold min-w-[170px]">
                    Ekstrakurikuler
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {students.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      subjects.length +
                      5 +
                      (showAttendance ? 3 : 0) +
                      (showEkskul ? 1 : 0)
                    }
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    Belum ada data siswa. Tambahkan siswa di menu Data Siswa atau klik &ldquo;Isi Data Contoh&rdquo; pada Ringkasan.
                  </td>
                </tr>
              ) : displayedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      subjects.length +
                      5 +
                      (showAttendance ? 3 : 0) +
                      (showEkskul ? 1 : 0)
                    }
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    Tidak ada siswa yang sesuai dengan kata kunci pencarian.
                  </td>
                </tr>
              ) : (
                displayedRows.map((row, idx) => {
                  const s = row.student;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-2.5 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200 md:sticky md:left-0 bg-white z-10 print:static">
                        <div className="font-medium text-slate-900 leading-tight">
                          {s.namaLengkap}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-500 print:text-black">
                          NIS: {s.nis || '-'} · NISN: {s.nisn || '-'}
                        </div>
                      </td>
                      {subjects.map((subj) => {
                        const score = s.grades[subj.id]?.score;
                        const hasScore =
                          typeof score === 'number' && !Number.isNaN(score);
                        const isLow = hasScore && score < 70;
                        return (
                          <td
                            key={subj.id}
                            className={`py-2 px-2 text-center font-mono tabular-nums border-r border-slate-200 ${
                              isLow
                                ? 'text-amber-700 font-semibold print:text-black'
                                : hasScore
                                  ? 'text-slate-900'
                                  : 'text-slate-400'
                            }`}
                          >
                            {hasScore ? score : '-'}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2.5 text-center font-mono tabular-nums font-semibold text-slate-900 bg-blue-50/30 border-r border-slate-200">
                        {row.validCount > 0 ? row.sum : '-'}
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono tabular-nums font-semibold text-blue-800 print:text-black bg-blue-50/30 border-r border-slate-200">
                        {row.avg > 0 ? row.avg.toFixed(1) : '-'}
                      </td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums font-semibold text-slate-900 bg-blue-50/30 border-r border-slate-200">
                        {row.rank !== null ? row.rank : '-'}
                      </td>
                      {showAttendance && (
                        <>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-700 border-r border-slate-200">
                            {s.ketidakhadiran?.sakit ?? 0}
                          </td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-700 border-r border-slate-200">
                            {s.ketidakhadiran?.izin ?? 0}
                          </td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-700 border-r border-slate-200">
                            {s.ketidakhadiran?.tanpaKeterangan ?? 0}
                          </td>
                        </>
                      )}
                      {showEkskul && (
                        <td className="py-2 px-3 text-slate-700">
                          {s.ekstrakurikuler.length === 0
                            ? '-'
                            : s.ekstrakurikuler
                                .map((e) => `${e.kegiatan} (${e.predikat})`)
                                .join(', ')}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>

            {students.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-medium text-slate-800">
                <tr className="border-b border-slate-200">
                  <td className="py-2 px-2 border-r border-slate-200" />
                  <td className="py-2 px-3 font-semibold border-r border-slate-200 md:sticky md:left-0 bg-slate-50 z-10 print:static">
                    Rata-rata Kelas
                  </td>
                  {legerData.subjectStats.map((st, idx) => (
                    <td
                      key={subjects[idx].id}
                      className="py-2 px-2 text-center font-mono tabular-nums border-r border-slate-200"
                    >
                      {st.avg !== null ? st.avg.toFixed(1) : '-'}
                    </td>
                  ))}
                  <td className="py-2 px-2 text-center border-r border-slate-200">
                    -
                  </td>
                  <td className="py-2 px-2 text-center font-mono tabular-nums font-bold text-blue-800 print:text-black border-r border-slate-200">
                    {legerData.overallClassAvg > 0
                      ? legerData.overallClassAvg.toFixed(1)
                      : '-'}
                  </td>
                  <td className="py-2 px-2 text-center border-r border-slate-200">
                    -
                  </td>
                  {showAttendance && (
                    <>
                      <td className="py-2 px-2 border-r border-slate-200" />
                      <td className="py-2 px-2 border-r border-slate-200" />
                      <td className="py-2 px-2 border-r border-slate-200" />
                    </>
                  )}
                  {showEkskul && <td className="py-2 px-3" />}
                </tr>
                <tr className="border-b border-slate-200">
                  <td className="py-2 px-2 border-r border-slate-200" />
                  <td className="py-2 px-3 border-r border-slate-200 md:sticky md:left-0 bg-slate-50 z-10 print:static">
                    Nilai Tertinggi
                  </td>
                  {legerData.subjectStats.map((st, idx) => (
                    <td
                      key={subjects[idx].id}
                      className="py-2 px-2 text-center font-mono tabular-nums border-r border-slate-200"
                    >
                      {st.max !== null ? st.max : '-'}
                    </td>
                  ))}
                  <td
                    colSpan={3 + (showAttendance ? 3 : 0) + (showEkskul ? 1 : 0)}
                    className="py-2 px-3"
                  />
                </tr>
                <tr>
                  <td className="py-2 px-2 border-r border-slate-200" />
                  <td className="py-2 px-3 border-r border-slate-200 md:sticky md:left-0 bg-slate-50 z-10 print:static">
                    Nilai Terendah
                  </td>
                  {legerData.subjectStats.map((st, idx) => (
                    <td
                      key={subjects[idx].id}
                      className="py-2 px-2 text-center font-mono tabular-nums border-r border-slate-200"
                    >
                      {st.min !== null ? st.min : '-'}
                    </td>
                  ))}
                  <td
                    colSpan={3 + (showAttendance ? 3 : 0) + (showEkskul ? 1 : 0)}
                    className="py-2 px-3"
                  />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Print-only signature block */}
        <div className="hidden print:grid grid-cols-2 gap-12 mt-8 text-[9.5pt] avoid-break">
          <div className="pl-4">
            <p>Mengetahui,</p>
            <p>Kepala {school.namaSekolah}</p>
            <div className="h-16" />
            <p className="font-bold underline">{school.kepalaSekolah}</p>
            <p>NIP. {school.nipKepalaSekolah || '-'}</p>
          </div>
          <div className="pl-20">
            <p>{school.tempatTanggalRapor}</p>
            <p>Wali Kelas {school.kelas},</p>
            <div className="h-16" />
            <p className="font-bold underline">{school.waliKelas}</p>
            <p>NIP. {school.nipWaliKelas || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
