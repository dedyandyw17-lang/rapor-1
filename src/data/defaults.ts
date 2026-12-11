import type {
  ERaporState,
  KokurikulerTemplate,
  SchoolInfo,
  Student,
  Subject,
} from '../types/erapor';
import { buildCompetencyDescription } from '../utils/description';

export const DEFAULT_KOKURIKULER_TEMPLATES: KokurikulerTemplate[] = [
  {
    id: 'kok-tpl-1',
    tema: 'Gaya Hidup Berkelanjutan',
    namaKegiatan: 'Bank Sampah Cilik & Kompos Sekolah',
    deskripsiTemplate:
      'Ananda {nama} menunjukkan keterlibatan aktif dalam kegiatan pengelolaan sampah sekolah dan mampu bekerja sama dengan baik dalam kelompok.',
  },
  {
    id: 'kok-tpl-2',
    tema: 'Kearifan Lokal',
    namaKegiatan: 'Mengenal Ragam Budaya dan Kuliner Nusantara',
    deskripsiTemplate:
      'Ananda {nama} mampu mengeksplorasi tradisi daerah dengan penuh rasa ingin tahu dan menyajikan karya pameran kelas secara percaya diri.',
  },
  {
    id: 'kok-tpl-3',
    tema: 'Gerakan Tujuh Kebiasaan Anak Indonesia Hebat',
    namaKegiatan: 'Pembiasaan Karakter, Literasi Pagi, dan Kepedulian Sosial',
    deskripsiTemplate:
      'Ananda {nama} membiasakan perilaku disiplin, gemar membaca setiap pagi, serta menunjukkan sikap santun dan peduli terhadap teman di lingkungan sekolah.',
  },
  {
    id: 'kok-tpl-4',
    tema: 'Kewirausahaan & Kemandirian',
    namaKegiatan: 'Market Day dan Pengolahan Produk Kreatif Siswa',
    deskripsiTemplate:
      'Ananda {nama} menunjukkan kreativitas dalam merancang karya sederhana, berlatih berkomunikasi santun, serta bertanggung jawab bersama tim.',
  },
  {
    id: 'kok-tpl-5',
    tema: 'Literasi & Numerasi Kontekstual',
    namaKegiatan: 'Pojok Baca Kelas dan Eksplorasi Sains Sederhana',
    deskripsiTemplate:
      'Ananda {nama} antusias membaca buku pengayaan dan mampu mengaitkan pengamatan sederhana dengan pengetahuan sehari-hari secara runtut.',
  },
];

export const MAX_STUDENTS = 50;

export const DEFAULT_SCHOOL: SchoolInfo = {
  namaSekolah: 'SD Negeri 01 Harapan Nusantara',
  npsn: '20245108',
  alamat: 'Jl. Merdeka Pendidikan No. 45, Kec. Sukamaju, Kota Bandung',
  kepalaSekolah: 'Drs. Hendra Wijaya, M.Pd.',
  nipKepalaSekolah: '19680514 199303 1 006',
  waliKelas: 'Siti Aminah, S.Pd., Gr.',
  nipWaliKelas: '19891122 201902 2 004',
  kelas: 'V (Lima)',
  fase: 'C',
  semester: '1 (Ganjil)',
  tahunPelajaran: '2025/2026',
  tempatTanggalRapor: 'Bandung, 19 Desember 2025',
};

