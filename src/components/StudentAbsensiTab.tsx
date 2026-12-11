import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck2, Search, Sparkles, X } from 'lucide-react';
import type { Student, Subject } from '../types/erapor';
import {
  extractAbsensiFromPhoto,
  generateAiDescription,
} from '../utils/aiClient';
import { computeStudentAverage } from '../utils/description';
import { PhotoUploadButton } from './PhotoUploadButton';

interface StudentAbsensiTabProps {
  students: Student[];
  subjects: Subject[];
  onChange: (students: Student[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  focusedStudentId?: string | null;
  onClearFocus?: () => void;
}

type AttendanceField = 'sakit' | 'izin' | 'tanpaKeterangan';
const ATTENDANCE_FIELDS: AttendanceField[] = [
  'sakit',
  'izin',
  'tanpaKeterangan',
];

export const StudentAbsensiTab: React.FC<StudentAbsensiTabProps> = ({
  students,
  subjects,
  onChange,
  onNotify,
  focusedStudentId,
  onClearFocus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [bulkAiLoading, setBulkAiLoading] = useState(false);

  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  useEffect(() => {
    if (focusedStudentId && rowRefs.current[focusedStudentId]) {
      rowRefs.current[focusedStudentId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [focusedStudentId]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.namaLengkap.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const summary = useMemo(() => {
    let totalSakit = 0;
    let totalIzin = 0;
    let totalAlpha = 0;
    let fullAttendance = 0;

    students.forEach((s) => {
      const sVal = s.ketidakhadiran?.sakit ?? 0;
      const iVal = s.ketidakhadiran?.izin ?? 0;
      const aVal = s.ketidakhadiran?.tanpaKeterangan ?? 0;
      totalSakit += sVal;
      totalIzin += iVal;
      totalAlpha += aVal;
      if (sVal === 0 && iVal === 0 && aVal === 0) {
        fullAttendance += 1;
      }
    });

    return { totalSakit, totalIzin, totalAlpha, fullAttendance };
  }, [students]);

  const updateAttendance = (
    studentId: string,
    field: AttendanceField,
    rawValue: string
  ) => {
    const num = Math.max(0, Math.floor(Number(rawValue) || 0));
    onChange(
      students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              ketidakhadiran: {
                ...s.ketidakhadiran,
                [field]: num,
              },
            }
          : s
      )
    );
  };

  const updateHomeroomNote = (studentId: string, note: string) => {
    onChange(
      students.map((s) =>
        s.id === studentId ? { ...s, catatanWaliKelas: note } : s
      )
    );
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    let nextRow = rowIdx;
    let nextCol = colIdx;

    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      nextRow = Math.min(filteredStudents.length - 1, rowIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextRow = Math.max(0, rowIdx - 1);
    } else if (e.key === 'ArrowRight') {
      if (colIdx < ATTENDANCE_FIELDS.length - 1) {
        e.preventDefault();
        nextCol = colIdx + 1;
      }
    } else if (e.key === 'ArrowLeft') {
      if (colIdx > 0) {
        e.preventDefault();
        nextCol = colIdx - 1;
      }
    } else {
      return;
    }

    const target = cellRefs.current[`${nextRow}-${nextCol}`];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handlePhotoScanAbsensi = async (file: File) => {
    if (students.length === 0) {
      onNotify('error', 'Tambahkan data siswa terlebih dahulu.');
      return;
    }
    try {
      const records = await extractAbsensiFromPhoto(file, students);
      if (!records || records.length === 0) {
        onNotify('error', 'Tidak ada data absensi yang terbaca dari foto.');
        return;
      }

      const byId = new Map(students.map((s) => [s.id, s]));
      const byName = new Map(
        students.map((s) => [s.namaLengkap.toLowerCase().trim(), s])
      );

      let updatedCount = 0;
      const patchMap = new Map<
        string,
        { sakit: number; izin: number; tanpaKeterangan: number }
      >();

      for (const rec of records) {
        const target =
          (rec.matchedStudentId && byId.get(rec.matchedStudentId)) ||
          byName.get((rec.detectedName || '').toLowerCase().trim());
        if (!target) continue;
        patchMap.set(target.id, {
          sakit: Math.max(0, Number(rec.sakit) || 0),
          izin: Math.max(0, Number(rec.izin) || 0),
          tanpaKeterangan: Math.max(0, Number(rec.tanpaKeterangan) || 0),
        });
        updatedCount += 1;
      }

      if (updatedCount === 0) {
        onNotify(
          'error',
          'Foto terbaca, namun nama siswa tidak cocok dengan daftar siswa kelas ini.'
        );
        return;
      }

      onChange(
        students.map((s) => {
          const patch = patchMap.get(s.id);
          return patch ? { ...s, ketidakhadiran: patch } : s;
        })
      );
      onNotify(
        'success',
        `AI menyalin rekap absensi untuk ${updatedCount} siswa.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memindai foto absensi.'
      );
    }
  };

  const handleGenerateSingleNote = async (student: Student) => {
    setAiLoadingId(student.id);
    try {
      const avg = computeStudentAverage(student, subjects);
      const text = await generateAiDescription({
        mode: 'homeroom_note',
        studentName: student.namaLengkap,
        averageScore: avg,
      });
      if (text) {
        updateHomeroomNote(student.id, text);
        onNotify(
          'success',
          `Catatan wali kelas untuk ${student.namaLengkap} disusun.`
        );
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menyusun catatan AI.'
      );
    } finally {
      setAiLoadingId(null);
    }
  };

  const handleGenerateEmptyNotes = async () => {
    const targets = students.filter((s) => !s.catatanWaliKelas.trim());
    if (targets.length === 0) {
      onNotify('success', 'Seluruh siswa sudah memiliki Catatan Wali Kelas.');
      return;
    }

    setBulkAiLoading(true);
    try {
      const updatedMap = new Map<string, string>();
      for (const student of targets) {
        const avg = computeStudentAverage(student, subjects);
        const text = await generateAiDescription({
          mode: 'homeroom_note',
          studentName: student.namaLengkap,
          averageScore: avg,
        });
        if (text) {
          updatedMap.set(student.id, text);
        }
      }

      onChange(
        students.map((s) => {
          const generated = updatedMap.get(s.id);
          return generated ? { ...s, catatanWaliKelas: generated } : s;
        })
      );
      onNotify(
        'success',
        `Catatan Wali Kelas AI dibuat untuk ${updatedMap.size} siswa.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menyusun catatan AI massal.'
      );
    } finally {
      setBulkAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <CalendarCheck2 className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-semibold">
                Absensi & Catatan Wali Kelas per Siswa
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              Isi jumlah hari ketidakhadiran (Sakit, Izin, Tanpa Keterangan) dan catatan wali kelas langsung per siswa. Gunakan tombol panah atau Enter untuk berpindah antar sel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PhotoUploadButton
              label="Salin Absensi dari Foto (AI)"
              variant="primary"
              onFileSelected={handlePhotoScanAbsensi}
            />
            <button
              type="button"
              onClick={handleGenerateEmptyNotes}
              disabled={bulkAiLoading || students.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {bulkAiLoading ? 'Menyusun...' : 'Lengkapi Catatan Kosong (AI)'}
              </span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">Hadir Penuh</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
              {summary.fullAttendance}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                / {students.length} siswa
              </span>
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">Total Sakit</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              {summary.totalSakit}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                hari
              </span>
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">Total Izin</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              {summary.totalIzin}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                hari
              </span>
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">
              Total Tanpa Keterangan
            </p>
            <p className="text-xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
              {summary.totalAlpha}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                hari
              </span>
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NISN, atau NIS..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          {focusedStudentId && onClearFocus && (
            <button
              type="button"
              onClick={onClearFocus}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hapus Sorotan</span>
            </button>
          )}
        </div>

        {/* Attendance Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3 w-12 text-center font-semibold">
                  No
                </th>
                <th className="py-2.5 px-3 font-semibold min-w-[200px]">
                  Nama Siswa
                </th>
                <th className="py-2.5 px-2 font-semibold text-center w-24">
                  Sakit
                </th>
                <th className="py-2.5 px-2 font-semibold text-center w-24">
                  Izin
                </th>
                <th className="py-2.5 px-2 font-semibold text-center w-28">
                  Tanpa Ket.
                </th>
                <th className="py-2.5 px-2 font-semibold text-center w-20">
                  Total
                </th>
                <th className="py-2.5 px-3 font-semibold min-w-[280px]">
                  Catatan Wali Kelas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Belum ada siswa di kelas ini. Tambahkan siswa terlebih dahulu pada sub-menu Daftar Siswa.
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Tidak ada siswa yang sesuai dengan kata kunci pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, rowIdx) => {
                  const globalIdx = students.findIndex(
                    (s) => s.id === student.id
                  );
                  const total =
                    (student.ketidakhadiran?.sakit ?? 0) +
                    (student.ketidakhadiran?.izin ?? 0) +
                    (student.ketidakhadiran?.tanpaKeterangan ?? 0);
                  const isFocused = focusedStudentId === student.id;

                  return (
                    <tr
                      key={student.id}
                      ref={(el) => {
                        rowRefs.current[student.id] = el;
                      }}
                      className={`transition-colors ${
                        isFocused ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-500 align-top">
                        {globalIdx + 1}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        <p className="font-medium text-slate-900">
                          {student.namaLengkap}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          NISN: {student.nisn || '-'} · NIS: {student.nis || '-'}
                        </p>
                      </td>
                      {ATTENDANCE_FIELDS.map((field, colIdx) => (
                        <td
                          key={field}
                          className="py-2 px-2 text-center align-top"
                        >
                          <input
                            ref={(el) => {
                              cellRefs.current[`${rowIdx}-${colIdx}`] = el;
                            }}
                            type="number"
                            min={0}
                            value={student.ketidakhadiran[field]}
                            onChange={(e) =>
                              updateAttendance(student.id, field, e.target.value)
                            }
                            onKeyDown={(e) =>
                              handleCellKeyDown(e, rowIdx, colIdx)
                            }
                            aria-label={`${field} ${student.namaLengkap}`}
                            className="w-16 px-2 py-1.5 text-center text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                          />
                        </td>
                      ))}
                      <td className="py-2.5 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 align-top">
                        {total}
                      </td>
                      <td className="py-2 px-3 align-top">
                        <div className="flex items-start gap-2">
                          <textarea
                            rows={2}
                            value={student.catatanWaliKelas}
                            onChange={(e) =>
                              updateHomeroomNote(student.id, e.target.value)
                            }
                            placeholder="Catatan perkembangan & motivasi siswa..."
                            className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                          />
                          <button
                            type="button"
                            onClick={() => handleGenerateSingleNote(student)}
                            disabled={aiLoadingId === student.id}
                            title="Susun catatan wali kelas dengan AI"
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {aiLoadingId === student.id ? '...' : 'AI'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
