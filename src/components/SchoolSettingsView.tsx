import React, { useState } from 'react';
import { Building2, CheckCircle2, RotateCcw } from 'lucide-react';
import type { SchoolInfo, Subject } from '../types/erapor';
import { DEFAULT_SCHOOL } from '../data/defaults';
import { extractSchoolFromPhoto } from '../utils/aiClient';
import { PhotoUploadButton } from './PhotoUploadButton';

interface SchoolSettingsViewProps {
  school: SchoolInfo;
  subjects: Subject[];
  onChange: (updated: SchoolInfo) => void;
  onSubjectsChange: (subjects: Subject[]) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const KELAS_SD_OPTIONS = [
  'I (Satu)',
  'II (Dua)',
  'III (Tiga)',
  'IV (Empat)',
  'V (Lima)',
  'VI (Enam)',
] as const;

export const SchoolSettingsView: React.FC<SchoolSettingsViewProps> = ({
  school,
  subjects,
  onChange,
  onSubjectsChange,
  onNotify,
}) => {
  const [lastAiPreview, setLastAiPreview] = useState<string | null>(null);
  const [manualKelasMode, setManualKelasMode] = useState(false);

  const isStandardKelas = KELAS_SD_OPTIONS.includes(
    school.kelas as (typeof KELAS_SD_OPTIONS)[number]
  );

  const updateField = (field: keyof SchoolInfo, value: string) => {
    onChange({
      ...school,
      [field]: value,
    });
  };

  const handlePhotoScan = async (file: File) => {
    try {
      const previewUrl = URL.createObjectURL(file);
      setLastAiPreview(previewUrl);
      const extracted = await extractSchoolFromPhoto(file);
      const merged: SchoolInfo = { ...school };
      let filledCount = 0;

      (Object.keys(extracted) as Array<keyof SchoolInfo>).forEach((key) => {
        const val = extracted[key];
        if (typeof val === 'string' && val.trim() !== '') {
          merged[key] = val.trim();
          filledCount += 1;
        }
      });

      onChange(merged);
      if (filledCount > 0) {
        onNotify(
          'success',
          `AI berhasil menyalin ${filledCount} kolom data sekolah dari foto.`
        );
      } else {
        onNotify(
          'error',
          'Foto berhasil dipindai, namun tidak ada teks identitas sekolah yang terbaca.'
        );
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memindai foto sekolah.'
      );
    }
  };

  const handleResetDefault = () => {
    setManualKelasMode(false);
    onChange({ ...DEFAULT_SCHOOL });
    onNotify('success', 'Identitas sekolah dikembalikan ke pengaturan awal.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Building2 className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-semibold">
                Pengaturan Identitas Sekolah & Kelas
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              Lengkapi identitas satuan pendidikan dan wali kelas, atau unggah foto kop surat / SK / profil sekolah agar AI mengisi formulir secara otomatis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <PhotoUploadButton
              label="Isi Otomatis dari Foto (AI)"
              variant="primary"
              onFileSelected={handlePhotoScan}
            />
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Standar</span>
            </button>
          </div>
        </div>

        {lastAiPreview && (
          <div className="mt-5 p-3.5 bg-blue-50/60 border border-blue-200 rounded-lg flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={lastAiPreview}
                alt="Pratinjau foto dokumen sekolah"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded object-cover border border-blue-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Foto dokumen sekolah telah dipindai dan disalin ke formulir</span>
                </p>
                <p className="text-xs text-slate-600 truncate">
                  Silakan periksa kembali seluruh kolom di bawah ini sebelum mencetak rapor.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastAiPreview(null)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Sekolah
            </label>
            <input
              type="text"
              value={school.namaSekolah}
              onChange={(e) => updateField('namaSekolah', e.target.value)}
              placeholder="Contoh: SD Negeri 01 Harapan Nusantara"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              NPSN
            </label>
            <input
              type="text"
              value={school.npsn}
              onChange={(e) => updateField('npsn', e.target.value)}
              placeholder="8 digit NPSN"
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Alamat Sekolah
            </label>
            <input
              type="text"
              value={school.alamat}
              onChange={(e) => updateField('alamat', e.target.value)}
              placeholder="Alamat lengkap sekolah"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Kepala Sekolah
            </label>
            <input
              type="text"
              value={school.kepalaSekolah}
              onChange={(e) => updateField('kepalaSekolah', e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              NIP Kepala Sekolah
            </label>
            <input
              type="text"
              value={school.nipKepalaSekolah}
              onChange={(e) => updateField('nipKepalaSekolah', e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Wali Kelas
            </label>
            <input
              type="text"
              value={school.waliKelas}
              onChange={(e) => updateField('waliKelas', e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              NIP Wali Kelas
            </label>
            <input
              type="text"
              value={school.nipWaliKelas}
              onChange={(e) => updateField('nipWaliKelas', e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Kelas
              </label>
              {manualKelasMode ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={school.kelas}
                    onChange={(e) => updateField('kelas', e.target.value)}
                    placeholder="Contoh: V-A"
                    className="w-full min-w-0 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setManualKelasMode(false)}
                    className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Daftar
                  </button>
                </div>
              ) : (
                <select
                  value={school.kelas}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setManualKelasMode(true);
                    } else {
                      updateField('kelas', e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  {!isStandardKelas && school.kelas.trim() !== '' && (
                    <option value={school.kelas}>{school.kelas}</option>
                  )}
                  {KELAS_SD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="__custom__">Lainnya / Ketik Rombel...</option>
                </select>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Fase
              </label>
              <select
                value={school.fase}
                onChange={(e) => updateField('fase', e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="A">A (Kelas 1–2)</option>
                <option value="B">B (Kelas 3–4)</option>
                <option value="C">C (Kelas 5–6)</option>
              </select>
            </div>
            <p className="col-span-2 text-xs text-slate-500 -mt-2">
              Mengubah Kelas atau Fase otomatis menyinkronkan Bank TP di seluruh mata pelajaran.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Semester
              </label>
              <select
                value={school.semester}
                onChange={(e) => updateField('semester', e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="1 (Ganjil)">1 (Ganjil)</option>
                <option value="2 (Genap)">2 (Genap)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Tahun Pelajaran
              </label>
              <input
                type="text"
                value={school.tahunPelajaran}
                onChange={(e) => updateField('tahunPelajaran', e.target.value)}
                placeholder="2025/2026"
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Tempat & Tanggal Penetapan Rapor
            </label>
            <input
              type="text"
              value={school.tempatTanggalRapor}
              onChange={(e) => updateField('tempatTanggalRapor', e.target.value)}
              placeholder="Contoh: Bandung, 19 Desember 2025"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
        </div>

        {/* Pilihan Muatan Lokal Aktif */}
        <div className="mt-8 pt-6 border-t border-slate-200 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Muatan Lokal yang Diajarkan di Kelas
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Centang muatan lokal yang digunakan sekolah. Anda juga dapat menambah, mengubah nama, atau menghapus muatan lokal di menu Bank TP.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {subjects
              .filter((s) => s.isMulok)
              .map((mulok) => {
                const isEnabled = mulok.enabled !== false;
                return (
                  <label
                    key={mulok.id}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      isEnabled
                        ? 'bg-blue-50/60 border-blue-300 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={() =>
                        onSubjectsChange(
                          subjects.map((s) =>
                            s.id === mulok.id
                              ? { ...s, enabled: s.enabled === false }
                              : s
                          )
                        )
                      }
                      className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-snug">
                        {mulok.shortName || mulok.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {mulok.code} · {mulok.tps.length} TP
                      </p>
                    </div>
                  </label>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};