export const DEFAULT_SUBJECTS: Subject[] = [
  {
    id: 'pai',
    code: 'PAI',
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    shortName: 'PAI & BP',
    tps: [
      {
        id: 'pai-1',
        code: 'TP.1',
        description: 'membaca dan memahami makna Q.S. Al-Ma’un serta menerapkannya dalam kepedulian sosial',
      },
      {
        id: 'pai-2',
        code: 'TP.2',
        description: 'mengenal dan meneladani Asmaulhusna (Al-Qawiyyu, Al-Qayyum, Al-Muhyi, Al-Mumit, Al-Ba’its)',
      },
      {
        id: 'pai-3',
        code: 'TP.3',
        description: 'menunjukkan sikap saling menghormati, amanah, dan peduli terhadap anak yatim serta sesama',
      },
      {
        id: 'pai-4',
        code: 'TP.4',
        description: 'memahami ketentuan zakat, infak, sedekah, dan hadiah sebagai wujud ketaatan',
      },
    ],
  },
  {
    id: 'pancasila',
    code: 'PPKn',
    name: 'Pendidikan Pancasila',
    shortName: 'Pend. Pancasila',
    tps: [
      {
        id: 'pnc-1',
        code: 'TP.1',
        description: 'memahami kronologi sejarah kelahiran Pancasila dan meneladani sikap para perumus Pancasila',
      },
      {
        id: 'pnc-2',
        code: 'TP.2',
        description: 'menerapkan nilai-nilai Pancasila sebagai dasar negara dan pandangan hidup dalam kehidupan sehari-hari',
      },
      {
        id: 'pnc-3',
        code: 'TP.3',
        description: 'mengidentifikasi bentuk norma, hak, dan kewajiban sebagai anggota keluarga, warga sekolah, dan masyarakat',
      },
      {
        id: 'pnc-4',
        code: 'TP.4',
        description: 'mempraktikkan musyawarah untuk mencapai mufakat dalam kegiatan bersama di kelas',
      },
    ],
  },
  {
    id: 'bindo',
    code: 'B.IND',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    tps: [
      {
        id: 'bin-1',
        code: 'TP.1',
        description: 'mengidentifikasi ide pokok, informasi tersurat, dan kosakata baru dalam teks informasional maupun fiksi',
      },
      {
        id: 'bin-2',
        code: 'TP.2',
        description: 'memahami unsur intrinsik cerita dan penggunaan majas metafora, personifikasi, serta hiperbola',
      },
      {
        id: 'bin-3',
        code: 'TP.3',
        description: 'menulis teks prosedur dan teks deskripsi sederhana dengan struktur kalimat serta ejaan yang tepat',
      },
      {
        id: 'bin-4',
        code: 'TP.4',
        description: 'menyampaikan pendapat dan hasil pengamatan secara lisan dengan santun dan percaya diri',
      },
    ],
  },
  {
    id: 'mtk',
    code: 'MTK',
    name: 'Matematika',
    shortName: 'Matematika',
    tps: [
      {
        id: 'mtk-1',
        code: 'TP.1',
        description: 'membaca, menulis, membandingkan, dan mengurutkan bilangan cacah sampai 100.000',
      },
      {
        id: 'mtk-2',
        code: 'TP.2',
        description: 'menentukan KPK dan FPB serta menyelesaikan masalah kontekstual yang berkaitan dengan kehidupan sehari-hari',
      },
      {
        id: 'mtk-3',
        code: 'TP.3',
        description: 'melakukan operasi penjumlahan, pengurangan, perkalian, dan pembagian bilangan pecahan',
      },
      {
        id: 'mtk-4',
        code: 'TP.4',
        description: 'menghitung keliling dan luas bangun datar gabungan (persegi, persegi panjang, dan segitiga)',
      },
    ],
  },
  {
    id: 'ipas',
    code: 'IPAS',
    name: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    shortName: 'IPAS',
    tps: [
      {
        id: 'ips-1',
        code: 'TP.1',
        description: 'menjelaskan sifat-sifat cahaya dan bunyi serta keterkaitannya dengan sistem indra manusia',
      },
      {
        id: 'ips-2',
        code: 'TP.2',
        description: 'menganalisis hubungan antarmakhluk hidup dalam jaring-jaring makanan pada suatu ekosistem',
      },
      {
        id: 'ips-3',
        code: 'TP.3',
        description: 'memahami sifat magnet, pemanfaatan energi listrik sederhana, dan teknologi ramah lingkungan',
      },
      {
        id: 'ips-4',
        code: 'TP.4',
        description: 'mengidentifikasi kondisi geografis Indonesia dan keanekaragaman sumber daya alam di daerahnya',
      },
    ],
  },
  {
    id: 'pjok',
    code: 'PJOK',
    name: 'Pendidikan Jasmani Olahraga dan Kesehatan (PJOK)',
    shortName: 'PJOK',
    tps: [
      {
        id: 'pjk-1',
        code: 'TP.1',
        description: 'mempraktikkan kombinasi pola gerak dasar lokomotor, nonlokomotor, dan manipulatif dalam permainan bola besar dan bola kecil',
      },
      {
        id: 'pjk-2',
        code: 'TP.2',
        description: 'melakukan aktivitas kebugaran jasmani untuk meningkatkan daya tahan dan kelenturan tubuh',
      },
      {
        id: 'pjk-3',
        code: 'TP.3',
        description: 'menerapkan gerak dasar senam lantai dengan keseimbangan dan koordinasi yang baik',
      },
      {
        id: 'pjk-4',
        code: 'TP.4',
        description: 'memahami cara menjaga kebersihan alat reproduksi dan bahaya merokok serta minuman keras',
      },
    ],
  },
  {
    id: 'seni',
    code: 'SENI',
    name: 'Seni Rupa',
    shortName: 'Seni Rupa',
    tps: [
      {
        id: 'snr-1',
        code: 'TP.1',
        description: 'mengenal dan menerapkan unsur serta prinsip seni rupa (ritme, keseimbangan, dan pola) dalam karya dua dimensi',
      },
      {
        id: 'snr-2',
        code: 'TP.2',
        description: 'membuat karya ikatan dan simpul sederhana serta anyaman menggunakan bahan alam atau buatan',
      },
      {
        id: 'snr-3',
        code: 'TP.3',
        description: 'merancang dan menciptakan makrame atau karya kerajinan fungsional dengan rapi dan kreatif',
      },
    ],
  },
  {
    id: 'bing',
    code: 'B.ING',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    tps: [
      {
        id: 'big-1',
        code: 'TP.1',
        description: 'mengidentifikasi dan menyebutkan kosakata tentang rasa makanan, minuman, serta harga dalam kalimat sederhana',
      },
      {
        id: 'big-2',
        code: 'TP.2',
        description: 'memahami ungkapan tentang bagian tubuh manusia dan keluhan kesehatan umum',
      },
      {
        id: 'big-3',
        code: 'TP.3',
        description: 'menggunakan kata sifat (adjectives) untuk mendeskripsikan benda, orang, dan hewan secara lisan maupun tulis',
      },
    ],
  },
  {
    id: 'bjawa',
    code: 'B.JAWA',
    name: 'Muatan Lokal (Bahasa Jawa)',
    shortName: 'Bahasa Jawa',
    isMulok: true,
    enabled: true,
    tps: [
      {
        id: 'bjw-1',
        code: 'TP.1',
        description: 'memahami isi teks cerita wayang Pandawa dan mengidentifikasi nilai budi pekerti di dalamnya',
      },
      {
        id: 'bjw-2',
        code: 'TP.2',
        description: 'menggunakan unggah-ungguh basa (ngoko dan krama) dalam percakapan sehari-hari dengan orang yang lebih tua',
      },
      {
        id: 'bjw-3',
        code: 'TP.3',
        description: 'membaca dan menulis kalimat sederhana menggunakan aksara Jawa (nglegena dan sandhangan swara)',
      },
    ],
  },
  {
    id: 'mulok-btq',
    code: 'BTQ',
    name: 'Muatan Lokal (Baca Tulis Al-Qur’an)',
    shortName: 'BTQ',
    isMulok: true,
    enabled: false,
    tps: [
      {
        id: 'btq-1',
        code: 'TP.1',
        description: 'membaca ayat-ayat pendek Al-Qur’an dengan makharijul huruf dan hukum tajwid (nun sukun/tanwin) yang tepat',
      },
      {
        id: 'btq-2',
        code: 'TP.2',
        description: 'menulis huruf hijaiyah sambung dan ayat Al-Qur’an pilihan secara rapi sesuai kaidah khat sederhana',
      },
      {
        id: 'btq-3',
        code: 'TP.3',
        description: 'menghafal surah-surah pendek Juz 30 dengan lancar dan tartil',
      },
    ],
  },
  {
    id: 'mulok-plh',
    code: 'PLH',
    name: 'Muatan Lokal (Pendidikan Lingkungan Hidup)',
    shortName: 'PLH',
    isMulok: true,
    enabled: false,
    tps: [
      {
        id: 'plh-1',
        code: 'TP.1',
        description: 'mengidentifikasi jenis sampah organik, anorganik, dan B3 serta mempraktikkan pemilahan sampah di sekolah',
      },
      {
        id: 'plh-2',
        code: 'TP.2',
        description: 'menerapkan kebiasaan hemat air, hemat energi listrik, dan penghijauan di lingkungan sekolah maupun rumah',
      },
      {
        id: 'plh-3',
        code: 'TP.3',
        description: 'membuat produk daur ulang atau kompos sederhana dari bahan ramah lingkungan secara kreatif',
      },
    ],
  },
  {
    id: 'mulok-batik',
    code: 'BATIK',
    name: 'Muatan Lokal (Batik & Kerajinan Daerah)',
    shortName: 'Batik & Prakarya',
    isMulok: true,
    enabled: false,
    tps: [
      {
        id: 'btk-1',
        code: 'TP.1',
        description: 'mengenal ragam motif batik khas daerah beserta makna filosofis dan alat bahan membatik',
      },
      {
        id: 'btk-2',
        code: 'TP.2',
        description: 'merancang pola motif batik sederhana pada media kertas maupun kain dengan proporsi seimbang',
      },
      {
        id: 'btk-3',
        code: 'TP.3',
        description: 'mempraktikkan teknik pewarnaan atau kerajinan khas daerah dengan rapi, teliti, dan menjaga kebersihan kerja',
      },
    ],
  },
];

