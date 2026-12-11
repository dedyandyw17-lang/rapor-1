import * as XLSX from 'xlsx';
import {
  createEmptyStudent,
  createInitialEmptyState,
  MAX_STUDENTS,
} from '../data/defaults';
import type {
  ERaporState,
  EkstrakurikulerItem,
  KokurikulerItem,
  SchoolInfo,
  Student,
  Subject,
  TujuanPembelajaran,
} from '../types/erapor';
import { buildCompetencyDescription, computeStudentAverage } from './description';

const SCHOOL_FIELD_LABELS: Array<{ key: keyof SchoolInfo; label: string }> = [
  { key: 'namaSekolah', label: 'Nama Sekolah' },
  { key: 'npsn', label: 'NPSN' },
  { key: 'alamat', label: 'Alamat Sekolah' },
  { key: 'kepalaSekolah', label: 'Kepala Sekolah' },
  { key: 'nipKepalaSekolah', label: 'NIP Kepala Sekolah' },
  { key: 'waliKelas', label: 'Wali Kelas' },
  { key: 'nipWaliKelas', label: 'NIP Wali Kelas' },
  { key: 'kelas', label: 'Kelas' },
  { key: 'fase', label: 'Fase' },
  { key: 'semester', label: 'Semester' },
  { key: 'tahunPelajaran', label: 'Tahun Pelajaran' },
  { key: 'tempatTanggalRapor', label: 'Tempat & Tanggal Rapor' },
];

