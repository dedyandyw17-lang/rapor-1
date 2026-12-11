import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  RotateCcw,
  Sparkles,
  Square,
  Table2,
  Wand2,
} from 'lucide-react';
import type { Student, Subject } from '../types/erapor';
import { createEmptyStudent, MAX_STUDENTS } from '../data/defaults';
import {
  buildCompetencyDescription,
  computeClassSubjectAverages,
  computeStudentAverage,
} from '../utils/description';
import { extractGradesFromPhoto, generateAiDescription } from '../utils/aiClient';
import { PhotoUploadButton } from './PhotoUploadButton';

interface GradeSpreadsheetViewProps {
  students: Student[];
  subjects: Subject[];
  onChange: (students: Student[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const GradeSpreadsheetView: React.FC<GradeSpreadsheetViewProps> = ({
  students,
  subjects,
  onChange,
  onNotify,
}) => {
  const [activeCell, setActiveCell] = useState<{
    rowIdx: number;
    colIdx: number;
  }>({ rowIdx: 0, colIdx: 0 });
  const [aiDescLoading, setAiDescLoading] = useState(false);

  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const safeRowIdx =
    students.length > 0 ? Math.min(activeCell.rowIdx, students.length - 1) : 0;
  const safeColIdx =
    subjects.length > 0 ? Math.min(activeCell.colIdx, subjects.length - 1) : 0;

  const activeStudent = students[safeRowIdx] ?? null;
  const activeSubject = subjects[safeColIdx] ?? null;

  const classAverages = useMemo(
    () => computeClassSubjectAverages(students, subjects),
    [students, subjects]
  );

  const focusCell = (rowIdx: number, colIdx: number) => {
    const clampedRow = Math.max(0, Math.min(students.length - 1, rowIdx));
    const clampedCol = Math.max(0, Math.min(subjects.length - 1, colIdx));
    setActiveCell({ rowIdx: clampedRow, colIdx: clampedCol });
    const key = `${clampedRow}-${clampedCol}`;
    const el = cellRefs.current[key];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    const input = e.currentTarget;
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    } else if (e.key === 'ArrowRight') {
      if (input.selectionStart === input.value.length) {
        e.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      }
    } else if (e.key === 'ArrowLeft') {
      if (input.selectionStart === 0) {
        e.preventDefault();
        focusCell(rowIdx, colIdx - 1);
      }
    }
  };

  const handleScoreChange = (
    studentId: string,
    subject: Subject,
    rawVal: string
  ) => {
    const trimmed = rawVal.trim();
    let numericScore: number | null = null;
    if (trimmed !== '') {
      const parsed = Number(trimmed);
      if (Number.isNaN(parsed)) return;
      numericScore = Math.max(0, Math.min(100, Math.round(parsed)));
    }

    onChange(
      students.map((student) => {
        if (student.id !== studentId) return student;
        const currentGrade = student.grades[subject.id] ?? {
          score: null,
          masteredTpIds: [],
          guidanceTpIds: [],
          description: '',
          isManualDescription: false,
        };

        // Auto-suggest TP checklist if none selected yet and score is entered
        let masteredTpIds = currentGrade.masteredTpIds;
        let guidanceTpIds = currentGrade.guidanceTpIds;

        if (
          numericScore !== null &&
          masteredTpIds.length === 0 &&
          guidanceTpIds.length === 0 &&
          subject.tps.length > 0
        ) {
          if (numericScore >= 88) {
            masteredTpIds = subject.tps.map((t) => t.id);
          } else if (numericScore >= 78) {
            masteredTpIds = subject.tps
              .slice(0, Math.max(1, subject.tps.length - 1))
              .map((t) => t.id);
            if (subject.tps.length > 1) {
              guidanceTpIds = [subject.tps[subject.tps.length - 1].id];
            }
          } else {
            const split = Math.max(1, Math.floor(subject.tps.length / 2));
            masteredTpIds = subject.tps.slice(0, split).map((t) => t.id);
            guidanceTpIds = subject.tps.slice(split).map((t) => t.id);
          }
        }

        const nextDescription = currentGrade.isManualDescription
          ? currentGrade.description
          : buildCompetencyDescription({
              studentName: student.namaLengkap,
              score: numericScore,
              subject,
              masteredTpIds,
              guidanceTpIds,
            });

        return {
          ...student,
          grades: {
            ...student.grades,
            [subject.id]: {
              ...currentGrade,
              score: numericScore,
              masteredTpIds,
              guidanceTpIds,
              description: nextDescription,
            },
          },
        };
      })
    );
  };

  const toggleTpStatus = (
    studentId: string,
    subject: Subject,
    tpId: string,
    target: 'mastered' | 'guidance'
  ) => {
    onChange(
      students.map((student) => {
        if (student.id !== studentId) return student;
        const current = student.grades[subject.id] ?? {
          score: null,
          masteredTpIds: [],
          guidanceTpIds: [],
          description: '',
          isManualDescription: false,
        };

        let mastered = [...current.masteredTpIds];
        let guidance = [...current.guidanceTpIds];

        if (target === 'mastered') {
          if (mastered.includes(tpId)) {
            mastered = mastered.filter((id) => id !== tpId);
          } else {
            mastered.push(tpId);
            guidance = guidance.filter((id) => id !== tpId);
          }
        } else {
          if (guidance.includes(tpId)) {
            guidance = guidance.filter((id) => id !== tpId);
          } else {
            guidance.push(tpId);
            mastered = mastered.filter((id) => id !== tpId);
          }
        }

        const nextDescription = current.isManualDescription
          ? current.description
          : buildCompetencyDescription({
              studentName: student.namaLengkap,
              score: current.score,
              subject,
              masteredTpIds: mastered,
              guidanceTpIds: guidance,
            });

        return {
          ...student,
          grades: {
            ...student.grades,
            [subject.id]: {
              ...current,
              masteredTpIds: mastered,
              guidanceTpIds: guidance,
              description: nextDescription,
            },
          },
        };
      })
    );
  };

  const updateManualDescription = (
    studentId: string,
    subjectId: string,
    text: string,
    isManual: boolean
  ) => {
    onChange(
      students.map((student) => {
        if (student.id !== studentId) return student;
        const current = student.grades[subjectId] ?? {
          score: null,
          masteredTpIds: [],
          guidanceTpIds: [],
          description: '',
          isManualDescription: false,
        };
        return {
          ...student,
          grades: {
            ...student.grades,
            [subjectId]: {
              ...current,
              description: text,
              isManualDescription: isManual,
            },
          },
        };
      })
    );
  };

  const handleResetAutoDescription = () => {
    if (!activeStudent || !activeSubject) return;
    const g = activeStudent.grades[activeSubject.id];
    const autoDesc = buildCompetencyDescription({
      studentName: activeStudent.namaLengkap,
      score: g?.score ?? null,
      subject: activeSubject,
      masteredTpIds: g?.masteredTpIds ?? [],
      guidanceTpIds: g?.guidanceTpIds ?? [],
    });
    updateManualDescription(activeStudent.id, activeSubject.id, autoDesc, false);
    onNotify('success', 'Deskripsi dikembalikan ke format otomatis Kurikulum Merdeka.');
  };

  const handleAiPolishDescription = async () => {
    if (!activeStudent || !activeSubject) return;
    const g = activeStudent.grades[activeSubject.id];
    const masteredTexts = activeSubject.tps
      .filter((t) => g?.masteredTpIds.includes(t.id))
      .map((t) => t.description);
    const guidanceTexts = activeSubject.tps
      .filter((t) => g?.guidanceTpIds.includes(t.id))
      .map((t) => t.description);

    setAiDescLoading(true);
    try {
      const desc = await generateAiDescription({
        mode: 'subject',
        studentName: activeStudent.namaLengkap,
        subjectName: activeSubject.name,
        score: g?.score ?? null,
        masteredTps: masteredTexts,
        needsGuidanceTps: guidanceTexts,
      });
      if (desc) {
        updateManualDescription(activeStudent.id, activeSubject.id, desc, true);
        onNotify('success', 'Deskripsi capaian berhasil disempurnakan dengan AI.');
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menyempurnakan deskripsi dengan AI.'
      );
    } finally {
      setAiDescLoading(false);
    }
  };

  const handleAutoAssignAllTp = () => {
    onChange(
      students.map((student) => {
        const nextGrades = { ...student.grades };
        for (const subject of subjects) {
          const g = nextGrades[subject.id];
          if (!g || g.score === null || subject.tps.length === 0) continue;
          let masteredTpIds: string[] = [];
          let guidanceTpIds: string[] = [];
          if (g.score >= 88) {
            masteredTpIds = subject.tps.map((t) => t.id);
          } else if (g.score >= 78) {
            masteredTpIds = subject.tps
              .slice(0, Math.max(1, subject.tps.length - 1))
              .map((t) => t.id);
            if (subject.tps.length > 1) {
              guidanceTpIds = [subject.tps[subject.tps.length - 1].id];
            }
          } else {
            const split = Math.max(1, Math.floor(subject.tps.length / 2));
            masteredTpIds = subject.tps.slice(0, split).map((t) => t.id);
            guidanceTpIds = subject.tps.slice(split).map((t) => t.id);
          }

          nextGrades[subject.id] = {
            ...g,
            masteredTpIds,
            guidanceTpIds,
            description: g.isManualDescription
              ? g.description
              : buildCompetencyDescription({
                  studentName: student.namaLengkap,
                  score: g.score,
                  subject,
                  masteredTpIds,
                  guidanceTpIds,
                }),
          };
        }
        return { ...student, grades: nextGrades };
      })
    );
    onNotify('success', 'Checklist TP dan deskripsi capaian otomatis disinkronkan dengan seluruh nilai.');
  };

  const handlePhotoScanGrades = async (file: File) => {
    try {
      const result = await extractGradesFromPhoto(file, subjects, students);
      if (!result.records || result.records.length === 0) {
        onNotify('error', 'Tidak ada nilai siswa yang terbaca dari foto.');
        return;
      }

      const nextStudents = [...students];
      let updatedCells = 0;
      let addedStudents = 0;

      for (const rec of result.records) {
        let targetIdx = rec.matchedStudentId
          ? nextStudents.findIndex((s) => s.id === rec.matchedStudentId)
          : -1;

        if (targetIdx === -1 && rec.detectedName?.trim()) {
          const cleanLower = rec.detectedName.trim().toLowerCase();
          targetIdx = nextStudents.findIndex(
            (s) => s.namaLengkap.toLowerCase().trim() === cleanLower
          );
        }

        if (targetIdx === -1 && rec.detectedName?.trim() && nextStudents.length < MAX_STUDENTS) {
          const created = createEmptyStudent(
            `std-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            rec.detectedName.trim(),
            '',
            '',
            subjects
          );
          nextStudents.push(created);
          targetIdx = nextStudents.length - 1;
          addedStudents += 1;
        }

        if (targetIdx === -1) continue;

        const targetStudent = { ...nextStudents[targetIdx] };
        const nextGrades = { ...targetStudent.grades };

        for (const item of rec.scores ?? []) {
          const subj = subjects.find((s) => s.id === item.subjectId);
          if (!subj || typeof item.score !== 'number' || Number.isNaN(item.score)) continue;
          const clampedScore = Math.max(0, Math.min(100, Math.round(item.score)));
          const existingGrade = nextGrades[subj.id] ?? {
            score: null,
            masteredTpIds: [],
            guidanceTpIds: [],
            description: '',
            isManualDescription: false,
          };

          let masteredTpIds = existingGrade.masteredTpIds;
          let guidanceTpIds = existingGrade.guidanceTpIds;
          if (masteredTpIds.length === 0 && guidanceTpIds.length === 0 && subj.tps.length > 0) {
            if (clampedScore >= 88) {
              masteredTpIds = subj.tps.map((t) => t.id);
            } else if (clampedScore >= 78) {
              masteredTpIds = subj.tps.slice(0, Math.max(1, subj.tps.length - 1)).map((t) => t.id);
              if (subj.tps.length > 1) guidanceTpIds = [subj.tps[subj.tps.length - 1].id];
            } else {
              const split = Math.max(1, Math.floor(subj.tps.length / 2));
              masteredTpIds = subj.tps.slice(0, split).map((t) => t.id);
              guidanceTpIds = subj.tps.slice(split).map((t) => t.id);
            }
          }

          nextGrades[subj.id] = {
            ...existingGrade,
            score: clampedScore,
            masteredTpIds,
            guidanceTpIds,
            description: existingGrade.isManualDescription
              ? existingGrade.description
              : buildCompetencyDescription({
                  studentName: targetStudent.namaLengkap,
                  score: clampedScore,
                  subject: subj,
                  masteredTpIds,
                  guidanceTpIds,
                }),
          };
          updatedCells += 1;
        }

        const nextAttendance = { ...targetStudent.ketidakhadiran };
        if (typeof rec.sakit === 'number' && rec.sakit >= 0) nextAttendance.sakit = rec.sakit;
        if (typeof rec.izin === 'number' && rec.izin >= 0) nextAttendance.izin = rec.izin;
        if (typeof rec.alpha === 'number' && rec.alpha >= 0) nextAttendance.tanpaKeterangan = rec.alpha;

        nextStudents[targetIdx] = {
          ...targetStudent,
          grades: nextGrades,
          ketidakhadiran: nextAttendance,
        };
      }

      onChange(nextStudents);
      onNotify(
        'success',
        `AI menyalin ${updatedCells} nilai dari foto${addedStudents > 0 ? ` dan menambahkan ${addedStudents} siswa baru` : ''}.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memindai foto daftar nilai.'
      );
    }
  };

  if (students.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <Table2 className="w-10 h-10 text-slate-400 mx-auto" />
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-base font-semibold text-slate-900">
            Belum Ada Siswa untuk Dinilai
          </h3>
          <p className="text-sm text-slate-600">
            Tambahkan data siswa terlebih dahulu di menu Data Siswa, atau langsung unggah foto daftar nilai agar AI membuat daftar siswa dan mengisi nilainya otomatis.
          </p>
        </div>
        <div className="flex justify-center">
          <PhotoUploadButton
            label="Unggah Foto Daftar Nilai (AI)"
            variant="primary"
            onFileSelected={handlePhotoScanGrades}
          />
        </div>
      </div>
    );
  }

  const activeGrade =
    activeStudent && activeSubject
      ? activeStudent.grades[activeSubject.id] ?? {
          score: null,
          masteredTpIds: [],
          guidanceTpIds: [],
          description: '',
          isManualDescription: false,
        }
      : null;

  return (
    <div className="space-y-6">
      {/* Spreadsheet Toolbar & Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Table2 className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-semibold">
                Input Nilai Gaya Spreadsheet
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              Gunakan tombol Panah (← ↑ → ↓) atau Enter untuk berpindah sel seperti Excel. Klik sel untuk mencentang TP dan menyusun deskripsi rapor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PhotoUploadButton
              label="Salin Nilai dari Foto Leger (AI)"
              variant="primary"
              onFileSelected={handlePhotoScanGrades}
            />
            <button
              type="button"
              onClick={handleAutoAssignAllTp}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-4 h-4" />
              <span>Sinkronkan TP Otomatis</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-300 rounded-lg">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 text-xs font-semibold border-b border-slate-300">
                <th className="py-2.5 px-2.5 text-center border-r border-slate-300 w-10 sticky left-0 bg-slate-100 z-20">
                  No
                </th>
                <th className="py-2.5 px-3 text-left border-r border-slate-300 min-w-[200px] sticky left-10 bg-slate-100 z-20">
                  Nama Siswa
                </th>
                {subjects.map((subj, cIdx) => (
                  <th
                    key={subj.id}
                    title={subj.name}
                    className={`py-2.5 px-2 text-center border-r border-slate-300 min-w-[78px] cursor-pointer select-none ${
                      safeColIdx === cIdx ? 'bg-blue-50 text-blue-800' : ''
                    }`}
                    onClick={() => focusCell(safeRowIdx, cIdx)}
                  >
                    <div className="truncate max-w-[82px] mx-auto">
                      {subj.code}
                    </div>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right min-w-[76px] bg-slate-100">
                  Rata²
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {students.map((student, rIdx) => {
                const avg = computeStudentAverage(student, subjects);
                const isActiveRow = safeRowIdx === rIdx;
                return (
                  <tr
                    key={student.id}
                    className={isActiveRow ? 'bg-blue-50/40' : 'hover:bg-slate-50'}
                  >
                    <td className="py-1.5 px-2 text-center font-mono tabular-nums text-xs text-slate-500 border-r border-slate-200 sticky left-0 bg-white z-10">
                      {rIdx + 1}
                    </td>
                    <td
                      className={`py-1.5 px-3 text-sm font-medium border-r border-slate-200 sticky left-10 z-10 truncate max-w-[220px] ${
                        isActiveRow
                          ? 'bg-blue-50 text-blue-900'
                          : 'bg-white text-slate-900'
                      }`}
                      title={student.namaLengkap}
                    >
                      {student.namaLengkap}
                    </td>
                    {subjects.map((subj, cIdx) => {
                      const val = student.grades[subj.id]?.score;
                      const isActiveCell =
                        safeRowIdx === rIdx && safeColIdx === cIdx;
                      const hasTp =
                        (student.grades[subj.id]?.masteredTpIds.length ?? 0) > 0 ||
                        (student.grades[subj.id]?.guidanceTpIds.length ?? 0) > 0;

                      return (
                        <td
                          key={subj.id}
                          className={`p-0 border-r border-slate-200 relative ${
                            isActiveCell
                              ? 'ring-2 ring-inset ring-blue-600 bg-blue-50/70'
                              : ''
                          }`}
                        >
                          <input
                            ref={(el) => {
                              cellRefs.current[`${rIdx}-${cIdx}`] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            value={val === null || val === undefined ? '' : String(val)}
                            onFocus={() =>
                              setActiveCell({ rowIdx: rIdx, colIdx: cIdx })
                            }
                            onChange={(e) =>
                              handleScoreChange(student.id, subj, e.target.value)
                            }
                            onKeyDown={(e) => handleCellKeyDown(e, rIdx, cIdx)}
                            placeholder="-"
                            aria-label={`Nilai ${subj.name} untuk ${student.namaLengkap}`}
                            className={`w-full h-9 px-2 text-right font-mono tabular-nums text-sm bg-transparent focus:outline-none ${
                              val !== null && val !== undefined && val < 75
                                ? 'text-amber-700 font-semibold'
                                : 'text-slate-900'
                            }`}
                          />
                          {hasTp && (
                            <span
                              title="TP sudah dicentang"
                              className="absolute left-1 top-1 w-1.5 h-1.5 rounded-full bg-blue-600 pointer-events-none"
                            />
                          )}
                        </td>
                      );
                    })}
                    <td className="py-1.5 px-3 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50/60">
                      {avg > 0 ? avg.toFixed(1) : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-300 font-semibold text-xs text-slate-700">
                <td className="py-2 px-2 border-r border-slate-300 sticky left-0 bg-slate-50 z-10" />
                <td className="py-2 px-3 border-r border-slate-300 sticky left-10 bg-slate-50 z-10">
                  Rata-rata Kelas
                </td>
                {subjects.map((subj) => (
                  <td
                    key={subj.id}
                    className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-300"
                  >
                    {classAverages[subj.id] > 0
                      ? classAverages[subj.id].toFixed(1)
                      : '-'}
                  </td>
                ))}
                <td className="py-2 px-3 text-right font-mono tabular-nums">
                  {(() => {
                    const vals = Object.values(classAverages).filter((v) => v > 0);
                    if (vals.length === 0) return '-';
                    const avgAll = vals.reduce((a, b) => a + b, 0) / vals.length;
                    return avgAll.toFixed(1);
                  })()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Active Cell TP Checklist & Competency Description Inspector */}
      {activeStudent && activeSubject && activeGrade && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-blue-700">
                Sel Aktif: Baris {safeRowIdx + 1} · {activeSubject.name}
              </p>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {activeStudent.namaLengkap} — Nilai Akhir:{' '}
                <span className="font-mono tabular-nums">
                  {activeGrade.score ?? 'Belum diisi'}
                </span>
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetAutoDescription}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Format Otomatis</span>
              </button>
              <button
                type="button"
                onClick={handleAiPolishDescription}
                disabled={aiDescLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {aiDescLoading ? 'Menyusun...' : 'Sempurnakan Kalimat (AI)'}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">
                  Checklist Tujuan Pembelajaran ({activeSubject.shortName})
                </h4>
                <span className="text-xs text-slate-500">
                  Centang salah satu status per TP
                </span>
              </div>

              {activeSubject.tps.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  Belum ada TP untuk mata pelajaran ini. Tambahkan melalui menu Bank TP.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-200">
                  {activeSubject.tps.map((tp) => {
                    const isMastered = activeGrade.masteredTpIds.includes(tp.id);
                    const isGuidance = activeGrade.guidanceTpIds.includes(tp.id);
                    return (
                      <div
                        key={tp.id}
                        className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="text-sm text-slate-800 leading-snug">
                          <span className="font-mono text-xs font-semibold text-slate-500 mr-2">
                            {tp.code}
                          </span>
                          <span>{tp.description}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              toggleTpStatus(
                                activeStudent.id,
                                activeSubject,
                                tp.id,
                                'mastered'
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                              isMastered
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {isMastered ? (
                              <CheckSquare className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span>Dikuasai</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              toggleTpStatus(
                                activeStudent.id,
                                activeSubject,
                                tp.id,
                                'guidance'
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                              isGuidance
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {isGuidance ? (
                              <CheckSquare className="w-3.5 h-3.5 text-amber-700" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span>Perlu Bimbingan</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">
                  Deskripsi Capaian Kompetensi
                </h4>
                <span className="text-xs text-slate-500">
                  {activeGrade.isManualDescription
                    ? 'Mode Edit Manual'
                    : 'Otomatis dari Checklist TP'}
                </span>
              </div>
              <textarea
                rows={7}
                value={activeGrade.description}
                onChange={(e) =>
                  updateManualDescription(
                    activeStudent.id,
                    activeSubject.id,
                    e.target.value,
                    true
                  )
                }
                placeholder='Otomatis terisi: "Ananda [Nama] menunjukkan penguasaan yang baik dalam ... Perlu bimbingan dan peningkatan dalam ..."'
                className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-xs text-slate-500">
                Anda dapat mengedit kalimat secara langsung. Tekan &ldquo;Format Otomatis&rdquo; jika ingin menyusun ulang sesuai centangan TP.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
