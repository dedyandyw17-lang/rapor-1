import type { SchoolInfo, Subject, Student } from '../types/erapor';

export async function fileToOptimizedBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  // Compress large camera photos slightly while keeping text sharp for OCR/Vision
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => {
        resolve({
          base64: dataUrl,
          mimeType: file.type || 'image/jpeg',
        });
      };
      img.onload = () => {
        const maxDim = 2048;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: dataUrl, mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.9);
        resolve({ base64: compressed, mimeType: 'image/jpeg' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function extractSchoolFromPhoto(file: File): Promise<Partial<SchoolInfo>> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-school', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mimeType }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi data sekolah dari foto.');
  }
  return json.data as Partial<SchoolInfo>;
}

export async function extractStudentsFromPhoto(
  file: File
): Promise<Array<{ namaLengkap: string; nisn: string; nis: string }>> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mimeType }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi daftar siswa dari foto.');
  }
  return json.data ?? [];
}

export interface ExtractedGradeRecord {
  matchedStudentId: string;
  detectedName: string;
  scores: Array<{ subjectId: string; score: number }>;
  sakit: number;
  izin: number;
  alpha: number;
}

export async function extractGradesFromPhoto(
  file: File,
  subjects: Subject[],
  students: Student[]
): Promise<{ detectedSubjectHint: string; records: ExtractedGradeRecord[] }> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-grades', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      subjects: subjects.map((s) => ({ id: s.id, code: s.code, name: s.name })),
      students: students.map((s) => ({
        id: s.id,
        namaLengkap: s.namaLengkap,
        nis: s.nis,
        nisn: s.nisn,
      })),
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi nilai siswa dari foto.');
  }
  return json.data;
}

export async function extractTpsFromPhoto(
  file: File,
  subjectName: string
): Promise<Array<{ code: string; description: string }>> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-tp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mimeType, subjectName }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi daftar TP dari foto.');
  }
  return json.data ?? [];
}

export async function extractKokurikulerFromPhoto(
  file: File
): Promise<Array<{ tema: string; namaKegiatan: string; deskripsiTemplate: string }>> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-kokurikuler', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mimeType }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi kegiatan kokurikuler dari foto.');
  }
  return json.data ?? [];
}

export interface ExtractedEkskulRecord {
  matchedStudentId: string;
  detectedName: string;
  activities: Array<{
    kegiatan: string;
    predikat: string;
    keterangan: string;
  }>;
}

export async function extractEkskulFromPhoto(
  file: File,
  students: Student[]
): Promise<ExtractedEkskulRecord[]> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-ekskul', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      students: students.map((s) => ({
        id: s.id,
        namaLengkap: s.namaLengkap,
        nis: s.nis,
        nisn: s.nisn,
      })),
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi data ekstrakurikuler dari foto.');
  }
  return json.data ?? [];
}

export interface ExtractedAbsensiRecord {
  matchedStudentId: string;
  detectedName: string;
  sakit: number;
  izin: number;
  tanpaKeterangan: number;
}

export async function extractAbsensiFromPhoto(
  file: File,
  students: Student[]
): Promise<ExtractedAbsensiRecord[]> {
  const { base64, mimeType } = await fileToOptimizedBase64(file);
  const res = await fetch('/api/ai/extract-absensi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      students: students.map((s) => ({
        id: s.id,
        namaLengkap: s.namaLengkap,
        nis: s.nis,
        nisn: s.nisn,
      })),
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal mendeteksi rekap absensi siswa dari foto.');
  }
  return json.data ?? [];
}

export async function generateAiDescription(payload: {
  mode: 'subject' | 'homeroom_note' | 'p5';
  studentName: string;
  subjectName?: string;
  score?: number | null;
  masteredTps?: string[];
  needsGuidanceTps?: string[];
  averageScore?: number;
}): Promise<string> {
  const res = await fetch('/api/ai/generate-description', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Gagal menyusun deskripsi AI.');
  }
  return json.description ?? '';
}