export function exportERaporExcel(state: ERaporState): void {
  const wb = XLSX.utils.book_new();

  // 1. Sheet: Identitas Sekolah
  const schoolRows = [
    ['IDENTITAS SEKOLAH & KELAS (E-RAPOR KURIKULUM MERDEKA)', ''],
    ['Komponen', 'Isian Data'],
    ...SCHOOL_FIELD_LABELS.map((item) => [item.label, state.school[item.key] ?? '']),
  ];
  const wsSchool = XLSX.utils.aoa_to_sheet(schoolRows);
  wsSchool['!cols'] = [{ wch: 28 }, { wch: 56 }];
  XLSX.utils.book_append_sheet(wb, wsSchool, 'Identitas Sekolah');

  // 2. Sheet: Data Siswa
  const studentHeaders = [
    'No',
    'NIS',
    'NISN',
    'Nama Peserta Didik',
    'Sakit',
    'Izin',
    'Tanpa Keterangan',
    'Catatan Wali Kelas',
  ];
  const studentRows = state.students.map((s, idx) => [
    idx + 1,
    s.nis,
    s.nisn,
    s.namaLengkap,
    s.ketidakhadiran.sakit,
    s.ketidakhadiran.izin,
    s.ketidakhadiran.tanpaKeterangan,
    s.catatanWaliKelas,
  ]);
  const wsStudents = XLSX.utils.aoa_to_sheet([studentHeaders, ...studentRows]);
  wsStudents['!cols'] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 14 },
    { wch: 30 },
    { wch: 8 },
    { wch: 8 },
    { wch: 18 },
    { wch: 50 },
  ];
  XLSX.utils.book_append_sheet(wb, wsStudents, 'Data Siswa');

  const activeSubjects = state.subjects.filter((s) => s.enabled !== false);

  // 3. Sheet: Leger Nilai (Format Resmi E-Rapor SD)
  const legerHeaders = [
    'No',
    'NIS',
    'NISN',
    'Nama Peserta Didik',
    ...activeSubjects.map((subj) => subj.name),
    'Jumlah',
    'Rata-Rata',
  ];
  const legerRows = state.students.map((s, idx) => {
    const scores = activeSubjects.map((subj) => {
      const val = s.grades[subj.id]?.score;
      return typeof val === 'number' && !Number.isNaN(val) ? val : '';
    });
    const validNums = scores.filter((v): v is number => typeof v === 'number');
    const sum = validNums.reduce((acc, n) => acc + n, 0);
    const avg = computeStudentAverage(s, activeSubjects);
    return [
      idx + 1,
      s.nis,
      s.nisn,
      s.namaLengkap,
      ...scores,
      validNums.length > 0 ? sum : '',
      avg > 0 ? avg : '',
    ];
  });
  const wsLeger = XLSX.utils.aoa_to_sheet([legerHeaders, ...legerRows]);
  wsLeger['!cols'] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 14 },
    { wch: 30 },
    ...activeSubjects.map(() => ({ wch: 18 })),
    { wch: 10 },
    { wch: 11 },
  ];
  XLSX.utils.book_append_sheet(wb, wsLeger, 'Leger Nilai');

  // 4. Sheet: Deskripsi & TP
  const descHeaders = [
    'No',
    'NISN',
    'Nama Peserta Didik',
    'Kode Mapel',
    'Mata Pelajaran',
    'Nilai Akhir',
    'TP Dikuasai (Kode)',
    'TP Perlu Bimbingan (Kode)',
    'Deskripsi Capaian Kompetensi',
    'Edit Manual',
  ];
  const descRows: Array<Array<string | number>> = [];
  state.students.forEach((student, sIdx) => {
    activeSubjects.forEach((subj) => {
      const g = student.grades[subj.id];
      const masteredCodes = subj.tps
        .filter((tp) => g?.masteredTpIds.includes(tp.id))
        .map((tp) => tp.code)
        .join(', ');
      const guidanceCodes = subj.tps
        .filter((tp) => g?.guidanceTpIds.includes(tp.id))
        .map((tp) => tp.code)
        .join(', ');

      descRows.push([
        sIdx + 1,
        student.nisn,
        student.namaLengkap,
        subj.code,
        subj.name,
        g?.score ?? '',
        masteredCodes,
        guidanceCodes,
        g?.description ?? '',
        g?.isManualDescription ? 'YA' : 'TIDAK',
      ]);
    });
  });
  const wsDesc = XLSX.utils.aoa_to_sheet([descHeaders, ...descRows]);
  wsDesc['!cols'] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 28 },
    { wch: 12 },
    { wch: 32 },
    { wch: 12 },
    { wch: 20 },
    { wch: 24 },
    { wch: 64 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDesc, 'Deskripsi & TP');

  // 5. Sheet: Kokurikuler & Ekstrakurikuler
  const extraHeaders = [
    'NISN',
    'Nama Peserta Didik',
    'Jenis',
    'Tema / Kegiatan',
    'Nama Kegiatan / Predikat',
    'Deskripsi / Keterangan',
  ];
  const extraRows: Array<Array<string>> = [];
  state.students.forEach((student) => {
    student.kokurikuler.forEach((item) => {
      extraRows.push([
        student.nisn,
        student.namaLengkap,
        'KOKURIKULER',
        item.tema,
        item.judulProjek,
        item.deskripsi,
      ]);
    });
    student.ekstrakurikuler.forEach((eks) => {
      extraRows.push([
        student.nisn,
        student.namaLengkap,
        'EKSTRA',
        eks.kegiatan,
        eks.predikat,
        eks.keterangan,
      ]);
    });
  });
  const wsExtra = XLSX.utils.aoa_to_sheet([extraHeaders, ...extraRows]);
  wsExtra['!cols'] = [
    { wch: 14 },
    { wch: 28 },
    { wch: 14 },
    { wch: 28 },
    { wch: 32 },
    { wch: 58 },
  ];
  XLSX.utils.book_append_sheet(wb, wsExtra, 'Kokurikuler & Ekskul');

  // 6. Sheet: Bank TP
  const tpHeaders = [
    'ID Mapel',
    'Kode Mapel',
    'Mata Pelajaran',
    'Mulok',
    'Aktif',
    'Kode TP',
    'Deskripsi Tujuan Pembelajaran',
  ];
  const tpRows: Array<Array<string>> = [];
  state.subjects.forEach((subj) => {
    subj.tps.forEach((tp) => {
      tpRows.push([
        subj.id,
        subj.code,
        subj.name,
        subj.isMulok ? 'YA' : 'TIDAK',
        subj.enabled !== false ? 'YA' : 'TIDAK',
        tp.code,
        tp.description,
      ]);
    });
  });
  const wsTp = XLSX.utils.aoa_to_sheet([tpHeaders, ...tpRows]);
  wsTp['!cols'] = [
    { wch: 14 },
    { wch: 12 },
    { wch: 38 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 70 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTp, 'Bank TP');

  const safeClass = (state.school.kelas || 'kelas-5')
    .replace(/[^a-z0-9]/gi, '-')
    .toLowerCase();
  const datePart = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `erapor-sd-${safeClass}-${datePart}.xlsx`);
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function findSubjectByColumnHeader(header: string, subjects: Subject[]): Subject | undefined {
  const norm = normalizeHeader(header);
  if (!norm) return undefined;

  // Direct match on code, shortName, or full name
  const direct = subjects.find(
    (s) =>
      normalizeHeader(s.name) === norm ||
      normalizeHeader(s.shortName) === norm ||
      normalizeHeader(s.code) === norm
  );
  if (direct) return direct;

  // Common Indonesian e-Rapor header aliases
  const aliasMap: Array<{ pattern: RegExp; subjectId: string }> = [
    { pattern: /agama|pai|budi pekerti/, subjectId: 'pai' },
    { pattern: /pancasila|ppkn|pkn/, subjectId: 'pancasila' },
    { pattern: /bahasa indonesia|b\.?\s*indo|bind/, subjectId: 'bindo' },
    { pattern: /matematika|mtk|mat\b/, subjectId: 'mtk' },
    { pattern: /ipas|ilmu pengetahuan alam/, subjectId: 'ipas' },
    { pattern: /pjok|penjas|olahraga/, subjectId: 'pjok' },
    { pattern: /seni|sbdp/, subjectId: 'seni' },
    { pattern: /bahasa inggris|b\.?\s*ing|bing/, subjectId: 'bing' },
    { pattern: /jawa|mulok|muatan lokal/, subjectId: 'bjawa' },
  ];

  for (const alias of aliasMap) {
    if (alias.pattern.test(norm)) {
      return subjects.find((s) => s.id === alias.subjectId);
    }
  }
  return undefined;
}

