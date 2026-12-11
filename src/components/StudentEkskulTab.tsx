import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Plus, Search, Trash2, Users, X } from 'lucide-react';
import type { EkstrakurikulerItem, Student } from '../types/erapor';
import { extractEkskulFromPhoto } from '../utils/aiClient';
import { PhotoUploadButton } from './PhotoUploadButton';

interface StudentEkskulTabProps {
  students: Student[];
  onChange: (students: Student[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  focusedStudentId?: string | null;
  onClearFocus?: () => void;
}

const EKSKUL_PRESETS = [
  'Pramuka',
  'Drumband',
  'Seni Tari',
  'Pencak Silat',
  'Futsal',
  'Bola Voli',
  'PMR / UKS',
  "Tahfidz Al-Qur'an",
  'Komputer & Coding',
  'Seni Lukis & Kaligrafi',
] as const;

const PREDIKAT_OPTIONS = ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'] as const;

export function buildDefaultEkskulDescription(
  kegiatan: string,
  predikat: string
): string {
  const nama = kegiatan.trim() || 'ekstrakurikuler';
  switch (predikat) {
    case 'Sangat Baik':
      return `Sangat aktif, disiplin, dan berprestasi dalam mengikuti kegiatan ${nama}.`;
    case 'Cukup':
      return `Cukup aktif mengikuti kegiatan ${nama}, perlu meningkatkan kedisiplinan latihan.`;
    case 'Kurang':
      return `Perlu bimbingan dan motivasi lebih lanjut agar lebih aktif mengikuti kegiatan ${nama}.`;
    case 'Baik':
    default:
      return `Aktif dan tertib mengikuti kegiatan ${nama} dengan sikap kerja sama yang baik.`;
  }
}

export const StudentEkskulTab: React.FC<StudentEkskulTabProps> = ({
  students,
  onChange,
  onNotify,
  focusedStudentId,
  onClearFocus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'empty' | 'filled'>('all');

  const [bulkKegiatan, setBulkKegiatan] = useState<string>('Pramuka');
  const [bulkPredikat, setBulkPredikat] = useState<string>('Baik');
  const [bulkKeterangan, setBulkKeterangan] = useState<string>(
    buildDefaultEkskulDescription('Pramuka', 'Baik')
  );
  const [bulkKeteranganEdited, setBulkKeteranganEdited] = useState(false);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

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
    return students.filter((s) => {
      if (filterMode === 'empty' && s.ekstrakurikuler.length > 0) return false;
      if (filterMode === 'filled' && s.ekstrakurikuler.length === 0) return false;
      if (!q) return true;
      return (
        s.namaLengkap.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, filterMode]);

  const stats = useMemo(() => {
    let studentsWithEkskul = 0;
    let totalEntries = 0;
    students.forEach((s) => {
      if (s.ekstrakurikuler.length > 0) studentsWithEkskul += 1;
      totalEntries += s.ekstrakurikuler.length;
    });
    return { studentsWithEkskul, totalEntries };
  }, [students]);

  const updateStudentEkskul = (
    studentId: string,
    updater: (items: EkstrakurikulerItem[]) => EkstrakurikulerItem[]
  ) => {
    onChange(
      students.map((s) =>
        s.id === studentId
          ? { ...s, ekstrakurikuler: updater(s.ekstrakurikuler) }
          : s
      )
    );
  };

  const handleAddItemForStudent = (
    studentId: string,
    presetKegiatan = 'Pramuka'
  ) => {
    const predikat = 'Baik';
    const newItem: EkstrakurikulerItem = {
      id: `eks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kegiatan: presetKegiatan,
      predikat,
      keterangan: buildDefaultEkskulDescription(presetKegiatan, predikat),
    };
    updateStudentEkskul(studentId, (items) => [...items, newItem]);
  };

  const handleUpdateItemForStudent = (
    studentId: string,
    itemIndex: number,
    patch: Partial<EkstrakurikulerItem>
  ) => {
    updateStudentEkskul(studentId, (items) =>
      items.map((item, idx) => {
        if (idx !== itemIndex) return item;
        const nextKegiatan = patch.kegiatan ?? item.kegiatan;
        const nextPredikat = patch.predikat ?? item.predikat;
        let nextKeterangan = patch.keterangan ?? item.keterangan;

        if (
          patch.predikat !== undefined &&
          patch.keterangan === undefined &&
          PREDIKAT_OPTIONS.some(
            (p) => buildDefaultEkskulDescription(item.kegiatan, p) === item.keterangan
          )
        ) {
          nextKeterangan = buildDefaultEkskulDescription(nextKegiatan, nextPredikat);
        } else if (
          patch.kegiatan !== undefined &&
          patch.keterangan === undefined &&
          PREDIKAT_OPTIONS.some(
            (p) => buildDefaultEkskulDescription(item.kegiatan, p) === item.keterangan
          )
        ) {
          nextKeterangan = buildDefaultEkskulDescription(nextKegiatan, nextPredikat);
        }

        return {
          ...item,
          kegiatan: nextKegiatan,
          predikat: nextPredikat,
          keterangan: nextKeterangan,
        };
      })
    );
  };

  const handleApplyBulkToAll = () => {
    const kegiatan = bulkKegiatan.trim();
    if (!kegiatan) {
      onNotify('error', 'Nama kegiatan ekstrakurikuler wajib diisi.');
      return;
    }
    if (students.length === 0) {
      onNotify('error', 'Belum ada data siswa di kelas ini.');
      return;
    }

    const keterangan =
      bulkKeterangan.trim() ||
      buildDefaultEkskulDescription(kegiatan, bulkPredikat);

    let addedCount = 0;
    const nextStudents = students.map((student) => {
      const alreadyHas = student.ekstrakurikuler.some(
        (item) => item.kegiatan.trim().toLowerCase() === kegiatan.toLowerCase()
      );
      if (alreadyHas) return student;
      addedCount += 1;
      return {
        ...student,
        ekstrakurikuler: [
          ...student.ekstrakurikuler,
          {
            id: `eks-${student.id}-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 5)}`,
            kegiatan,
            predikat: bulkPredikat,
            keterangan,
          },
        ],
      };
    });

    onChange(nextStudents);
    if (addedCount > 0) {
      onNotify(
        'success',
        `Ekstrakurikuler "${kegiatan}" ditambahkan ke ${addedCount} siswa.`
      );
    } else {
      onNotify(
        'success',
        `Seluruh siswa sudah memiliki kegiatan "${kegiatan}".`
      );
    }
  };

  const handlePhotoScanEkskul = async (file: File) => {
    if (students.length === 0) {
      onNotify('error', 'Tambahkan data siswa terlebih dahulu.');
      return;
    }
    try {
      const records = await extractEkskulFromPhoto(file, students);
      if (!records || records.length === 0) {
        onNotify('error', 'Tidak ada data ekstrakurikuler yang terbaca dari foto.');
        return;
      }

      const byId = new Map(students.map((s) => [s.id, s]));
      const byName = new Map(
        students.map((s) => [s.namaLengkap.toLowerCase().trim(), s])
      );

      let updatedStudents = 0;
      const patchMap = new Map<string, EkstrakurikulerItem[]>();

      for (const rec of records) {
        const target =
          (rec.matchedStudentId && byId.get(rec.matchedStudentId)) ||
          byName.get((rec.detectedName || '').toLowerCase().trim());
        if (!target || !Array.isArray(rec.activities) || rec.activities.length === 0) {
          continue;
        }
        const cleaned: EkstrakurikulerItem[] = rec.activities
          .filter((a) => (a.kegiatan || '').trim() !== '')
          .map((a, idx) => {
            const kegiatan = a.kegiatan.trim();
            const predikat = PREDIKAT_OPTIONS.includes(
              a.predikat as (typeof PREDIKAT_OPTIONS)[number]
            )
              ? a.predikat
              : 'Baik';
            return {
              id: `eks-ai-${target.id}-${Date.now()}-${idx}`,
              kegiatan,
              predikat,
              keterangan:
                (a.keterangan || '').trim() ||
                buildDefaultEkskulDescription(kegiatan, predikat),
            };
          });
        if (cleaned.length > 0) {
          patchMap.set(target.id, cleaned);
          updatedStudents += 1;
        }
      }

      if (updatedStudents === 0) {
        onNotify(
          'error',
          'Foto terbaca, namun nama siswa tidak cocok dengan daftar siswa kelas ini.'
        );
        return;
      }

      onChange(
        students.map((s) => {
          const items = patchMap.get(s.id);
          return items ? { ...s, ekstrakurikuler: items } : s;
        })
      );
      onNotify(
        'success',
        `AI menyalin data ekstrakurikuler untuk ${updatedStudents} siswa.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Gagal memindai foto ekstrakurikuler.'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Award className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-semibold">
                Ekstrakurikuler per Siswa
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                ({stats.studentsWithEkskul}/{students.length} siswa terisi ·{' '}
                {stats.totalEntries} kegiatan)
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Pilih atau tambahkan kegiatan ekstrakurikuler, predikat, dan keterangan untuk masing-masing siswa. Data otomatis tercetak pada bagian C. Ekstrakurikuler di rapor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PhotoUploadButton
              label="Salin Ekskul dari Foto (AI)"
              variant="primary"
              onFileSelected={handlePhotoScanEkskul}
            />
          </div>
        </div>

        {/* Terapkan Massal */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Tambah Ekstrakurikuler Massal (Opsional)
              </h3>
              <p className="text-xs text-slate-600">
                Gunakan ini jika sebagian besar atau seluruh siswa mengikuti kegiatan yang sama (misalnya Pramuka). Anda tetap bisa mengubah atau menghapus per siswa di bawah.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Pramuka', 'Drumband', 'Seni Tari', 'Pencak Silat'].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setBulkKegiatan(preset);
                      if (!bulkKeteranganEdited) {
                        setBulkKeterangan(
                          buildDefaultEkskulDescription(preset, bulkPredikat)
                        );
                      }
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      bulkKegiatan === preset
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Kegiatan Ekskul
              </label>
              <input
                type="text"
                value={bulkKegiatan}
                onChange={(e) => {
                  const val = e.target.value;
                  setBulkKegiatan(val);
                  if (!bulkKeteranganEdited) {
                    setBulkKeterangan(
                      buildDefaultEkskulDescription(val, bulkPredikat)
                    );
                  }
                }}
                placeholder="Contoh: Pramuka"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Predikat Awal
              </label>
              <select
                value={bulkPredikat}
                onChange={(e) => {
                  const nextPred = e.target.value;
                  setBulkPredikat(nextPred);
                  if (!bulkKeteranganEdited) {
                    setBulkKeterangan(
                      buildDefaultEkskulDescription(bulkKegiatan, nextPred)
                    );
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PREDIKAT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Keterangan Bawaan
              </label>
              <input
                type="text"
                value={bulkKeterangan}
                onChange={(e) => {
                  setBulkKeterangan(e.target.value);
                  setBulkKeteranganEdited(true);
                }}
                placeholder="Keterangan capaian ekstrakurikuler"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleApplyBulkToAll}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>Ke Semua Siswa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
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

          <div className="flex items-center gap-2">
            {focusedStudentId && onClearFocus && (
              <button
                type="button"
                onClick={onClearFocus}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Hapus Sorotan</span>
              </button>
            )}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                  filterMode === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('empty')}
                className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                  filterMode === 'empty'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Belum Ada ({students.length - stats.studentsWithEkskul})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('filled')}
                className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                  filterMode === 'filled'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Terisi ({stats.studentsWithEkskul})
              </button>
            </div>
          </div>
        </div>

        {/* Daftar per Siswa */}
        {students.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
            Belum ada siswa di kelas ini. Tambahkan siswa terlebih dahulu pada sub-menu Daftar Siswa.
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
            Tidak ada siswa yang sesuai dengan filter atau pencarian.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredStudents.map((student) => {
              const globalIndex = students.findIndex((s) => s.id === student.id);
              const isFocused = focusedStudentId === student.id;
              return (
                <div
                  key={student.id}
                  ref={(el) => {
                    rowRefs.current[student.id] = el;
                  }}
                  className={`border rounded-xl p-4 transition-colors ${
                    isFocused
                      ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-200'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-md bg-slate-100 text-slate-700 font-mono tabular-nums text-xs font-semibold flex items-center justify-center shrink-0">
                        {globalIndex + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {student.namaLengkap}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          NISN: {student.nisn || '-'} · NIS: {student.nis || '-'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        aria-label={`Tambah cepat ekskul untuk ${student.namaLengkap}`}
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAddItemForStudent(student.id, e.target.value);
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        <option value="">+ Pilih Preset Ekskul...</option>
                        {EKSKUL_PRESETS.map((preset) => (
                          <option key={preset} value={preset}>
                            {preset}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleAddItemForStudent(student.id, '')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Manual</span>
                      </button>
                    </div>
                  </div>

                  {student.ekstrakurikuler.length === 0 ? (
                    <p className="pt-3 text-xs text-slate-500">
                      Belum ada kegiatan ekstrakurikuler. Pilih dari preset di kanan atau klik &ldquo;Tambah Manual&rdquo;.
                    </p>
                  ) : (
                    <div className="pt-3 space-y-2">
                      {student.ekstrakurikuler.map((eks, idx) => (
                        <div
                          key={eks.id}
                          className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                        >
                          <div className="md:col-span-3">
                            <input
                              type="text"
                              value={eks.kegiatan}
                              onChange={(e) =>
                                handleUpdateItemForStudent(student.id, idx, {
                                  kegiatan: e.target.value,
                                })
                              }
                              placeholder="Nama kegiatan ekskul"
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <select
                              value={eks.predikat}
                              onChange={(e) =>
                                handleUpdateItemForStudent(student.id, idx, {
                                  predikat: e.target.value,
                                })
                              }
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                            >
                              {PREDIKAT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="md:col-span-6">
                            <input
                              type="text"
                              value={eks.keterangan}
                              onChange={(e) =>
                                handleUpdateItemForStudent(student.id, idx, {
                                  keterangan: e.target.value,
                                })
                              }
                              placeholder="Keterangan capaian ekstrakurikuler"
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                          </div>
                          <div className="md:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                updateStudentEkskul(student.id, (items) =>
                                  items.filter((_, i) => i !== idx)
                                )
                              }
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                              title="Hapus kegiatan ini"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
