import React, { useState } from 'react';
import { BookOpen, CheckSquare, Plus, RotateCcw, Square, Trash2 } from 'lucide-react';
import type { SchoolInfo, Subject, TujuanPembelajaran } from '../types/erapor';
import { extractTpsFromPhoto } from '../utils/aiClient';
import { PhotoUploadButton } from './PhotoUploadButton';

interface TpBankViewProps {
  school: SchoolInfo;
  subjects: Subject[];
  onChange: (subjects: Subject[]) => void;
  onSchoolChange: (school: SchoolInfo) => void;
  onResetTpsForPhase: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const TpBankView: React.FC<TpBankViewProps> = ({
  school,
  subjects,
  onChange,
  onSchoolChange,
  onResetTpsForPhase,
  onNotify,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id ?? ''
  );
  const [newTpCode, setNewTpCode] = useState('');
  const [newTpDesc, setNewTpDesc] = useState('');

  const [newMulokName, setNewMulokName] = useState('');
  const [newMulokCode, setNewMulokCode] = useState('');

  const coreSubjects = subjects.filter((s) => !s.isMulok);
  const mulokSubjects = subjects.filter((s) => s.isMulok);

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];

  const handleToggleMulok = (subjectId: string) => {
    const target = subjects.find((s) => s.id === subjectId);
    if (!target) return;
    const nextEnabled = target.enabled === false;
    onChange(
      subjects.map((s) =>
        s.id === subjectId ? { ...s, enabled: nextEnabled } : s
      )
    );
    onNotify(
      'success',
      nextEnabled
        ? `${target.name} diaktifkan untuk input nilai dan cetak rapor.`
        : `${target.name} dinonaktifkan dari nilai dan rapor.`
    );
  };

  const handleAddMulok = (e: React.FormEvent) => {
    e.preventDefault();
    const rawName = newMulokName.trim();
    if (!rawName) {
      onNotify('error', 'Nama muatan lokal wajib diisi.');
      return;
    }

    const formattedName = rawName.toLowerCase().startsWith('muatan lokal')
      ? rawName
      : `Muatan Lokal (${rawName})`;
    const cleanShort = rawName
      .replace(/^muatan lokal\s*\(/i, '')
      .replace(/\)$/, '')
      .trim();
    const code =
      newMulokCode.trim().toUpperCase() ||
      cleanShort
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 6) ||
      'MULOK';

    const newSubject: Subject = {
      id: `mulok-${Date.now()}`,
      code,
      name: formattedName,
      shortName: cleanShort || formattedName,
      isMulok: true,
      enabled: true,
      tps: [
        {
          id: `mulok-tp-${Date.now()}-1`,
          code: 'TP.1',
          description: `memahami konsep dasar dan menerapkan keterampilan pada muatan lokal ${cleanShort || rawName}`,
        },
      ],
    };