export async function importERaporExcel(
  file: File,
  currentState: ERaporState
): Promise<ERaporState> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });

  if (!wb.SheetNames || wb.SheetNames.length === 0) {
    throw new Error('File Excel kosong atau tidak memiliki lembar kerja (sheet).');
  }

  const base = createInitialEmptyState();
  const nextSchool: SchoolInfo = { ...currentState.school };

  // 1. Parse Identitas Sekolah sheet if available
  const schoolSheetName = wb.SheetNames.find((n) =>
    normalizeHeader(n).includes('identitas') || normalizeHeader(n).includes('sekolah')
  );
  if (schoolSheetName) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[schoolSheetName], {
      header: 1,
      defval: '',
    });
    for (const row of rows) {
      if (!Array.isArray(row) || row.length < 2) continue;
      const label = normalizeHeader(row[0]);
      const val = String(row[1] ?? '').trim();
      if (!label || !val) continue;
      const matched = SCHOOL_FIELD_LABELS.find(
        (f) => normalizeHeader(f.label) === label
      );
      if (matched) {
        nextSchool[matched.key] = val;
      }
    }
  }

  // 2. Parse Bank TP sheet if available
  const nextSubjects: Subject[] = (
    currentState.subjects.length > 0 ? currentState.subjects : base.subjects
  ).map((s) => ({ ...s, tps: s.tps.map((t) => ({ ...t })) }));

  const tpSheetName = wb.SheetNames.find((n) => normalizeHeader(n) === 'bank tp');
  if (tpSheetName) {
    const tpRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[tpSheetName],
      { defval: '' }
    );
    const grouped = new Map<string, TujuanPembelajaran[]>();
    tpRows.forEach((row, idx) => {
      const subjId = String(row['ID Mapel'] ?? '').trim();
      const subjCode = String(row['Kode Mapel'] ?? '').trim();
      const subjName = String(row['Mata Pelajaran'] ?? '').trim();
      const isMulokVal = normalizeHeader(row['Mulok']) === 'ya';
      const aktifRaw = normalizeHeader(row['Aktif']);
      const code = String(row['Kode TP'] ?? '').trim();
      const desc = String(row['Deskripsi Tujuan Pembelajaran'] ?? '').trim();
      if (!desc) return;
      let targetSubj =
        nextSubjects.find((s) => s.id === subjId) ||
        nextSubjects.find((s) => normalizeHeader(s.code) === normalizeHeader(subjCode)) ||
        findSubjectByColumnHeader(subjName, nextSubjects);

      if (!targetSubj && subjName) {
        targetSubj = {
          id: subjId || `mulok-imp-${nextSubjects.length + 1}`,
          code: subjCode || 'MULOK',
          name: subjName,
          shortName: subjName.replace(/^muatan lokal\s*\(/i, '').replace(/\)$/, '').trim() || subjName,
          isMulok: isMulokVal || normalizeHeader(subjName).includes('muatan lokal'),
          enabled: aktifRaw !== 'tidak',
          tps: [],
        };
        nextSubjects.push(targetSubj);
      }
      if (!targetSubj) return;
      if (aktifRaw === 'ya') targetSubj.enabled = true;
      if (aktifRaw === 'tidak') targetSubj.enabled = false;

      const list = grouped.get(targetSubj.id) ?? [];
      list.push({
        id: `${targetSubj.id}-imp-${idx + 1}`,
        code: code || `TP.${list.length + 1}`,
        description: desc,
      });
      grouped.set(targetSubj.id, list);
    });

    for (const subj of nextSubjects) {
      const importedTps = grouped.get(subj.id);
      if (importedTps && importedTps.length > 0) {
        subj.tps = importedTps;
      }
    }
  }

  // 3. Parse Data Siswa + Leger Nilai (also supports generic official Excel Leger as single sheet!)
  const studentSheetName = wb.SheetNames.find(
    (n) => normalizeHeader(n).includes('siswa')
  );
  const legerSheetName = wb.SheetNames.find(
    (n) =>
      normalizeHeader(n).includes('leger') ||
      normalizeHeader(n).includes('nilai')
  ) ?? wb.SheetNames[0];

  const studentsMap = new Map<string, Student>();
  const studentOrder: string[] = [];

  const upsertStudent = (
    namaRaw: unknown,
    nisnRaw: unknown,
    nisRaw: unknown
  ): Student | null => {
    const nama = String(namaRaw ?? '').trim();
    if (!nama || normalizeHeader(nama) === 'rata-rata kelas') return null;
    const nisn = String(nisnRaw ?? '').trim();
    const nis = String(nisRaw ?? '').trim();
    const key = (nisn ? `nisn:${nisn}` : `name:${nama.toLowerCase()}`);

    const existing =
      studentsMap.get(key) ||
      Array.from(studentsMap.values()).find(
        (st) => st.namaLengkap.toLowerCase() === nama.toLowerCase()
      );

    if (existing) {
      if (nisn && !existing.nisn) existing.nisn = nisn;
      if (nis && !existing.nis) existing.nis = nis;
      return existing;
    }

    if (studentOrder.length >= MAX_STUDENTS) return null;

    const created = createEmptyStudent(
      `std-xls-${Date.now()}-${studentOrder.length + 1}`,
      nama,
      nisn,
      nis,
      nextSubjects
    );
    studentsMap.set(key, created);
    studentOrder.push(key);
    return created;
  };

  if (studentSheetName) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[studentSheetName],
      { defval: '' }
    );
    for (const row of rows) {
      const nameVal =
        row['Nama Peserta Didik'] ?? row['Nama Lengkap'] ?? row['Nama'] ?? row['Nama Siswa'];
      const st = upsertStudent(nameVal, row['NISN'], row['NIS']);
      if (!st) continue;

      const sakit = Number(row['Sakit']);
      const izin = Number(row['Izin']);
      const alpha = Number(row['Tanpa Keterangan'] ?? row['Alpha']);
      if (!Number.isNaN(sakit) && sakit >= 0) st.ketidakhadiran.sakit = Math.round(sakit);
      if (!Number.isNaN(izin) && izin >= 0) st.ketidakhadiran.izin = Math.round(izin);
      if (!Number.isNaN(alpha) && alpha >= 0) {
        st.ketidakhadiran.tanpaKeterangan = Math.round(alpha);
      }

      const note = String(row['Catatan Wali Kelas'] ?? '').trim();
      if (note) st.catatanWaliKelas = note;
    }
  }

  if (legerSheetName) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[legerSheetName],
      { defval: '' }
    );
    for (const row of rows) {
      const nameVal =
        row['Nama Peserta Didik'] ??
        row['Nama Lengkap'] ??
        row['Nama Siswa'] ??
        row['Nama'];
      const st = upsertStudent(nameVal, row['NISN'], row['NIS']);
      if (!st) continue;

      for (const [colHeader, rawCell] of Object.entries(row)) {
        const subj = findSubjectByColumnHeader(colHeader, nextSubjects);
        if (!subj) continue;
        const rawStr = String(rawCell ?? '').trim();
        if (rawStr === '' || rawStr === '-') continue;
        const num = Number(rawStr);
        if (Number.isNaN(num)) continue;
        const clamped = Math.max(0, Math.min(100, Math.round(num)));

        let masteredTpIds: string[] = [];
        let guidanceTpIds: string[] = [];
        if (subj.tps.length > 0) {
          if (clamped >= 88) {
            masteredTpIds = subj.tps.map((t) => t.id);
          } else if (clamped >= 78) {
            masteredTpIds = subj.tps
              .slice(0, Math.max(1, subj.tps.length - 1))
              .map((t) => t.id);
            if (subj.tps.length > 1) {
              guidanceTpIds = [subj.tps[subj.tps.length - 1].id];
            }
          } else {
            const split = Math.max(1, Math.floor(subj.tps.length / 2));
            masteredTpIds = subj.tps.slice(0, split).map((t) => t.id);
            guidanceTpIds = subj.tps.slice(split).map((t) => t.id);
          }
        }

        st.grades[subj.id] = {
          score: clamped,
          masteredTpIds,
          guidanceTpIds,
          description: buildCompetencyDescription({
            studentName: st.namaLengkap,
            score: clamped,
            subject: subj,
            masteredTpIds,
            guidanceTpIds,
          }),
          isManualDescription: false,
        };
      }
    }
  }

  // 4. Parse Deskripsi & TP sheet if available
  const descSheetName = wb.SheetNames.find((n) =>
    normalizeHeader(n).includes('deskripsi')
  );
  if (descSheetName) {
    const descRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[descSheetName],
      { defval: '' }
    );
    for (const row of descRows) {
      const nameVal = row['Nama Peserta Didik'] ?? row['Nama'];
      const st = upsertStudent(nameVal, row['NISN'], '');
      if (!st) continue;
      const subj =
        nextSubjects.find(
          (s) =>
            normalizeHeader(s.code) === normalizeHeader(row['Kode Mapel'])
        ) || findSubjectByColumnHeader(String(row['Mata Pelajaran'] ?? ''), nextSubjects);
      if (!subj) continue;

      const masteredCodes = String(row['TP Dikuasai (Kode)'] ?? '')
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      const guidanceCodes = String(row['TP Perlu Bimbingan (Kode)'] ?? '')
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);

      const masteredTpIds = subj.tps
        .filter((tp) => masteredCodes.includes(tp.code.toLowerCase()))
        .map((tp) => tp.id);
      const guidanceTpIds = subj.tps
        .filter((tp) => guidanceCodes.includes(tp.code.toLowerCase()))
        .map((tp) => tp.id);

      const currentGrade = st.grades[subj.id];
      const rawScoreStr = String(row['Nilai Akhir'] ?? '').trim();
      const parsedScore =
        rawScoreStr !== '' && !Number.isNaN(Number(rawScoreStr))
          ? Math.max(0, Math.min(100, Math.round(Number(rawScoreStr))))
          : currentGrade?.score ?? null;

      const finalMastered =
        masteredTpIds.length > 0 || guidanceTpIds.length > 0
          ? masteredTpIds
          : currentGrade?.masteredTpIds ?? [];
      const finalGuidance =
        masteredTpIds.length > 0 || guidanceTpIds.length > 0
          ? guidanceTpIds
          : currentGrade?.guidanceTpIds ?? [];

      const descText = String(row['Deskripsi Capaian Kompetensi'] ?? '').trim();
      const isManual =
        normalizeHeader(row['Edit Manual']) === 'ya' ||
        (descText !== '' && finalMastered.length === 0 && finalGuidance.length === 0);

      st.grades[subj.id] = {
        score: parsedScore,
        masteredTpIds: finalMastered,
        guidanceTpIds: finalGuidance,
        description:
          descText ||
          buildCompetencyDescription({
            studentName: st.namaLengkap,
            score: parsedScore,
            subject: subj,
            masteredTpIds: finalMastered,
            guidanceTpIds: finalGuidance,
          }),
        isManualDescription: isManual,
      };
    }
  }

  // 5. Parse Kokurikuler & Ekstrakurikuler sheet if available
  const extraSheetName = wb.SheetNames.find(
    (n) =>
      normalizeHeader(n).includes('kokurikuler') ||
      normalizeHeader(n).includes('p5') ||
      normalizeHeader(n).includes('ekstra')
  );
  if (extraSheetName) {
    const extraRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[extraSheetName],
      { defval: '' }
    );
    const kokMap = new Map<string, KokurikulerItem[]>();
    const eksMap = new Map<string, EkstrakurikulerItem[]>();

    extraRows.forEach((row, idx) => {
      const nameVal = row['Nama Peserta Didik'] ?? row['Nama'];
      const st = upsertStudent(nameVal, row['NISN'], '');
      if (!st) return;

      const jenis = normalizeHeader(row['Jenis']);
      const temaOrKegiatan = String(row['Tema / Kegiatan'] ?? '').trim();
      const judulOrPredikat = String(
        row['Nama Kegiatan / Predikat'] ?? row['Judul Projek / Predikat'] ?? ''
      ).trim();
      const dimensi = String(row['Dimensi P5'] ?? '').trim();
      const ket = String(row['Deskripsi / Keterangan'] ?? '').trim();

      if (jenis === 'kokurikuler' || jenis === 'p5') {
        const list = kokMap.get(st.id) ?? [];
        list.push({
          id: `kok-xls-${idx + 1}`,
          tema: temaOrKegiatan,
          judulProjek: judulOrPredikat,
          dimensi,
          deskripsi: ket,
        });
        kokMap.set(st.id, list);
      } else if (jenis === 'ekstra') {
        const list = eksMap.get(st.id) ?? [];
        list.push({
          id: `eks-xls-${idx + 1}`,
          kegiatan: temaOrKegiatan,
          predikat: judulOrPredikat || 'Baik',
          keterangan: ket,
        });
        eksMap.set(st.id, list);
      }
    });

    for (const st of studentsMap.values()) {
      const koks = kokMap.get(st.id);
      if (koks && koks.length > 0) st.kokurikuler = koks;
      const ekss = eksMap.get(st.id);
      if (ekss && ekss.length > 0) st.ekstrakurikuler = ekss;
    }
  }

  const importedStudents = studentOrder
    .map((key) => studentsMap.get(key))
    .filter((s): s is Student => Boolean(s));

  if (importedStudents.length === 0 && !schoolSheetName && !tpSheetName) {
    throw new Error(
      'Tidak ditemukan data siswa atau leger nilai yang dikenali dalam file Excel.'
    );
  }

  return {
    school: nextSchool,
    subjects: nextSubjects,
    students: importedStudents.length > 0 ? importedStudents : currentState.students,
    updatedAt: new Date().toISOString(),
  };
}

