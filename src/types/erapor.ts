export interface SchoolInfo {
  namaSekolah: string;
  npsn: string;
  alamat: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  waliKelas: string;
  nipWaliKelas: string;
  kelas: string;
  fase: string;
  semester: string;
  tahunPelajaran: string;
  tempatTanggalRapor: string;
}

export interface TujuanPembelajaran {
  id: string;
  code: string;
  description: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  shortName: string;
  isMulok?: boolean;
  enabled?: boolean;
  tps: TujuanPembelajaran[];
}

export interface StudentSubjectGrade {
  score: number | null;
  masteredTpIds: string[];
  guidanceTpIds: string[];
  description: string;
  isManualDescription: boolean;
}

export interface KokurikulerTemplate {
  id: string;
  tema: string;
  namaKegiatan: string;
  deskripsiTemplate: string;
}

export interface KokurikulerItem {
  id: string;
  templateId?: string;
  tema: string;
  judulProjek: string;
  dimensi: string;
  deskripsi: string;
}

export interface EkstrakurikulerItem {
  id: string;
  kegiatan: string;
  predikat: string;
  keterangan: string;
}

export interface Ketidakhadiran {
  sakit: number;
  izin: number;
  tanpaKeterangan: number;
}

export interface Student {
  id: string;
  namaLengkap: string;
  nisn: string;
  nis: string;
  grades: Record<string, StudentSubjectGrade>;
  kokurikuler: KokurikulerItem[];
  ekstrakurikuler: EkstrakurikulerItem[];
  ketidakhadiran: Ketidakhadiran;
  catatanWaliKelas: string;
}

export interface ERaporState {
  school: SchoolInfo;
  subjects: Subject[];
  students: Student[];
  kokurikulerTemplates?: KokurikulerTemplate[];
  updatedAt: string;
}

export type ActiveTab =
  | 'dashboard'
  | 'sekolah'
  | 'siswa'
  | 'nilai'
  | 'kokurikuler'
  | 'tp'
  | 'leger'
  | 'rapor';