    onChange([...subjects, newSubject]);
    setSelectedSubjectId(newSubject.id);
    setNewMulokName('');
    setNewMulokCode('');
    onNotify('success', `${formattedName} ditambahkan dan diaktifkan.`);
  };

  const handleDeleteMulok = (subj: Subject) => {
    const remaining = subjects.filter((s) => s.id !== subj.id);
    onChange(remaining);
    if (selectedSubjectId === subj.id) {
      setSelectedSubjectId(remaining[0]?.id ?? '');
    }
    onNotify('success', `${subj.name} dihapus dari daftar muatan lokal.`);
  };

  const handleUpdateMulokMeta = (
    subjectId: string,
    field: 'name' | 'code',
    val: string
  ) => {
    onChange(
      subjects.map((s) => {
        if (s.id !== subjectId) return s;
        if (field === 'code') {
          return { ...s, code: val.toUpperCase() };
        }
        const short = val
          .replace(/^muatan lokal\s*\(/i, '')
          .replace(/\)$/, '')
          .trim();
        return { ...s, name: val, shortName: short || val };
      })
    );
  };

  const handleAddTp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;
    const desc = newTpDesc.trim();
    if (!desc) {
      onNotify('error', 'Deskripsi Tujuan Pembelajaran wajib diisi.');
      return;
    }
    const nextCode =
      newTpCode.trim() || `TP.${activeSubject.tps.length + 1}`;
    const newTp: TujuanPembelajaran = {
      id: `${activeSubject.id}-${Date.now()}`,
      code: nextCode,
      description: desc,
    };

    onChange(
      subjects.map((s) =>
        s.id === activeSubject.id ? { ...s, tps: [...s.tps, newTp] } : s
      )
    );
    setNewTpCode('');
    setNewTpDesc('');
    onNotify('success', `TP baru ditambahkan ke ${activeSubject.shortName}.`);
  };

  const handleUpdateTp = (tpId: string, field: 'code' | 'description', val: string) => {
    if (!activeSubject) return;
    onChange(
      subjects.map((s) =>
        s.id === activeSubject.id
          ? {
              ...s,
              tps: s.tps.map((tp) =>
                tp.id === tpId ? { ...tp, [field]: val } : tp
              ),
            }
          : s
      )
    );
  };

  const handleDeleteTp = (tpId: string) => {
    if (!activeSubject) return;
    onChange(
      subjects.map((s) =>
        s.id === activeSubject.id
          ? { ...s, tps: s.tps.filter((tp) => tp.id !== tpId) }
          : s
      )
    );
    onNotify('success', 'Tujuan Pembelajaran dihapus.');
  };

  const handlePhotoExtractTps = async (file: File) => {
    if (!activeSubject) return;
    try {
      const extracted = await extractTpsFromPhoto(file, activeSubject.name);
      if (!extracted || extracted.length === 0) {
        onNotify('error', 'Tidak ada Tujuan Pembelajaran yang terbaca di foto.');
        return;
      }

      const startIndex = activeSubject.tps.length;
      const appended: TujuanPembelajaran[] = extracted
        .filter((item) => item.description?.trim())
        .map((item, i) => ({
          id: `${activeSubject.id}-${Date.now()}-${i}`,
          code: item.code?.trim() || `TP.${startIndex + i + 1}`,
          description: item.description.trim(),
        }));

      onChange(
        subjects.map((s) =>
          s.id === activeSubject.id
            ? { ...s, tps: [...s.tps, ...appended] }
            : s
        )
      );
      onNotify(
        'success',
        `AI menyalin ${appended.length} Tujuan Pembelajaran ke ${activeSubject.shortName}.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memindai foto ATP / Modul Ajar.'
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-4 h-fit">
        <div className="px-2 pb-3 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-700 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">
                Mata Pelajaran Fase {school.fase}
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Kelas {school.kelas}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Pilih Fase"
              value={school.fase}
              onChange={(e) =>
                onSchoolChange({ ...school, fase: e.target.value })
              }
              className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="A">Fase A (Kls 1–2)</option>
              <option value="B">Fase B (Kls 3–4)</option>
              <option value="C">Fase C (Kls 5–6)</option>
            </select>
            <select
              aria-label="Pilih Kelas"
              value={school.kelas}
              onChange={(e) =>
                onSchoolChange({ ...school, kelas: e.target.value })
              }
              className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {school.fase === 'A' && (
                <>
                  <option value="I (Satu)">Kelas I (Satu)</option>
                  <option value="II (Dua)">Kelas II (Dua)</option>
                </>
              )}
              {school.fase === 'B' && (
                <>
                  <option value="III (Tiga)">Kelas III (Tiga)</option>
                  <option value="IV (Empat)">Kelas IV (Empat)</option>
                </>
              )}
              {school.fase === 'C' && (
                <>
                  <option value="V (Lima)">Kelas V (Lima)</option>
                  <option value="VI (Enam)">Kelas VI (Enam)</option>
                </>
              )}
              {!['I (Satu)', 'II (Dua)', 'III (Tiga)', 'IV (Empat)', 'V (Lima)', 'VI (Enam)'].includes(
                school.kelas
              ) && <option value={school.kelas}>{school.kelas}</option>}
            </select>
          </div>

          <button
            type="button"
            onClick={onResetTpsForPhase}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Muat TP Standar Fase {school.fase}</span>
          </button>
        </div>

        <div className="space-y-1">
          {coreSubjects.map((subj) => {
            const isSelected = activeSubject?.id === subj.id;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubjectId(subj.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{subj.name}</span>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {subj.tps.length} TP
                </span>
              </button>
            );
          })}
        </div>

        {/* Selectable Muatan Lokal Section */}
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="px-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700">
              Muatan Lokal (Pilih yang Dipakai)
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {mulokSubjects.filter((m) => m.enabled !== false).length} aktif
            </span>
          </div>

          <div className="space-y-1">
            {mulokSubjects.map((subj) => {
              const isSelected = activeSubject?.id === subj.id;
              const isEnabled = subj.enabled !== false;
              return (
                <div
                  key={subj.id}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-blue-50 text-blue-900'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleMulok(subj.id)}
                    title={
                      isEnabled
                        ? 'Nonaktifkan muatan lokal ini'
                        : 'Aktifkan muatan lokal ini'
                    }
                    className="p-1 text-slate-600 hover:text-blue-700 cursor-pointer shrink-0"
                  >
                    {isEnabled ? (
                      <CheckSquare className="w-4 h-4 text-blue-700" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className={`flex-1 text-left text-sm truncate cursor-pointer ${
                      isSelected ? 'font-semibold' : ''
                    } ${!isEnabled ? 'text-slate-400' : ''}`}
                    title={subj.name}
                  >
                    {subj.name}
                  </button>

                  <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                    {subj.tps.length} TP
                  </span>

                  <button
                    type="button"
                    onClick={() => handleDeleteMulok(subj)}
                    title="Hapus muatan lokal ini"
                    className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add Custom Muatan Lokal */}
          <form onSubmit={handleAddMulok} className="pt-2 space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newMulokName}
                onChange={(e) => setNewMulokName(e.target.value)}
                placeholder="Tambah Mulok (mis. B. Sunda)"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                value={newMulokCode}
                onChange={(e) => setNewMulokCode(e.target.value)}
                placeholder="Kode"
                className="w-16 px-2 py-1.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Muatan Lokal</span>
            </button>
          </form>
        </div>
      </div>

      {activeSubject && (
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Bank TP: {activeSubject.name}
              </h3>
              <p className="text-sm text-slate-600">
                Kelola daftar Tujuan Pembelajaran atau unggah foto dokumen ATP / Modul Ajar untuk disalin otomatis.
              </p>
            </div>
            <PhotoUploadButton
              label="Salin TP dari Foto ATP (AI)"
              variant="primary"
              onFileSelected={handlePhotoExtractTps}
            />
          </div>

          {activeSubject.isMulok && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={activeSubject.enabled !== false}
                    onChange={() => handleToggleMulok(activeSubject.id)}
                    className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>
                    Aktifkan muatan lokal ini di Input Nilai &amp; Cetak Rapor
                  </span>
                </label>
                <span className="text-xs text-slate-500">
                  {activeSubject.enabled !== false ? 'Status: Dipilih' : 'Status: Tidak Dipilih'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-9">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Nama Muatan Lokal (bisa diubah sesuai kebijakan sekolah)
                  </label>
                  <input
                    type="text"
                    value={activeSubject.name}
                    onChange={(e) =>
                      handleUpdateMulokMeta(activeSubject.id, 'name', e.target.value)
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Kode Kolom
                  </label>
                  <input
                    type="text"
                    value={activeSubject.code}
                    onChange={(e) =>
                      handleUpdateMulokMeta(activeSubject.id, 'code', e.target.value)
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono uppercase bg-white border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleAddTp} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newTpCode}
              onChange={(e) => setNewTpCode(e.target.value)}
              placeholder={`TP.${activeSubject.tps.length + 1}`}
              className="sm:w-24 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              value={newTpDesc}
              onChange={(e) => setNewTpDesc(e.target.value)}
              placeholder="Contoh: memahami konsep pecahan senilai dan mengoperasikannya..."
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah TP</span>
            </button>
          </form>

          <div className="space-y-2.5">
            {activeSubject.tps.map((tp) => (
              <div
                key={tp.id}
                className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <input
                  type="text"
                  value={tp.code}
                  onChange={(e) => handleUpdateTp(tp.id, 'code', e.target.value)}
                  className="w-20 px-2 py-1.5 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-md shrink-0"
                />
                <textarea
                  rows={2}
                  value={tp.description}
                  onChange={(e) =>
                    handleUpdateTp(tp.id, 'description', e.target.value)
                  }
                  className="flex-1 px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteTp(tp.id)}
                  className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer shrink-0"
                  title="Hapus TP"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