export function exportLegerExcel(state: ERaporState): void {
  const wb = XLSX.utils.book_new();
  const activeSubjects = state.subjects.filter((s) => s.enabled !== false);

  const studentStats = state.students.map((s) => {
    const scores = activeSubjects.map((subj) => {
      const val = s.grades[subj.id]?.score;
      return typeof val === 'number' && !Number.isNaN(val) ? val : null;
    });
    const valid = scores.filter((v): v is number => v !== null);
    const sum = valid.reduce((acc, n) => acc + n, 0);
    const avg = computeStudentAverage(s, activeSubjects);
    return { student: s, scores, sum, avg, validCount: valid.length };
  });

  // Compute ranks (ties share same rank)
  const rankedAverages = [...studentStats]
    .filter((item) => item.validCount > 0)
    .sort((a, b) => b.avg - a.avg || b.sum - a.sum);

  const rankMap = new Map<string, number>();
  let currentRank = 0;
  let lastAvg = -1;
  let lastSum = -1;
  rankedAverages.forEach((item, idx) => {
    if (item.avg !== lastAvg || item.sum !== lastSum) {
      currentRank = idx + 1;
      lastAvg = item.avg;
      lastSum = item.sum;
    }
    rankMap.set(item.student.id, currentRank);
  });

  const headers = [
    'No',
    'NIS',
    'NISN',
    'Nama Peserta Didik',
    ...activeSubjects.map((subj) => subj.shortName || subj.code),
    'Jumlah',
    'Rata-Rata',
    'Peringkat',
    'Sakit',
    'Izin',
    'Tanpa Ket.',
    'Ekstrakurikuler',
  ];

  const rows: Array<Array<string | number>> = studentStats.map((item, idx) => [
    idx + 1,
    item.student.nis,
    item.student.nisn,
    item.student.namaLengkap,
    ...item.scores.map((v) => (v !== null ? v : '')),
    item.validCount > 0 ? item.sum : '',
    item.avg > 0 ? Number(item.avg.toFixed(1)) : '',
    rankMap.get(item.student.id) ?? '',
    item.student.ketidakhadiran?.sakit ?? 0,
    item.student.ketidakhadiran?.izin ?? 0,
    item.student.ketidakhadiran?.tanpaKeterangan ?? 0,
    item.student.ekstrakurikuler
      .map((e) => `${e.kegiatan} (${e.predikat})`)
      .join('; '),
  ]);

  // Footer summary rows
  const subjectAverages = activeSubjects.map((subj) => {
    const vals = studentStats
      .map((item) => item.student.grades[subj.id]?.score)
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    if (vals.length === 0) return '';
    return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
  });
  const subjectMax = activeSubjects.map((subj) => {
    const vals = studentStats
      .map((item) => item.student.grades[subj.id]?.score)
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    return vals.length > 0 ? Math.max(...vals) : '';
  });
  const subjectMin = activeSubjects.map((subj) => {
    const vals = studentStats
      .map((item) => item.student.grades[subj.id]?.score)
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    return vals.length > 0 ? Math.min(...vals) : '';
  });

  const allValidAvgs = studentStats.filter((x) => x.avg > 0).map((x) => x.avg);
  const overallClassAvg =
    allValidAvgs.length > 0
      ? Number(
          (
            allValidAvgs.reduce((a, b) => a + b, 0) / allValidAvgs.length
          ).toFixed(1)
        )
      : '';

  const sheetData: Array<Array<string | number>> = [
    [`LEGER NILAI PESERTA DIDIK — ${state.school.namaSekolah.toUpperCase()}`],
    [
      `Kelas ${state.school.kelas} · Fase ${state.school.fase} · Semester ${state.school.semester} · Tahun Pelajaran ${state.school.tahunPelajaran}`,
    ],
    [],
    headers,
    ...rows,
    ['', '', '', 'Rata-Rata Kelas', ...subjectAverages, '', overallClassAvg, '', '', '', '', ''],
    ['', '', '', 'Nilai Tertinggi', ...subjectMax, '', '', '', '', '', '', ''],
    ['', '', '', 'Nilai Terendah', ...subjectMin, '', '', '', '', '', '', ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 13 },
    { wch: 28 },
    ...activeSubjects.map(() => ({ wch: 13 })),
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 7 },
    { wch: 7 },
    { wch: 11 },
    { wch: 28 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Leger Kelas');
  const safeClass = (state.school.kelas || 'SD').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeYear = (state.school.tahunPelajaran || '2025_2026').replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );
  XLSX.writeFile(wb, `Leger_Nilai_Kelas_${safeClass}_${safeYear}.xlsx`);
}

