import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  Printer,
  Sparkles,
  Square,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  KokurikulerItem,
  KokurikulerTemplate,
  Student,
} from '../types/erapor';
import {
  extractKokurikulerFromPhoto,
  generateAiDescription,
} from '../utils/aiClient';
import { PhotoUploadButton } from './PhotoUploadButton';

interface KokurikulerInputViewProps {
  students: Student[];
  templates: KokurikulerTemplate[];
  onStudentsChange: (students: Student[]) => void;
  onTemplatesChange: (templates: KokurikulerTemplate[]) => void;
  onGoToReport: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

function personalizeDescription(templateText: string, fullName: string): string {
  const firstName = fullName.trim().split(/\s+/)[0] || 'Siswa';
  return templateText.replace(/\{nama\}/gi, firstName);
}

function matchesTemplate(
  item: KokurikulerItem,
  tpl: KokurikulerTemplate
): boolean {
  if (item.templateId && item.templateId === tpl.id) return true;
  return (
    item.tema.trim().toLowerCase() === tpl.tema.trim().toLowerCase() &&
    item.judulProjek.trim().toLowerCase() ===
      tpl.namaKegiatan.trim().toLowerCase()
  );
}

export const KokurikulerInputView: React.FC<KokurikulerInputViewProps> = ({
  students,
  templates,
  onStudentsChange,
  onTemplatesChange,
  onGoToReport,
  onNotify,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id ?? ''
  );
  const [newTema, setNewTema] = useState('');
  const [newKegiatan, setNewKegiatan] = useState('');
  const [newDeskripsi, setNewDeskripsi] = useState('');
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const selectedIndex = useMemo(() => {
    const idx = students.findIndex((s) => s.id === selectedStudentId);
    return idx >= 0 ? idx : 0;
  }, [students, selectedStudentId]);

  const currentStudent = students[selectedIndex] ?? null;

  const updateCurrentStudentKokurikuler = (
    updater: (items: KokurikulerItem[]) => KokurikulerItem[]
  ) => {
    if (!currentStudent) return;
    onStudentsChange(
      students.map((s) =>
        s.id === currentStudent.id
          ? { ...s, kokurikuler: updater(s.kokurikuler) }
          : s
      )
    );
  };

  const handleToggleTemplateForStudent = (tpl: KokurikulerTemplate) => {
    if (!currentStudent) return;
    const isChosen = currentStudent.kokurikuler.some((item) =>
      matchesTemplate(item, tpl)
    );

    if (isChosen) {
      updateCurrentStudentKokurikuler((items) =>
        items.filter((item) => !matchesTemplate(item, tpl))
      );
    } else {
      const nextItem: KokurikulerItem = {
        id: `kok-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        templateId: tpl.id,
        tema: tpl.tema,
        judulProjek: tpl.namaKegiatan,
        dimensi: '',
        deskripsi: personalizeDescription(
          tpl.deskripsiTemplate,
          currentStudent.namaLengkap
        ),
      };
      updateCurrentStudentKokurikuler((items) => [...items, nextItem]);
    }
  };

  const handleApplyCurrentToAllStudents = () => {
    if (!currentStudent) return;
    const sourceItems = currentStudent.kokurikuler;
    const sourceFirstName =
      currentStudent.namaLengkap.trim().split(/\s+/)[0] || '';

    onStudentsChange(
      students.map((student) => {
        if (student.id === currentStudent.id) return student;
        const targetFirstName =
          student.namaLengkap.trim().split(/\s+/)[0] || 'Siswa';

        const cloned: KokurikulerItem[] = sourceItems.map((item, idx) => {
          const matchedTpl = templates.find((t) => matchesTemplate(item, t));
          let desc = item.deskripsi;
          if (matchedTpl && matchedTpl.deskripsiTemplate.includes('{nama}')) {
            desc = personalizeDescription(
              matchedTpl.deskripsiTemplate,
              student.namaLengkap
            );
          } else if (sourceFirstName && desc.includes(sourceFirstName)) {
            desc = desc.split(sourceFirstName).join(targetFirstName);
          }
          return {
            ...item,
            id: `kok-${student.id}-${Date.now()}-${idx}`,
            deskripsi: desc,
          };
        });

        return {
          ...student,
          kokurikuler: cloned,
        };
      })
    );
    onNotify(
      'success',
      `Susunan kokurikuler (${sourceItems.length} kegiatan) diterapkan ke seluruh ${students.length} siswa.`
    );
  };

  const handleAddTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const tema = newTema.trim();
    const namaKegiatan = newKegiatan.trim();
    if (!tema || !namaKegiatan) {
      onNotify('error', 'Tema dan nama kegiatan kokurikuler wajib diisi.');
      return;
    }

    const deskripsiTemplate =
      newDeskripsi.trim() ||
      `Ananda {nama} menunjukkan partisipasi aktif dalam kegiatan ${namaKegiatan} dan mampu bekerja sama dengan baik.`;

    const created: KokurikulerTemplate = {
      id: `kok-tpl-${Date.now()}`,
      tema,
      namaKegiatan,
      deskripsiTemplate,
    };

    onTemplatesChange([...templates, created]);
    setNewTema('');
    setNewKegiatan('');
    setNewDeskripsi('');
    onNotify('success', `Pilihan kokurikuler "${namaKegiatan}" ditambahkan.`);
  };

  const handleDeleteTemplate = (tpl: KokurikulerTemplate) => {
    onTemplatesChange(templates.filter((t) => t.id !== tpl.id));
    onNotify('success', `Pilihan "${tpl.namaKegiatan}" dihapus dari daftar.`);
  };

  const handlePhotoScanKokurikuler = async (file: File) => {
    try {
      const items = await extractKokurikulerFromPhoto(file);
      if (!items || items.length === 0) {
        onNotify(
          'error',
          'Tidak ada kegiatan kokurikuler yang terbaca dari foto.'
        );
        return;
      }

      const added: KokurikulerTemplate[] = items
        .filter((i) => i.namaKegiatan?.trim() || i.tema?.trim())
        .map((i, idx) => ({
          id: `kok-tpl-ai-${Date.now()}-${idx}`,
          tema: (i.tema || 'Kokurikuler Sekolah').trim(),
          namaKegiatan: (i.namaKegiatan || i.tema || 'Kegiatan Kokurikuler').trim(),
          deskripsiTemplate:
            (i.deskripsiTemplate || '').trim() ||
            `Ananda {nama} berpartisipasi aktif dalam kegiatan ${i.namaKegiatan || i.tema}.`,
        }));

      onTemplatesChange([...templates, ...added]);
      onNotify(
        'success',
        `AI menyalin ${added.length} pilihan kokurikuler dari foto ke daftar.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Gagal memindai foto daftar kokurikuler.'
      );
    }
  };

  const handleAiPolishItem = async (item: KokurikulerItem) => {
    if (!currentStudent) return;
    setAiLoadingId(item.id);
    try {
      const text = await generateAiDescription({
        mode: 'p5',
        studentName: `${currentStudent.namaLengkap} pada kegiatan ${item.judulProjek || item.tema}`,
      });
      if (text) {
        updateCurrentStudentKokurikuler((items) =>
          items.map((entry) =>
            entry.id === item.id ? { ...entry, deskripsi: text } : entry
          )
        );
        onNotify('success', 'Deskripsi kokurikuler disempurnakan dengan AI.');
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menyusun deskripsi AI.'
      );
    } finally {
      setAiLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <ClipboardList className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-semibold">
                Input &amp; Pilihan Kokurikuler
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              Pilih kegiatan kokurikuler untuk siswa atau seluruh kelas, lalu ubah tema, nama kegiatan, dan capaian. Semua perubahan langsung tampil di bagian <strong>B. Kokurikuler</strong> saat cetak rapor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PhotoUploadButton
              label="Salin dari Foto Program (AI)"
              variant="primary"
              onFileSelected={handlePhotoScanKokurikuler}
            />
            <button
              type="button"
              onClick={onGoToReport}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Lihat di Cetak Rapor</span>
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Pilihan Program Kokurikuler */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Daftar Pilihan Kokurikuler
              </h3>
              <span className="text-xs text-slate-500">
                {templates.length} pilihan tersedia
              </span>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
              {templates.map((tpl) => {
                const isChosen =
                  currentStudent?.kokurikuler.some((item) =>
                    matchesTemplate(item, tpl)
                  ) ?? false;

                return (
                  <div
                    key={tpl.id}
                    className={`p-3 flex items-start gap-2.5 transition-colors ${
                      isChosen ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!currentStudent}
                      onClick={() => handleToggleTemplateForStudent(tpl)}
                      title={
                        isChosen
                          ? 'Hapus dari rapor siswa ini'
                          : 'Pilih untuk rapor siswa ini'
                      }
                      className="mt-0.5 text-slate-600 hover:text-blue-700 cursor-pointer disabled:opacity-40 shrink-0"
                    >
                      {isChosen ? (
                        <CheckSquare className="w-4 h-4 text-blue-700" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() =>
                        currentStudent && handleToggleTemplateForStudent(tpl)
                      }
                    >
                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                        {tpl.tema}
                      </p>
                      <p className="text-xs text-slate-700 mt-0.5">
                        {tpl.namaKegiatan}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {tpl.deskripsiTemplate}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(tpl)}
                      title="Hapus pilihan dari katalog"
                      className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tambah Pilihan Kokurikuler Baru */}
            <form
              onSubmit={handleAddTemplate}
              className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
            >
              <p className="text-xs font-semibold text-slate-800">
                Tambah Pilihan Kokurikuler Baru
              </p>
              <input
                type="text"
                value={newTema}
                onChange={(e) => setNewTema(e.target.value)}
                placeholder="Tema / Bidang (mis. Kesehatan & Gizi)"
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                value={newKegiatan}
                onChange={(e) => setNewKegiatan(e.target.value)}
                placeholder="Nama Kegiatan (mis. Jumat Sehat & Bekal Bergizi)"
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <textarea
                rows={2}
                value={newDeskripsi}
                onChange={(e) => setNewDeskripsi(e.target.value)}
                placeholder="Template capaian (opsional, gunakan {nama} untuk nama siswa)"
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan ke Pilihan Kokurikuler</span>
              </button>
            </form>
          </div>

          {/* Right Column: Modifikasi Kokurikuler Siswa Terpilih */}
          <div className="lg:col-span-7 space-y-4">
            {students.length === 0 ? (
              <div className="p-8 border border-slate-200 rounded-lg text-center text-sm text-slate-600">
                Belum ada data siswa. Tambahkan siswa terlebih dahulu di menu Data Siswa.
              </div>
            ) : (
              currentStudent && (
                <>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          const prevIdx =
                            (selectedIndex - 1 + students.length) %
                            students.length;
                          setSelectedStudentId(students[prevIdx].id);
                        }}
                        className="p-1.5 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                        title="Siswa sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <select
                        aria-label="Pilih Siswa"
                        value={currentStudent.id}
                        onChange={(e) => setSelectedStudentId(e.target.value)}
                        className="flex-1 min-w-0 px-3 py-1.5 text-sm font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {students.map((s, idx) => (
                          <option key={s.id} value={s.id}>
                            {idx + 1}. {s.namaLengkap} ({s.kokurikuler.length}{' '}
                            kegiatan)
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = (selectedIndex + 1) % students.length;
                          setSelectedStudentId(students[nextIdx].id);
                        }}
                        className="p-1.5 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                        title="Siswa berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyCurrentToAllStudents}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Terapkan ke Semua Siswa</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Kokurikuler pada Rapor: {currentStudent.namaLengkap}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {currentStudent.kokurikuler.length} kegiatan terpilih
                        untuk dicetak di bagian B. Kokurikuler.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentStudentKokurikuler((items) => [
                          ...items,
                          {
                            id: `kok-custom-${Date.now()}`,
                            tema: 'Pembiasaan Karakter',
                            judulProjek: 'Kegiatan Kokurikuler Mandiri',
                            dimensi: '',
                            deskripsi: `Ananda ${
                              currentStudent.namaLengkap.split(' ')[0]
                            } menunjukkan partisipasi aktif dan tanggung jawab selama mengikuti kegiatan kokurikuler.`,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Khusus Siswa Ini</span>
                    </button>
                  </div>

                  {currentStudent.kokurikuler.length === 0 ? (
                    <div className="p-8 border border-dashed border-slate-300 rounded-lg text-center text-sm text-slate-500">
                      Belum ada kokurikuler yang dipilih untuk{' '}
                      <strong>{currentStudent.namaLengkap}</strong>. Centang
                      pilihan di sebelah kiri atau klik &ldquo;Tambah Khusus
                      Siswa Ini&rdquo;.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentStudent.kokurikuler.map((item, idx) => (
                        <div
                          key={item.id}
                          className="p-4 bg-white border border-slate-200 rounded-lg space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                            <span className="text-xs font-mono font-semibold text-slate-500">
                              Kegiatan #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={aiLoadingId === item.id}
                                onClick={() => handleAiPolishItem(item)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer disabled:opacity-60"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>
                                  {aiLoadingId === item.id
                                    ? 'Menyusun...'
                                    : 'Sempurnakan AI'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentStudentKokurikuler((items) =>
                                    items.filter((x) => x.id !== item.id)
                                  )
                                }
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                title="Hapus dari rapor siswa ini"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">
                                Tema / Bidang Kokurikuler
                              </label>
                              <input
                                type="text"
                                value={item.tema}
                                onChange={(e) =>
                                  updateCurrentStudentKokurikuler((items) =>
                                    items.map((x) =>
                                      x.id === item.id
                                        ? { ...x, tema: e.target.value }
                                        : x
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">
                                Nama Kegiatan Kokurikuler
                              </label>
                              <input
                                type="text"
                                value={item.judulProjek}
                                onChange={(e) =>
                                  updateCurrentStudentKokurikuler((items) =>
                                    items.map((x) =>
                                      x.id === item.id
                                        ? { ...x, judulProjek: e.target.value }
                                        : x
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Capaian / Keterangan (tercetak di Rapor)
                            </label>
                            <textarea
                              rows={3}
                              value={item.deskripsi}
                              onChange={(e) =>
                                updateCurrentStudentKokurikuler((items) =>
                                  items.map((x) =>
                                    x.id === item.id
                                      ? { ...x, deskripsi: e.target.value }
                                      : x
                                  )
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
