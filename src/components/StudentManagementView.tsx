import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarCheck2,
  Check,
  Edit3,
  FileSpreadsheet,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Student, Subject } from '../types/erapor';
import { createEmptyStudent, MAX_STUDENTS } from '../data/defaults';
import { extractStudentsFromPhoto } from '../utils/aiClient';
import { computeStudentAverage } from '../utils/description';
import { PhotoUploadButton } from './PhotoUploadButton';
import { StudentAbsensiTab } from './StudentAbsensiTab';
import { StudentEkskulTab } from './StudentEkskulTab';

interface StudentManagementViewProps {
  students: Student[];
  subjects: Subject[];
  onChange: (students: Student[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

type StudentSubTab = 'daftar' | 'ekskul' | 'absensi';

export const StudentManagementView: React.FC<StudentManagementViewProps> = ({
  students,
  subjects,
  onChange,
  onNotify,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<StudentSubTab>('daftar');
  const [focusedStudentId, setFocusedStudentId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formNisn, setFormNisn] = useState('');
  const [formNis, setFormNis] = useState('');

  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');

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

  const ekskulFilledCount = useMemo(
    () => students.filter((s) => s.ekstrakurikuler.length > 0).length,
    [students]
  );

  const absensiIssueCount = useMemo(
    () =>
      students.filter(
        (s) =>
          (s.ketidakhadiran?.sakit ?? 0) +
            (s.ketidakhadiran?.izin ?? 0) +
            (s.ketidakhadiran?.tanpaKeterangan ?? 0) >
          0
      ).length,
    [students]
  );

  const resetForm = () => {
    setEditingId(null);
    setFormName('');
    setFormNisn('');
    setFormNis('');
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const nama = formName.trim();
    if (!nama) {
      onNotify('error', 'Nama lengkap siswa wajib diisi.');
      return;
    }

    if (editingId) {
      const updated = students.map((s) =>
        s.id === editingId
          ? {
              ...s,
              namaLengkap: nama,
              nisn: formNisn.trim(),
              nis: formNis.trim(),
            }
          : s
      );
      onChange(updated);
      resetForm();
      onNotify('success', `Data siswa "${nama}" diperbarui.`);
      return;
    }

    if (students.length >= MAX_STUDENTS) {
      onNotify(
        'error',
        `Maksimal ${MAX_STUDENTS} siswa per kelas telah tercapai.`
      );
      return;
    }

    const newStudent = createEmptyStudent(
      `std-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nama,
      formNisn.trim(),
      formNis.trim(),
      subjects
    );
    onChange([...students, newStudent]);
    resetForm();
    onNotify('success', `Siswa "${nama}" ditambahkan ke kelas.`);
  };

  const handleStartEdit = (student: Student) => {
    setEditingId(student.id);
    setFormName(student.namaLengkap);
    setFormNisn(student.nisn);
    setFormNis(student.nis);
  };

  const handleDeleteStudent = (student: Student) => {
    const updated = students.filter((s) => s.id !== student.id);
    onChange(updated);
    if (editingId === student.id) resetForm();
    if (focusedStudentId === student.id) setFocusedStudentId(null);
    onNotify('success', `Siswa "${student.namaLengkap}" dihapus.`);
  };

  const handleBulkPasteSubmit = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      onNotify('error', 'Tempel minimal 1 baris data siswa.');
      return;
    }

    const availableSlots = MAX_STUDENTS - students.length;
    if (availableSlots <= 0) {
      onNotify('error', `Kapasitas kelas penuh (${MAX_STUDENTS} siswa).`);
      return;
    }

    const added: Student[] = [];
    for (const line of lines.slice(0, availableSlots)) {
      const parts = line.split(/[,\t;]+/).map((p) => p.trim());
      const nama = parts[0];
      if (!nama) continue;
      const nisn = parts[1] ?? '';
      const nis = parts[2] ?? '';
      added.push(
        createEmptyStudent(
          `std-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          nama,
          nisn,
          nis,
          subjects
        )
      );
    }

    onChange([...students, ...added]);
    setBulkText('');
    setShowBulkPaste(false);
    onNotify('success', `${added.length} siswa berhasil diimpor.`);
  };

  const handlePhotoScanStudents = async (file: File) => {
    try {
      const extracted = await extractStudentsFromPhoto(file);
      if (!extracted || extracted.length === 0) {
        onNotify(
          'error',
          'Tidak ada daftar nama siswa yang terbaca dari foto.'
        );
        return;
      }

      const existingMap = new Map(
        students.map((s) => [s.namaLengkap.toLowerCase().trim(), s])
      );
      const nextList = [...students];
      let addedCount = 0;
      let updatedCount = 0;

      for (const row of extracted) {
        const cleanName = (row.namaLengkap || '').trim();
        if (!cleanName) continue;
        const key = cleanName.toLowerCase();
        const existing = existingMap.get(key);

        if (existing) {
          const idx = nextList.findIndex((s) => s.id === existing.id);
          if (idx >= 0) {
            nextList[idx] = {
              ...nextList[idx],
              nisn: row.nisn?.trim() || nextList[idx].nisn,
              nis: row.nis?.trim() || nextList[idx].nis,
            };
            updatedCount += 1;
          }
        } else if (nextList.length < MAX_STUDENTS) {
          const created = createEmptyStudent(
            `std-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            cleanName,
            (row.nisn || '').trim(),
            (row.nis || '').trim(),
            subjects
          );
          nextList.push(created);
          existingMap.set(key, created);
          addedCount += 1;
        }
      }

      onChange(nextList);
      onNotify(
        'success',
        `AI menyalin dari foto: ${addedCount} siswa baru ditambahkan${updatedCount > 0 ? `, ${updatedCount} siswa diperbarui` : ''}.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Gagal mengekstrak siswa dari foto.'
      );
    }
  };

  const openStudentSubTab = (tab: StudentSubTab, studentId?: string) => {
    setFocusedStudentId(studentId ?? null);
    setActiveSubTab(tab);
  };

  return (
    <div className="space-y-5">
      {/* Sub-Menu Data Siswa */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => openStudentSubTab('daftar')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'daftar'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Daftar Siswa</span>
            <span
              className={`text-xs font-mono tabular-nums ${
                activeSubTab === 'daftar' ? 'text-blue-100' : 'text-slate-400'
              }`}
            >
              {students.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openStudentSubTab('ekskul')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'ekskul'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Ekstrakurikuler</span>
            <span
              className={`text-xs font-mono tabular-nums ${
                activeSubTab === 'ekskul' ? 'text-blue-100' : 'text-slate-400'
              }`}
            >
              {ekskulFilledCount}/{students.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openStudentSubTab('absensi')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'absensi'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>Absensi Siswa</span>
            {absensiIssueCount > 0 && (
              <span
                className={`text-xs font-mono tabular-nums ${
                  activeSubTab === 'absensi'
                    ? 'text-blue-100'
                    : 'text-slate-400'
                }`}
              >
                {absensiIssueCount} tercatat
              </span>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-500 px-2 hidden md:block">
          Kelola identitas siswa, kegiatan ekstrakurikuler, dan absensi ketidakhadiran per siswa.
        </p>
      </div>

      {activeSubTab === 'ekskul' ? (
        <StudentEkskulTab
          students={students}
          onChange={onChange}
          onNotify={onNotify}
          focusedStudentId={focusedStudentId}
          onClearFocus={() => setFocusedStudentId(null)}
        />
      ) : activeSubTab === 'absensi' ? (
        <StudentAbsensiTab
          students={students}
          subjects={subjects}
          onChange={onChange}
          onNotify={onNotify}
          focusedStudentId={focusedStudentId}
          onClearFocus={() => setFocusedStudentId(null)}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-slate-900">
                <Users className="w-5 h-5 text-blue-700" />
                <h2 className="text-lg font-semibold">Manajemen Data Siswa</h2>
                <span className="text-sm text-slate-500 font-mono tabular-nums">
                  ({students.length}/{MAX_STUDENTS} siswa)
                </span>
              </div>
              <p className="text-sm text-slate-600">
                Tambah manual, tempel dari Excel, atau unggah foto absensi / buku induk agar AI menyalin daftar siswa otomatis.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <PhotoUploadButton
                label="Salin dari Foto Daftar Siswa (AI)"
                variant="primary"
                onFileSelected={handlePhotoScanStudents}
              />
              <button
                type="button"
                onClick={() => setShowBulkPaste((v) => !v)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Impor Teks / Excel</span>
              </button>
            </div>
          </div>

          {showBulkPaste && (
            <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-800">
                  Tempel Daftar Siswa (1 baris per siswa: Nama Lengkap, NISN, NIS)
                </p>
                <button
                  type="button"
                  onClick={() => setShowBulkPaste(false)}
                  className="text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={
                  'Budi Santoso, 0145829199, 212201020\nSiti Rahma, 0145829200, 212201021'
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleBulkPasteSubmit}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Impor Sekarang
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSaveStudent}
            className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Contoh: Raka Pratama Putra"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                NISN
              </label>
              <input
                type="text"
                value={formNisn}
                onChange={(e) => setFormNisn(e.target.value)}
                placeholder="10 digit NISN"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                NIS
              </label>
              <input
                type="text"
                value={formNis}
                onChange={(e) => setFormNis(e.target.value)}
                placeholder="Nomor Induk"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {editingId ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{editingId ? 'Simpan' : 'Tambah'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-2.5 py-2 text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  title="Batal edit"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            <p className="text-xs text-slate-500">
              Klik tombol Ekskul atau Absensi pada baris siswa untuk langsung mengisi data halaman 2 rapor.
            </p>
          </div>

          <div className="mt-4 overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3 w-12 text-center font-semibold">
                    No
                  </th>
                  <th className="py-2.5 px-3 font-semibold">Nama Lengkap</th>
                  <th className="py-2.5 px-3 font-semibold w-32">NISN</th>
                  <th className="py-2.5 px-3 font-semibold w-24">NIS</th>
                  <th className="py-2.5 px-3 font-semibold text-right w-24">
                    Rata-rata
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right w-64">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-slate-500"
                    >
                      {students.length === 0
                        ? 'Belum ada data siswa. Tambahkan siswa di atas, pindai foto daftar siswa, atau gunakan tombol "Isi Data Contoh".'
                        : 'Tidak ada siswa yang sesuai dengan kata kunci pencarian.'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, index) => {
                    const avg = computeStudentAverage(student, subjects);
                    const totalAbsent =
                      (student.ketidakhadiran?.sakit ?? 0) +
                      (student.ketidakhadiran?.izin ?? 0) +
                      (student.ketidakhadiran?.tanpaKeterangan ?? 0);

                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-500">
                          {index + 1}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">
                          {student.namaLengkap}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                          {student.nisn || '-'}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                          {student.nis || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                          {avg > 0 ? avg.toFixed(1) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openStudentSubTab('ekskul', student.id)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-colors cursor-pointer whitespace-nowrap"
                              title="Kelola ekstrakurikuler siswa ini"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>
                                Ekskul
                                {student.ekstrakurikuler.length > 0
                                  ? ` (${student.ekstrakurikuler.length})`
                                  : ''}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openStudentSubTab('absensi', student.id)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-colors cursor-pointer whitespace-nowrap"
                              title={`Sakit: ${student.ketidakhadiran?.sakit ?? 0}, Izin: ${student.ketidakhadiran?.izin ?? 0}, Alpha: ${student.ketidakhadiran?.tanpaKeterangan ?? 0}`}
                            >
                              <CalendarCheck2 className="w-3.5 h-3.5" />
                              <span>
                                Absensi
                                {totalAbsent > 0 ? ` (${totalAbsent})` : ''}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(student)}
                              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer"
                              title="Edit identitas siswa"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(student)}
                              className="p-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                              title="Hapus siswa"
                            >
                              <Trash2 className="w-4 h-4" />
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
      )}
    </div>
  );
};