export function createEmptyStudent(
  id: string,
  namaLengkap: string,
  nisn: string,
  nis: string,
  subjects: Subject[]
): Student {
  const grades: Student['grades'] = {};
  for (const subject of subjects) {
    grades[subject.id] = {
      score: null,
      masteredTpIds: [],
      guidanceTpIds: [],
      description: '',
      isManualDescription: false,
    };
  }

  return {
    id,
    namaLengkap,
    nisn,
    nis,
    grades,
    kokurikuler: [
      {
        id: 'p5-1',
        tema: 'Gaya Hidup Berkelanjutan',
        judulProjek: 'Sampahku Tanggung Jawabku: Mengolah Limbah Sekolah',
        dimensi: 'Beriman & Bertakwa, Gotong Royong, Kreatif',
        deskripsi:
          'Ananda aktif berpartisipasi dalam memilah sampah organik dan anorganik serta mampu bekerja sama membuat karya daur ulang secara kreatif.',
      },
    ],
    ekstrakurikuler: [
      {
        id: 'eks-1',
        kegiatan: 'Pramuka',
        predikat: 'Baik',
        keterangan: 'Aktif mengikuti latihan rutin, disiplin, dan terampil dalam kegiatan baris-berbaris serta simpul tali.',
      },
    ],
    ketidakhadiran: {
      sakit: 0,
      izin: 0,
      tanpaKeterangan: 0,
    },
    catatanWaliKelas:
      'Pertahankan semangat belajar, sikap santun, dan kerja sama yang baik bersama teman di kelas.',
  };
}

