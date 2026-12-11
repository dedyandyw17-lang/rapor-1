import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseBase64Payload(imageBase64: string, mimeType?: string) {
  const dataUrlMatch = /^data:([^;]+);base64,(.+)$/.exec(imageBase64);
  if (dataUrlMatch) {
    return {
      mimeType: mimeType || dataUrlMatch[1] || 'image/jpeg',
      data: dataUrlMatch[2],
    };
  }
  return {
    mimeType: mimeType || 'image/jpeg',
    data: imageBase64,
  };
}

function formatAiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  if (rawMessage.includes('GEMINI_API_KEY')) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY belum diatur di Settings > Secrets.',
    };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('403')) {
    return {
      status: 403,
      message: 'API key Gemini tidak valid atau tidak memiliki izin. Silakan periksa Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message: 'Kuota API Gemini sedang penuh. Silakan coba beberapa saat lagi.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Terjadi kesalahan saat memproses permintaan AI.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // 1. Ekstrak Data Sekolah dari Foto (Kop Surat / Profil Sekolah / SK)
  app.post('/api/ai/extract-school', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType } = req.body as { imageBase64?: string; mimeType?: string };
      if (!imageBase64) {
        res.status(400).json({ error: 'Foto dokumen sekolah wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            {
              text: 'Baca foto dokumen sekolah ini (bisa berupa kop surat, profil sekolah, papan nama, SK pembagian tugas, atau halaman identitas rapor). Ekstrak seluruh identitas sekolah dan kelas yang terlihat secara akurat. Jika suatu field tidak ditemukan di foto, kembalikan string kosong "".',
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              namaSekolah: { type: Type.STRING, description: 'Nama lengkap satuan pendidikan SD/MI' },
              npsn: { type: Type.STRING, description: 'Nomor Pokok Sekolah Nasional (8 digit angka jika ada)' },
              alamat: { type: Type.STRING, description: 'Alamat lengkap sekolah termasuk kelurahan/kecamatan/kota' },
              kepalaSekolah: { type: Type.STRING, description: 'Nama lengkap Kepala Sekolah beserta gelar' },
              nipKepalaSekolah: { type: Type.STRING, description: 'NIP Kepala Sekolah' },
              waliKelas: { type: Type.STRING, description: 'Nama lengkap Guru / Wali Kelas beserta gelar' },
              nipWaliKelas: { type: Type.STRING, description: 'NIP Wali Kelas' },
              kelas: { type: Type.STRING, description: 'Nama kelas, misal V (Lima) atau 5A' },
              fase: { type: Type.STRING, description: 'Fase Kurikulum Merdeka, misal C' },
              semester: { type: Type.STRING, description: 'Semester, misal 1 (Ganjil) atau 2 (Genap)' },
              tahunPelajaran: { type: Type.STRING, description: 'Tahun Pelajaran, misal 2025/2026' },
              tempatTanggalRapor: { type: Type.STRING, description: 'Kota dan tanggal penetapan rapor jika tertulis' },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ data: parsed });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Ekstrak Daftar Siswa dari Foto (Absensi / Buku Induk / Daftar Hadir)
  app.post('/api/ai/extract-students', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType } = req.body as { imageBase64?: string; mimeType?: string };
      if (!imageBase64) {
        res.status(400).json({ error: 'Foto daftar siswa wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            {
              text: 'Baca foto tabel atau daftar siswa ini (bisa berupa daftar hadir, absensi kelas, daftar nilai, atau buku induk). Ekstrak daftar siswa maksimal 50 siswa beserta Nama Lengkap, NISN (jika ada), dan NIS (jika ada). Abaikan baris header tabel atau baris kosong. Gunakan kapitalisasi Title Case yang rapi untuk nama.',
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              students: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    namaLengkap: { type: Type.STRING, description: 'Nama lengkap siswa sesuai daftar' },
                    nisn: { type: Type.STRING, description: 'NISN siswa (10 digit) atau kosong jika tidak ada' },
                    nis: { type: Type.STRING, description: 'NIS atau nomor induk lokal siswa atau kosong jika tidak ada' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"students":[]}').trim());
      res.json({ data: parsed.students ?? [] });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Ekstrak Nilai & Ketidakhadiran dari Foto Leger / Daftar Nilai
  app.post('/api/ai/extract-grades', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, subjects, students } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        subjects?: Array<{ id: string; code: string; name: string }>;
        students?: Array<{ id: string; namaLengkap: string; nis?: string; nisn?: string }>;
      };

      if (!imageBase64) {
        res.status(400).json({ error: 'Foto daftar nilai wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);

      const subjectList = (subjects ?? [])
        .map((s) => `- id: "${s.id}", kode: "${s.code}", nama: "${s.name}"`)
        .join('\n');
      const studentList = (students ?? [])
        .map((s) => `- id: "${s.id}", nama: "${s.namaLengkap}", nis: "${s.nis ?? ''}", nisn: "${s.nisn ?? ''}"`)
        .join('\n');

      const prompt = `Baca foto daftar nilai / leger nilai / catatan nilai siswa ini secara teliti.
Daftar mata pelajaran yang tersedia di sistem:
${subjectList || '(Gunakan kode mapel umum SD)'}

Daftar siswa yang terdaftar di kelas saat ini:
${studentList || '(Belum ada siswa terdaftar, ekstrak nama siswa dari foto)'}

Tugas Anda:
1. Cocokkan setiap baris siswa pada foto dengan daftar siswa di sistem (gunakan kecocokan nama terdekat; jika tidak ada yang cocok, isi matchedStudentId dengan "" dan isi detectedName dengan nama dari foto).
2. Untuk setiap mata pelajaran yang nilainya tertera di foto (rentang 0-100), petakan ke subjectId yang paling sesuai (misal PAI -> pai, B. Indo -> bindo, MTK -> mtk, IPAS -> ipas, PPKn/Pancasila -> pancasila, PJOK -> pjok, Seni Rupa -> seni, B. Inggris -> bing, Bahasa Jawa -> bjawa).
3. Jika ada kolom ketidakhadiran (Sakit, Izin, Alpha/Tanpa Keterangan), ekstrak juga angkanya (null jika tidak tertera di foto).
4. Pastikan angka nilai valid (integer 0 sampai 100).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedSubjectHint: {
                type: Type.STRING,
                description: 'Ringkasan singkat mata pelajaran apa saja yang terdeteksi di foto',
              },
              records: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    matchedStudentId: { type: Type.STRING, description: 'ID siswa dari sistem jika cocok, atau "" jika belum ada' },
                    detectedName: { type: Type.STRING, description: 'Nama siswa yang terbaca di foto' },
                    scores: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          subjectId: { type: Type.STRING, description: 'ID mata pelajaran yang sesuai dari daftar' },
                          score: { type: Type.INTEGER, description: 'Nilai angka 0-100' },
                        },
                      },
                    },
                    sakit: { type: Type.INTEGER, description: 'Jumlah hari sakit jika ada di foto, atau -1 jika tidak ada' },
                    izin: { type: Type.INTEGER, description: 'Jumlah hari izin jika ada di foto, atau -1 jika tidak ada' },
                    alpha: { type: Type.INTEGER, description: 'Jumlah hari tanpa keterangan jika ada di foto, atau -1 jika tidak ada' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"records":[]}').trim());
      res.json({ data: parsed });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Ekstrak TP / Catatan P5 / Ekstrakurikuler dari Foto Dokumen
  app.post('/api/ai/extract-tp', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, subjectName } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        subjectName?: string;
      };
      if (!imageBase64) {
        res.status(400).json({ error: 'Foto daftar Tujuan Pembelajaran wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            {
              text: `Baca foto dokumen ATP / Modul Ajar / Daftar Tujuan Pembelajaran (TP) untuk mata pelajaran ${subjectName || 'SD Fase C'} ini. Ekstrak daftar kalimat Tujuan Pembelajaran yang ringkas, jelas, dan siap dicantumkan pada deskripsi rapor (diawali kata kerja operasional huruf kecil, misal: "memahami konsep pecahan senilai dan mengoperasikannya dalam soal cerita").`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING, description: 'Kode singkat TP jika ada, misal TP.1' },
                    description: { type: Type.STRING, description: 'Teks Tujuan Pembelajaran' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"tps":[]}').trim());
      res.json({ data: parsed.tps ?? [] });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4b. Ekstrak Kegiatan Kokurikuler dari Foto Program / Catatan Sekolah
  app.post('/api/ai/extract-kokurikuler', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };
      if (!imageBase64) {
        res.status(400).json({ error: 'Foto daftar kegiatan kokurikuler wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            {
              text: 'Baca foto dokumen program atau catatan kegiatan kokurikuler SD ini. Ekstrak daftar kegiatan kokurikuler berupa Tema/Bidang, Nama Kegiatan, dan Template Deskripsi Capaian (gunakan "{nama}" sebagai pengganti nama siswa jika perlu, contoh: "Ananda {nama} aktif mengikuti...").',
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    tema: { type: Type.STRING, description: 'Tema atau bidang kokurikuler' },
                    namaKegiatan: { type: Type.STRING, description: 'Nama kegiatan kokurikuler' },
                    deskripsiTemplate: { type: Type.STRING, description: 'Kalimat deskripsi capaian kegiatan' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"items":[]}').trim());
      res.json({ data: parsed.items ?? [] });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4c. Ekstrak Data Ekstrakurikuler per Siswa dari Foto
  app.post('/api/ai/extract-ekskul', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, students } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        students?: Array<{ id: string; namaLengkap: string; nis?: string; nisn?: string }>;
      };
      if (!imageBase64) {
        res.status(400).json({ error: 'Foto daftar ekstrakurikuler wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);
      const studentList = (students ?? [])
        .map((s) => `- id: "${s.id}", nama: "${s.namaLengkap}", nis: "${s.nis ?? ''}", nisn: "${s.nisn ?? ''}"`)
        .join('\n');

      const prompt = `Baca foto daftar / nilai kegiatan ekstrakurikuler siswa SD ini.
Daftar siswa yang terdaftar di kelas saat ini:
${studentList || '(Belum ada siswa terdaftar)'}

Tugas Anda:
1. Cocokkan setiap baris siswa pada foto dengan daftar siswa di sistem (isi matchedStudentId dengan id siswa yang cocok, atau "" jika tidak cocok).
2. Ekstrak daftar kegiatan ekstrakurikuler yang diikuti setiap siswa beserta Nama Kegiatan (misal Pramuka, Drumband, Pencak Silat, Seni Tari, Tahfidz, Futsal), Predikat ("Sangat Baik", "Baik", "Cukup", atau "Kurang"), dan Keterangan singkat (jika tidak ada di foto, buatkan 1 kalimat keterangan rapor yang sesuai dengan predikatnya).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              records: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    matchedStudentId: { type: Type.STRING, description: 'ID siswa yang cocok atau ""' },
                    detectedName: { type: Type.STRING, description: 'Nama siswa yang terbaca di foto' },
                    activities: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          kegiatan: { type: Type.STRING, description: 'Nama kegiatan ekstrakurikuler' },
                          predikat: { type: Type.STRING, description: 'Sangat Baik, Baik, Cukup, atau Kurang' },
                          keterangan: { type: Type.STRING, description: 'Keterangan capaian ekstrakurikuler' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"records":[]}').trim());
      res.json({ data: parsed.records ?? [] });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4d. Ekstrak Rekap Absensi / Ketidakhadiran Siswa dari Foto
  app.post('/api/ai/extract-absensi', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, students } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        students?: Array<{ id: string; namaLengkap: string; nis?: string; nisn?: string }>;
      };
      if (!imageBase64) {
        res.status(400).json({ error: 'Foto daftar absensi siswa wajib diunggah.' });
        return;
      }

      const ai = getAiClient();
      const image = parseBase64Payload(imageBase64, mimeType);
      const studentList = (students ?? [])
        .map((s) => `- id: "${s.id}", nama: "${s.namaLengkap}", nis: "${s.nis ?? ''}", nisn: "${s.nisn ?? ''}"`)
        .join('\n');

      const prompt = `Baca foto rekap ketidakhadiran / buku absensi siswa SD ini secara cermat.
Daftar siswa yang terdaftar di kelas saat ini:
${studentList || '(Belum ada siswa terdaftar)'}

Tugas Anda:
1. Cocokkan setiap siswa pada foto dengan daftar siswa di sistem (isi matchedStudentId dengan id siswa yang cocok, atau "" jika tidak cocok).
2. Ekstrak jumlah hari Sakit (S), Izin (I), dan Tanpa Keterangan / Alpha (A / TK). Jika kosong atau tertulis "-", isi 0.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: image },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              records: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    matchedStudentId: { type: Type.STRING, description: 'ID siswa yang cocok atau ""' },
                    detectedName: { type: Type.STRING, description: 'Nama siswa yang terbaca di foto' },
                    sakit: { type: Type.INTEGER, description: 'Jumlah hari sakit (>= 0)' },
                    izin: { type: Type.INTEGER, description: 'Jumlah hari izin (>= 0)' },
                    tanpaKeterangan: { type: Type.INTEGER, description: 'Jumlah hari tanpa keterangan / alpha (>= 0)' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"records":[]}').trim());
      res.json({ data: parsed.records ?? [] });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Penyempurnaan Deskripsi Capaian Kompetensi & Catatan Wali Kelas
  app.post('/api/ai/generate-description', async (req: Request, res: Response) => {
    try {
      const {
        mode,
        studentName,
        subjectName,
        score,
        masteredTps,
        needsGuidanceTps,
        averageScore,
      } = req.body as {
        mode?: 'subject' | 'homeroom_note' | 'p5';
        studentName?: string;
        subjectName?: string;
        score?: number;
        masteredTps?: string[];
        needsGuidanceTps?: string[];
        averageScore?: number;
      };

      const ai = getAiClient();

      let prompt = '';
      if (mode === 'homeroom_note') {
        prompt = `Tuliskan Catatan Wali Kelas yang hangat, memotivasi, dan spesifik untuk rapor SD Kelas 5 (Fase C) atas nama "${studentName || 'Siswa'}" dengan rata-rata nilai ${averageScore ?? '-'}. Maksimal 2 kalimat dalam Bahasa Indonesia baku dan santun untuk orang tua/wali murid.`;
      } else if (mode === 'p5') {
        prompt = `Tuliskan deskripsi capaian kegiatan kokurikuler yang ringkas dan positif untuk siswa SD Kelas 5 (Fase C) bernama "${studentName || 'Siswa'}". Maksimal 2 kalimat Bahasa Indonesia formal rapor.`;
      } else {
        const mastered = (masteredTps ?? []).join('; ') || 'materi pembelajaran pada semester ini';
        const guidance = (needsGuidanceTps ?? []).join('; ');
        prompt = `Rangkai deskripsi capaian kompetensi rapor Kurikulum Merdeka SD Kelas 5 yang alami, baku, dan sesuai pedoman Kemendikbudristek untuk:
- Nama Siswa: ${studentName || 'Siswa'}
- Mata Pelajaran: ${subjectName || ''}
- Nilai Akhir: ${score ?? '-'}
- TP yang sudah dikuasai: ${mastered}
- TP yang perlu bimbingan: ${guidance || 'tidak ada (sudah tuntas)'}

Gunakan format standar:
"Ananda [Nama] menunjukkan penguasaan yang baik dalam [uraian TP dikuasai]."
Jika ada TP perlu bimbingan, tambahkan kalimat kedua: "Perlu bimbingan dan pendampingan lebih lanjut dalam [uraian TP perlu bimbingan]."
Jika semua tuntas, berikan penguatan positif singkat. Maksimal 2-3 kalimat padat tanpa poin atau markdown.`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              description: { type: Type.STRING, description: 'Teks deskripsi final siap cetak pada rapor' },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"description":""}').trim());
      res.json({ description: parsed.description ?? '' });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output tidak ditemukan. Jalankan npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server E-Rapor berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