export function createInitialEmptyState(): ERaporState {
  return {
    school: { ...DEFAULT_SCHOOL },
    subjects: DEFAULT_SUBJECTS.map((s) => ({
      ...s,
      tps: s.tps.map((tp) => ({ ...tp })),
    })),
    students: [],
    kokurikulerTemplates: DEFAULT_KOKURIKULER_TEMPLATES.map((t) => ({ ...t })),
    updatedAt: new Date().toISOString(),
  };
}

const SAMPLE_STUDENTS_SPEC: Array<{
  nama: string;
  nisn: string;
  nis: string;
  scores: Record<string, number>;
  sakit: number;
  izin: number;
  alpha: number;
  ekstra: Array<{ kegiatan: string; predikat: string; keterangan: string }>;
  catatan: string;
}> = [
  {
    nama: 'Ahmad Fauzan Pratama',
    nisn: '0145829101',
    nis: '212201001',
    scores: { pai: 92, pancasila: 89, bindo: 88, mtk: 91, ipas: 90, pjok: 87, seni: 85, bing: 86, bjawa: 84 },
    sakit: 1,
    izin: 0,
    alpha: 0,
    ekstra: [
      { kegiatan: 'Pramuka', predikat: 'Sangat Baik', keterangan: 'Menunjukkan jiwa kepemimpinan dan kedisiplinan tinggi sebagai pemimpin regu.' },
      { kegiatan: 'Futsal', predikat: 'Baik', keterangan: 'Menguasai teknik dasar menggiring bola dan bermain sportif dalam tim.' },
    ],
    catatan: 'Ananda menunjukkan prestasi akademik dan non-akademik yang sangat baik. Terus kembangkan ketelitian dan rasa ingin tahu.',
  },
  {
    nama: 'Aisyah Putri Rahmawati',
    nisn: '0145829102',
    nis: '212201002',
    scores: { pai: 94, pancasila: 93, bindo: 95, mtk: 87, ipas: 91, pjok: 86, seni: 92, bing: 90, bjawa: 89 },
    sakit: 0,
    izin: 1,
    alpha: 0,
    ekstra: [
      { kegiatan: 'Pramuka', predikat: 'Sangat Baik', keterangan: 'Sangat aktif, kreatif, dan selalu membantu anggota regu lainnya.' },
      { kegiatan: 'Seni Tari', predikat: 'Sangat Baik', keterangan: 'Luwes dan hafal gerakan tari tradisional daerah dengan penuh penghayatan.' },
    ],
    catatan: 'Ananda sangat rajin, rapi dalam mengerjakan tugas, dan menjadi teladan positif bagi teman-temannya.',
  },
  {
    nama: 'Bagas Adi Nugroho',
    nisn: '0145829103',
    nis: '212201003',
    scores: { pai: 82, pancasila: 80, bindo: 78, mtk: 74, ipas: 79, pjok: 91, seni: 83, bing: 75, bjawa: 77 },
    sakit: 2,
    izin: 1,
    alpha: 0,
    ekstra: [
      { kegiatan: 'Pramuka', predikat: 'Baik', keterangan: 'Mengikuti kegiatan kepramukaan dengan semangat dan penuh keceriaan.' },
      { kegiatan: 'Pencak Silat', predikat: 'Sangat Baik', keterangan: 'Menguasai jurus dasar dan menunjukkan sikap percaya diri serta sportivitas.' },
    ],
    catatan: 'Ananda memiliki bakat menonjol di bidang olahraga. Tingkatkan latihan berhitung pecahan dan membaca pemahaman agar hasil belajar makin optimal.',
  },
  {
    nama: 'Citra Kirana Dewi',
    nisn: '0145829104',
    nis: '212201004',
    scores: { pai: 88, pancasila: 90, bindo: 91, mtk: 84, ipas: 87, pjok: 84, seni: 94, bing: 88, bjawa: 86 },
    sakit: 1,
    izin: 0,
    alpha: 0,
    ekstra: [
      { kegiatan: 'Pramuka', predikat: 'Baik', keterangan: 'Terampil dalam kegiatan tali-temali dan kerja sama kelompok.' },
      { kegiatan: 'Paduan Suara', predikat: 'Sangat Baik', keterangan: 'Memiliki artikulasi vokal yang jernih dan mampu bernyanyi sesuai tempo.' },
    ],
    catatan: 'Kreativitas ananda dalam seni rupa dan bahasa sangat membanggakan. Pertahankan ketekunan dalam belajar.',
  },
  {
    nama: 'Dimas Arya Saputra',
    nisn: '0145829105',
    nis: '212201005',
    scores: { pai: 85, pancasila: 84, bindo: 81, mtk: 89, ipas: 88, pjok: 88, seni: 80, bing: 83, bjawa: 79 },
    sakit: 0,
    izin: 2,
    alpha: 0,
    ekstra: [
      { kegiatan: 'Pramuka', predikat: 'Baik', keterangan: 'Disiplin dan bertanggung jawab dalam menyelesaikan tugas regu.' },
      { kegiatan: 'Robotik / Sains Club', predikat: 'Sangat Baik', keterangan: 'Antusias merangkai percobaan listrik sederhana dan pemecahan masalah.' },
    ],
    catatan: 'Kemampuan logika dan sains ananda berkembang pesat. Perbanyak membaca teks bacaan dan penggunaan bahasa daerah.',
  },
  {
    nama: 'Nadia Salsabila Zahra',
    nisn: '0145829106',
    nis: '212201006',
    scores: { pai: 90, pancasila: 88, bindo: 89, mtk: 85, ipas: 86, pjok: 85, seni: 89, bing: 91, bjawa: 87 },
    sakit: 0,
    izin: 0,
    alpha: 0,
    ekstra: [
      { kegiatan: 'Pramuka', predikat: 'Sangat Baik', keterangan: 'Hadir tepat waktu dan aktif dalam setiap kegiatan perkemahan sabtu.' },
      { kegiatan: 'English Club', predikat: 'Sangat Baik', keterangan: 'Berani berbicara menggunakan kosakata Bahasa Inggris dengan pelafalan tepat.' },
    ],
    catatan: 'Kehadiran sempurna dan sikap santun ananda patut diapresiasi. Terus tingkatkan prestasi di semester berikutnya.',
  },
];

export function createDummyDataState(): ERaporState {
  const subjects = DEFAULT_SUBJECTS.map((s) => ({
    ...s,
    tps: s.tps.map((tp) => ({ ...tp })),
  }));

  const students: Student[] = SAMPLE_STUDENTS_SPEC.map((spec, idx) => {
    const grades: Student['grades'] = {};

    for (const subject of subjects) {
      const score = spec.scores[subject.id] ?? 82;
      const tps = subject.tps;
      let masteredTpIds: string[] = [];
      let guidanceTpIds: string[] = [];

      if (score >= 88) {
        masteredTpIds = tps.map((t) => t.id);
        guidanceTpIds = [];
      } else if (score >= 80) {
        masteredTpIds = tps.slice(0, Math.max(1, tps.length - 1)).map((t) => t.id);
        guidanceTpIds = tps.length > 1 ? [tps[tps.length - 1].id] : [];
      } else {
        const splitIdx = Math.max(1, Math.floor(tps.length / 2));
        masteredTpIds = tps.slice(0, splitIdx).map((t) => t.id);
        guidanceTpIds = tps.slice(splitIdx).map((t) => t.id);
      }

      const description = buildCompetencyDescription({
        studentName: spec.nama,
        score,
        subject,
        masteredTpIds,
        guidanceTpIds,
      });

      grades[subject.id] = {
        score,
        masteredTpIds,
        guidanceTpIds,
        description,
        isManualDescription: false,
      };
    }

    return {
      id: `std-${idx + 1}`,
      namaLengkap: spec.nama,
      nisn: spec.nisn,
      nis: spec.nis,
      grades,
      kokurikuler: [
        {
          id: `p5-${idx + 1}-1`,
          templateId: 'kok-tpl-1',
          tema: 'Gaya Hidup Berkelanjutan',
          judulProjek: 'Bank Sampah Cilik & Kompos Sekolah',
          dimensi: '',
          deskripsi: `Ananda ${spec.nama.split(' ')[0]} menunjukkan keterlibatan aktif dalam kegiatan pengelolaan sampah sekolah dan mampu bekerja sama dengan baik dalam kelompok.`,
        },
        {
          id: `p5-${idx + 1}-2`,
          templateId: 'kok-tpl-2',
          tema: 'Kearifan Lokal',
          judulProjek: 'Mengenal Ragam Budaya dan Kuliner Nusantara',
          dimensi: '',
          deskripsi: `Ananda ${spec.nama.split(' ')[0]} mampu mengeksplorasi tradisi daerah dengan penuh rasa ingin tahu dan menyajikan karya pameran kelas secara percaya diri.`,
        },
      ],
      ekstrakurikuler: spec.ekstra.map((e, eIdx) => ({
        id: `eks-${idx + 1}-${eIdx + 1}`,
        ...e,
      })),
      ketidakhadiran: {
        sakit: spec.sakit,
        izin: spec.izin,
        tanpaKeterangan: spec.alpha,
      },
      catatanWaliKelas: spec.catatan,
    };
  });

  return {
    school: { ...DEFAULT_SCHOOL },
    subjects,
    students,
    kokurikulerTemplates: DEFAULT_KOKURIKULER_TEMPLATES.map((t) => ({ ...t })),
    updatedAt: new Date().toISOString(),
  };
}
