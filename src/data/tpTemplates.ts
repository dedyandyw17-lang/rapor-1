import type { Student, Subject, TujuanPembelajaran } from '../types/erapor';
import { buildCompetencyDescription } from '../utils/description';

export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type FaseCode = 'A' | 'B' | 'C';

export function getFaseForGradeLevel(grade: GradeLevel): FaseCode {
  if (grade <= 2) return 'A';
  if (grade <= 4) return 'B';
  return 'C';
}

export function getDefaultKelasLabelForFase(fase: string): string {
  if (fase === 'A') return 'I (Satu)';
  if (fase === 'B') return 'IV (Empat)';
  return 'V (Lima)';
}

export function detectExplicitGradeFromKelas(kelas: string): GradeLevel | null {
  const norm = (kelas || '').trim().toLowerCase();
  if (!norm) return null;

  if (/\b6\b|^vi\b|\benam\b/.test(norm) || /\b6[a-z]\b|\bvi[a-z-]\b/.test(norm)) return 6;
  if (/\b5\b|^v\b|\blima\b/.test(norm) || /\b5[a-z]\b|\bv[a-z-]\b/.test(norm)) return 5;
  if (/\b4\b|^iv\b|\bempat\b/.test(norm) || /\b4[a-z]\b|\biv[a-z-]\b/.test(norm)) return 4;
  if (/\b3\b|^iii\b|\btiga\b/.test(norm) || /\b3[a-z]\b|\biii[a-z-]\b/.test(norm)) return 3;
  if (/\b2\b|^ii\b|\bdua\b/.test(norm) || /\b2[a-z]\b|\bii[a-z-]\b/.test(norm)) return 2;
  if (/\b1\b|^i\b|\bsatu\b/.test(norm) || /\b1[a-z]\b|\bi[a-z-]\b/.test(norm)) return 1;
  return null;
}

export function detectGradeLevelFromKelas(
  kelas: string,
  fase: string
): GradeLevel {
  const explicit = detectExplicitGradeFromKelas(kelas);
  if (explicit) return explicit;
  if (fase === 'A') return 1;
  if (fase === 'B') return 4;
  return 5;
}

const TP_BY_GRADE: Record<GradeLevel, Record<string, string[]>> = {
  1: {
    pai: [
      'mengenal huruf hijaiyah bersambung sederhana serta melafalkan Q.S. Al-Fatihah dengan benar',
      'memahami rukun iman dan rukun Islam serta membiasakan membaca basmalah sebelum beraktivitas',
      'menunjukkan sikap jujur, santun, dan menyayangi sesama sesuai teladan Nabi Muhammad SAW',
      'mempraktikkan tata cara bersuci (wudhu) dan doa sehari-hari dengan tertib',
    ],
    pancasila: [
      'mengenal simbol-simbol sila Pancasila pada lambang negara Garuda Pancasila',
      'mengidentifikasi dan mematuhi aturan sederhana di lingkungan keluarga dan sekolah',
      'menunjukkan sikap rukun, berbagi, dan menghargai perbedaan teman di kelas',
      'mengenal identitas diri, anggota keluarga, dan lingkungan tempat tinggalnya',
    ],
    bindo: [
      'mengenal huruf vokal dan konsonan serta membaca suku kata dan kata sederhana dengan lafal jelas',
      'menyimak cerita bergambar sederhana dan menceritakan kembali isi pokoknya secara lisan',
      'menulis huruf, nama diri, dan kalimat sederhana dengan posisi duduk dan cara memegang pensil yang tepat',
      'menggunakan ungkapan santun (tolong, maaf, terima kasih) dalam percakapan sehari-hari',
    ],
    mtk: [
      'membilang, membaca, dan menulis lambang bilangan cacah sampai dengan 20 serta membandingkan banyak benda',
      'melakukan penjumlahan dan pengurangan bilangan cacah sampai dengan 20 menggunakan benda konkret',
      'mengenal bangun datar sederhana (segitiga, segiempat, lingkaran) serta pola gambar berulang',
      'membandingkan panjang, berat, dan durasi waktu secara tidak baku dalam kehidupan sehari-hari',
    ],
    ipas: [
      'mengenal bagian-bagian tubuh manusia, panca indra, dan cara merawat kebersihan diri',
      'mengidentifikasi anggota keluarga, peran masing-masing, serta benda hidup dan tak hidup di sekitar',
      'mengamati perubahan cuaca sehari-hari serta menjaga kebersihan lingkungan rumah dan kelas',
    ],
    pjok: [
      'mempraktikkan gerak dasar lokomotor (berjalan, berlari, melompat) dengan koordinasi tubuh yang baik',
      'melakukan gerak dasar nonlokomotor (membungkuk, mengayun, memutar) dalam permainan sederhana',
      'memahami cara menjaga kebersihan kuku, gigi, pakaian, dan lingkungan sekitar',
    ],
    seni: [
      'mengenal unsur garis, titik, bidang, dan warna dasar dalam menggambar ekspresif',
      'membuat karya kolase atau melipat kertas sederhana dari bahan sekitar dengan rapi',
      'mengekspresikan pengalaman sehari-hari melalui gambar dan bentuk sederhana',
    ],
    bing: [
      'memahami dan merespons salam sapaan sederhana (hello, good morning, goodbye) dengan santun',
      'menyebutkan kosakata angka 1–10, warna dasar, dan benda di dalam kelas dalam Bahasa Inggris',
      'memperkenalkan nama diri menggunakan kalimat sederhana ("My name is ...")',
    ],
    bjawa: [
      'mengenal kosakata dasar anggota tubuh dan nama anggota keluarga dalam bahasa Jawa ngoko dan krama',
      'menyimak dan menirukan tembang dolanan sederhana dengan gembira',
      'membiasakan penggunaan sapaan santun ("nyuwun sewu", "matur nuwun") kepada guru dan orang tua',
    ],
    'mulok-btq': [
      'mengenal dan melafalkan huruf hijaiyah tunggal berharakat fathah, kasrah, dan dammah dengan benar',
      'menulis dan menebalkan huruf hijaiyah dasar secara rapi dari arah kanan ke kiri',
      'menghafal Q.S. Al-Fatihah dan Q.S. An-Nas dengan lancar',
    ],
    'mulok-plh': [
      'mengenal benda-benda di lingkungan sekolah dan membiasakan membuang sampah pada tempatnya',
      'mempraktikkan kebiasaan mencuci tangan, menyiram tanaman, dan merawat kebersihan kelas',
      'membedakan lingkungan bersih dan lingkungan kotor melalui pengamatan langsung',
    ],
    'mulok-batik': [
      'mengenal titik, garis, dan bentuk motif sederhana yang terdapat pada kain batik daerah',
      'mewarnai pola motif batik sederhana secara rapi dan sabar',
      'mengenal alat sederhana untuk membuat karya kerajinan kertas dan pewarnaan',
    ],
  },
  2: {
    pai: [
      'membaca dan memahami pesan pokok Q.S. An-Nas dan Q.S. Al-Falaq dengan tartil',
      'mengenal Asmaulhusna (Al-Hafiz, Al-Wali, Al-Alim, Al-Khabir) serta menerapkannya dalam perilaku',
      'memahami tata cara shalat fardu beserta bacaan dan gerakan shalat secara tertib',
      'menunjukkan sikap berbakti kepada orang tua, menyayangi saudara, dan gemar menolong',
    ],
    pancasila: [
      'menghubungkan simbol dengan makna sila-sila Pancasila serta menerapkannya di rumah dan sekolah',
      'menunjukkan sikap menaati tata tertib sekolah dan kesepakatan kelas secara bertanggung jawab',
      'menghargai keberagaman hobi, suku, dan kebiasaan teman di lingkungan sekitar',
      'berperan aktif dalam kegiatan gotong royong menjaga kebersihan lingkungan kelas',
    ],
    bindo: [
      'membaca lancar kalimat sederhana dan teks pendek serta menjawab pertanyaan bacaan secara tepat',
      'menggunakan huruf kapital dan tanda baca titik serta tanda tanya dalam menulis kalimat sederhana',
      'menceritakan kembali pengalaman pribadi dan pesan cerita fabel secara runtut dan santun',
      'memahami informasi dari grafik gambar atau petunjuk sederhana di lingkungan sekolah',
    ],
    mtk: [
      'membaca, menulis, dan membandingkan bilangan cacah sampai dengan 1.000 berdasarkan nilai tempat',
      'melakukan operasi penjumlahan, pengurangan, serta perkalian dan pembagian dasar bilangan cacah',
      'mengukur panjang dan berat benda menggunakan satuan baku sederhana (cm, m, gram, kg)',
      'mengenal pecahan setengah dan seperempat dari benda utuh serta membaca waktu pada jam analog',
    ],
    ipas: [
      'mengidentifikasi bagian tumbuhan dan hewan di sekitar beserta manfaatnya bagi kehidupan manusia',
      'memahami cara menjaga kesehatan lingkungan dan menghemat air serta listrik di rumah',
      'mengenal denah sederhana lingkungan rumah dan sekolah serta peran warga sekolah',
    ],
    pjok: [
      'mempraktikkan variasi gerak dasar lokomotor dan manipulatif (melempar, menangkap, menendang bola)',
      'melakukan gerak keseimbangan statis dan dinamis dalam aktivitas senam ketangkasan sederhana',
      'memahami pentingnya makanan bergizi seimbang dan waktu istirahat yang cukup',
    ],
    seni: [
      'mengolah bentuk geometris dan organis serta gradasi warna dalam karya gambar imajinatif',
      'membuat karya kerajinan tiga dimensi sederhana dari bahan alam atau bahan bekas',
      'mengapresiasi karya seni teman sekelas dengan sikap santun dan menghargai',
    ],
    bing: [
      'menyebutkan kosakata buah-buahan, hewan peliharaan, dan anggota keluarga dalam Bahasa Inggris',
      'memahami instruksi kelas sederhana ("sit down", "open your book", "stand up")',
      'menjawab pertanyaan sederhana menggunakan ungkapan "Yes, it is" dan "No, it is not"',
    ],
    bjawa: [
      'memahami cerita rakyat atau dongeng hewan sederhana dan menyebutkan pesan moralnya',
      'berdialog sederhana menggunakan unggah-ungguh basa Jawa krama alus kepada guru dan orang tua',
      'mengenal dan menyanyikan tembang dolanan daerah secara bersama-sama dengan percaya diri',
    ],
    'mulok-btq': [
      'membaca kalimat pendek berharakat tanwin dan sukun pada buku iqra atau mushaf dengan tepat',
      'menulis sambung dua hingga tiga huruf hijaiyah dengan rapi dan benar',
      'menghafal Q.S. Al-Falaq, Al-Ikhlas, dan Al-Lahab beserta artinya secara singkat',
    ],
    'mulok-plh': [
      'membedakan sampah organik (daun, sisa makanan) dan anorganik (plastik, kertas) di sekolah',
      'merawat tanaman hias atau tanaman obat keluarga di lingkungan sekolah secara rutin',
      'mempraktikkan perilaku hemat air dan menjaga kelestarian hewan serta tumbuhan sekitar',
    ],
    'mulok-batik': [
      'mengenal beberapa motif batik tradisional daerah beserta warna khasnya',
      'menggambar pola motif batik berulang pada kertas gambar dengan bantuan garis bantu',
      'membuat karya cap sederhana menggunakan pelepah pisang atau bahan alam lainnya',
    ],
  },
  3: {
    pai: [
      'membaca dan memahami kandungan Q.S. Al-Alaq ayat 1–5 tentang keutamaan membaca dan menuntut ilmu',
      'memahami sifat wajib Allah SWT dan beriman kepada kitab-kitab Allah serta rasul-rasul-Nya',
      'mempraktikkan ketentuan shalat sunnah rawatib dan berpuasa Ramadhan dengan penuh kesadaran',
      'membiasakan sikap jujur, amanah, dan hormat kepada guru serta orang yang lebih tua',
    ],
    pancasila: [
      'mengidentifikasi hak dan kewajiban sebagai anak di rumah dan warga di lingkungan sekolah',
      'menampilkan perilaku sesuai makna sila-sila Pancasila dalam pergaulan sehari-hari',
      'mengenal keragaman budaya, pakaian adat, dan bahasa daerah di Indonesia sebagai kekayaan bangsa',
      'melaksanakan kesepakatan bersama dan bekerja sama dalam kegiatan kelompok di kelas',
    ],
    bindo: [
      'menemukan ide pokok dan informasi penting dari teks bacaan fiksi dan nonfiksi secara mandiri',
      'menulis paragraf deskripsi dan narasi sederhana menggunakan ejaan serta tanda baca yang benar',
      'mengidentifikasi kalimat tunggal dan penggunaan kata depan (di, ke, dari) secara tepat',
      'menyampaikan hasil diskusi kelompok di depan kelas dengan suara jelas dan runtut',
    ],
    mtk: [
      'membaca, menulis, dan mengurutkan bilangan cacah sampai dengan 10.000',
      'melakukan operasi hitung penjumlahan, pengurangan, perkalian, dan pembagian bilangan sampai 1.000',
      'mengenal pecahan sederhana sebagai bagian dari keseluruhan serta membandingkan pecahan berpenyebut sama',
      'menentukan keliling bangun datar (persegi dan persegi panjang) menggunakan satuan baku',
    ],
    ipas: [
      'mengamati siklus hidup makhluk hidup di sekitar dan upaya pelestariannya',
      'mengidentifikasi wujud benda (padat, cair, gas) beserta sifat-sifatnya melalui percobaan sederhana',
      'memahami ragam bentang alam (gunung, pantai, sungai) dan mata pencaharian masyarakat sekitar',
      'mengenal bentuk energi yang sering digunakan dalam kehidupan sehari-hari dan cara menghematnya',
    ],
    pjok: [
      'mempraktikkan kombinasi gerak lokomotor, nonlokomotor, dan manipulatif dalam permainan bola kecil',
      'melakukan latihan kelenturan, keseimbangan, dan daya tahan tubuh melalui permainan kebugaran',
      'memahami pentingnya istirahat, rekreasi sehat, dan pencegahan cedera saat berolahraga',
    ],
    seni: [
      'menerapkan unsur garis, warna primer-sekunder, dan tekstur dalam menggambar dekoratif',
      'membuat karya cetak atau mozaik dari bahan alam dan daur ulang secara kreatif',
      'menjelaskan gagasan karya seni rupa yang dibuat kepada teman sekelas',
    ],
    bing: [
      'menggunakan kosakata makanan, minuman, dan hobi dalam kalimat sederhana ("I like ...", "I don’t like ...")',
      'menyebutkan nama-nama hari, bulan, dan aktivitas rutin harian dalam Bahasa Inggris',
      'membaca dan memahami dialog pendek tentang kegiatan sehari-hari di rumah dan sekolah',
    ],
    bjawa: [
      'memahami isi teks cerita pengalaman dan teks tembang dolanan dengan menjawab pertanyaan bacaan',
      'menggunakan ragam bahasa Jawa ngoko dan krama madya dalam percakapan sehari-hari',
      'mengenal bentuk dasar aksara Jawa nglegena (ha na ca ra ka) secara bertahap',
    ],
    'mulok-btq': [
      'membaca ayat Al-Qur’an dengan memperhatikan panjang pendek bacaan (mad thabi’i) secara benar',
      'menulis kalimat pendek huruf hijaiyah bersambung sesuai kaidah penulisan dasar',
      'menghafal Q.S. At-Takatsur hingga Q.S. Al-Ma’un dengan tartil',
    ],
    'mulok-plh': [
      'menerapkan prinsip 3R (Reduce, Reuse, Recycle) dalam pengelolaan sampah di kelas',
      'mengidentifikasi sumber pencemaran air dan udara di lingkungan sekitar serta cara mencegahnya',
      'berperan aktif dalam program penghijauan taman kelas dan pemeliharaan kebersihan sekolah',
    ],
    'mulok-batik': [
      'mengidentifikasi perbedaan motif batik geometris dan nongeometris khas daerah',
      'membuat rancangan motif batik sederhana di atas kertas dengan teknik pencerminan/pengulangan',
      'mewarnai karya batik kertas atau kain dengan perpaduan warna harmonis dan rapi',
    ],
  },
  4: {
    pai: [
      'membaca, menulis, dan memahami pesan pokok Q.S. Al-Hujurat ayat 13 tentang keragaman manusia',
      'mengenal Asmaulhusna (Al-Malik, Al-Aziz, Al-Quddus, As-Salam, Al-Mu’min) dan meneladaninya',
      'memahami tanda-tanda usia balig beserta kewajiban ibadah yang menyertainya',
      'menjelaskan kisah hijrah Nabi Muhammad SAW ke Madinah serta meneladani sikap persaudaraan',
    ],
    pancasila: [
      'memahami makna sila-sila Pancasila serta menerapkannya dalam menjaga persatuan di lingkungan masyarakat',
      'mengidentifikasi aturan tertulis dan tidak tertulis beserta hak dan kewajiban warga sekolah',
      'mengenal keragaman suku bangsa, bahasa, dan budaya di Indonesia serta sikap toleransi',
      'mempraktikkan musyawarah untuk mengambil keputusan bersama di kelas secara demokratis',
    ],
    bindo: [
      'memahami ide pokok dan ide pendukung pada teks informasional serta membedakan fakta dan opini',
      'mengidentifikasi kalimat transitif dan intransitif serta penggunaan imbuhan dalam teks bacaan',
      'menulis teks petunjuk, laporan pengamatan, dan surat pribadi dengan struktur bahasa yang baik',
      'berdiskusi aktif dengan menyampaikan pendapat yang santun disertai alasan logis',
    ],
    mtk: [
      'membaca, menulis, dan melakukan operasi hitung bilangan cacah sampai dengan 10.000 serta faktor/kelipatan',
      'mengenal dan membandingkan pecahan senilai, pecahan desimal persepuluhan, serta persen sederhana',
      'menghitung luas dan keliling persegi, persegi panjang, serta segitiga menggunakan satuan baku',
      'membaca dan menyajikan data sederhana dalam bentuk piktogram dan diagram batang',
    ],
    ipas: [
      'menjelaskan bagian tubuh tumbuhan dan proses fotosintesis serta keterkaitannya bagi kehidupan',
      'menganalisis perubahan wujud zat (mencair, membeku, menguap, mengembun) dan gaya dalam kehidupan',
      'mengidentifikasi ragam energi dan perubahannya serta pemanfaatan sumber daya alam daerah',
      'memahami sejarah singkat kerajaan Nusantara dan kearifan lokal masyarakat di daerahnya',
    ],
    pjok: [
      'mempraktikkan variasi dan kombinasi gerak dasar dalam permainan bola besar, bola kecil, dan atletik',
      'melakukan aktivitas senam lantai dasar dan gerak berirama dengan koordinasi yang selaras',
      'memahami cara menjaga kebersihan lingkungan dan pencegahan penyakit menular umum',
    ],
    seni: [
      'menggambar perspektif sederhana serta komposisi warna harmonis pada karya dua dimensi',
      'membuat karya kriya atau dekorasi dari limbah plastik dan bahan alam secara terampil',
      'memberikan tanggapan apresiatif terhadap karya seni rupa teman berdasarkan unsur visual',
    ],
    bing: [
      'menggunakan kosakata aktivitas di rumah, angka 1–100, serta kata kerja bentuk sedang berlangsung (present continuous)',
      'bertanya jawab sederhana tentang waktu (telling time) dan jadwal kegiatan harian',
      'menulis kalimat deskripsi pendek tentang ruangan di rumah dan benda-benda di sekitarnya',
    ],
    bjawa: [
      'memahami isi geguritan sederhana dan menceritakan makna yang terkandung di dalamnya',
      'menggunakan basa krama inggil secara tepat saat berkomunikasi dengan guru dan orang tua',
      'membaca dan menulis kata sederhana menggunakan aksara Jawa nglegena dan sandhangan wulu/suku',
    ],
    'mulok-btq': [
      'memahami hukum bacaan izhar halqi dan idgham pada huruf nun sukun atau tanwin saat membaca Al-Qur’an',
      'menulis ayat-ayat pendek Al-Qur’an dengan kaidah harakat dan sambungan huruf yang tepat',
      'menghafal Q.S. Al-Qari’ah, Al-Adiyat, dan Az-Zalzalah dengan makhraj yang baik',
    ],
    'mulok-plh': [
      'menganalisis dampak penebangan pohon dan penumpukan sampah terhadap bencana banjir serta pencegahannya',
      'membuat karya daur ulang fungsional dan kompos daun sederhana secara berkelompok',
      'membiasakan aksi hemat energi dan kepedulian terhadap kelestarian lingkungan sekolah',
    ],
    'mulok-batik': [
      'membuat sketsa motif batik khas daerah dengan memadukan motif utama dan isen-isen sederhana',
      'mengenal teknik membatik cap atau celup ikat (shibori/jumputan) menggunakan bahan aman',
      'menghasilkan karya kain jumputan atau batik sederhana dengan perpaduan warna yang rapi',
    ],
  },
  5: {
    pai: [
      'membaca dan memahami makna Q.S. Al-Ma’un serta menerapkannya dalam kepedulian sosial',
      'mengenal dan meneladani Asmaulhusna (Al-Qawiyyu, Al-Qayyum, Al-Muhyi, Al-Mumit, Al-Ba’its)',
      'menunjukkan sikap saling menghormati, amanah, dan peduli terhadap anak yatim serta sesama',
      'memahami ketentuan zakat, infak, sedekah, dan hadiah sebagai wujud ketaatan',
    ],
    pancasila: [
      'memahami kronologi sejarah kelahiran Pancasila dan meneladani sikap para perumus Pancasila',
      'menerapkan nilai-nilai Pancasila sebagai dasar negara dan pandangan hidup dalam kehidupan sehari-hari',
      'mengidentifikasi bentuk norma, hak, dan kewajiban sebagai anggota keluarga, warga sekolah, dan masyarakat',
      'mempraktikkan musyawarah untuk mencapai mufakat dalam kegiatan bersama di kelas',
    ],
    bindo: [
      'mengidentifikasi ide pokok, informasi tersurat, dan kosakata baru dalam teks informasional maupun fiksi',
      'memahami unsur intrinsik cerita dan penggunaan majas metafora, personifikasi, serta hiperbola',
      'menulis teks prosedur dan teks deskripsi sederhana dengan struktur kalimat serta ejaan yang tepat',
      'menyampaikan pendapat dan hasil pengamatan secara lisan dengan santun dan percaya diri',
    ],
    mtk: [
      'membaca, menulis, membandingkan, dan mengurutkan bilangan cacah sampai 100.000',
      'menentukan KPK dan FPB serta menyelesaikan masalah kontekstual yang berkaitan dengan kehidupan sehari-hari',
      'melakukan operasi penjumlahan, pengurangan, perkalian, dan pembagian bilangan pecahan',
      'menghitung keliling dan luas bangun datar gabungan (persegi, persegi panjang, dan segitiga)',
    ],
    ipas: [
      'menjelaskan sifat-sifat cahaya dan bunyi serta keterkaitannya dengan sistem indra manusia',
      'menganalisis hubungan antarmakhluk hidup dalam jaring-jaring makanan pada suatu ekosistem',
      'memahami sifat magnet, pemanfaatan energi listrik sederhana, dan teknologi ramah lingkungan',
      'mengidentifikasi kondisi geografis Indonesia dan keanekaragaman sumber daya alam di daerahnya',
    ],
    pjok: [
      'mempraktikkan kombinasi pola gerak dasar lokomotor, nonlokomotor, dan manipulatif dalam permainan bola besar dan bola kecil',
      'melakukan aktivitas kebugaran jasmani untuk meningkatkan daya tahan dan kelenturan tubuh',
      'menerapkan gerak dasar senam lantai dengan keseimbangan dan koordinasi yang baik',
      'memahami cara menjaga kebersihan alat reproduksi dan bahaya merokok serta minuman keras',
    ],
    seni: [
      'mengenal dan menerapkan unsur serta prinsip seni rupa (ritme, keseimbangan, dan pola) dalam karya dua dimensi',
      'membuat karya ikatan dan simpul sederhana serta anyaman menggunakan bahan alam atau buatan',
      'merancang dan menciptakan makrame atau karya kerajinan fungsional dengan rapi dan kreatif',
    ],
    bing: [
      'mengidentifikasi dan menyebutkan kosakata tentang rasa makanan, minuman, serta harga dalam kalimat sederhana',
      'memahami ungkapan tentang bagian tubuh manusia dan keluhan kesehatan umum',
      'menggunakan kata sifat (adjectives) untuk mendeskripsikan benda, orang, dan hewan secara lisan maupun tulis',
    ],
    bjawa: [
      'memahami isi teks cerita wayang Pandawa dan mengidentifikasi nilai budi pekerti di dalamnya',
      'menggunakan unggah-ungguh basa (ngoko dan krama) dalam percakapan sehari-hari dengan orang yang lebih tua',
      'membaca dan menulis kalimat sederhana menggunakan aksara Jawa (nglegena dan sandhangan swara)',
    ],
    'mulok-btq': [
      'membaca ayat-ayat pendek Al-Qur’an dengan makharijul huruf dan hukum tajwid (nun sukun/tanwin) yang tepat',
      'menulis huruf hijaiyah sambung dan ayat Al-Qur’an pilihan secara rapi sesuai kaidah khat sederhana',
      'menghafal surah-surah pendek Juz 30 dengan lancar dan tartil',
    ],
    'mulok-plh': [
      'mengidentifikasi jenis sampah organik, anorganik, dan B3 serta mempraktikkan pemilahan sampah di sekolah',
      'menerapkan kebiasaan hemat air, hemat energi listrik, dan penghijauan di lingkungan sekolah maupun rumah',
      'membuat produk daur ulang atau kompos sederhana dari bahan ramah lingkungan secara kreatif',
    ],
    'mulok-batik': [
      'mengenal ragam motif batik khas daerah beserta makna filosofis dan alat bahan membatik',
      'merancang pola motif batik sederhana pada media kertas maupun kain dengan proporsi seimbang',
      'mempraktikkan teknik pewarnaan atau kerajinan khas daerah dengan rapi, teliti, dan menjaga kebersihan kerja',
    ],
  },
  6: {
    pai: [
      'membaca, menghafal, dan memahami pesan pokok Q.S. Ad-Duha dan Q.S. Al-A’la dengan tartil',
      'memahami makna beriman kepada hari akhir serta qada dan qadar dengan sikap optimis dan ikhtiar',
      'memahami ketentuan halal dan haram dalam konsumsi makanan serta muamalah sehari-hari',
      'meneladani keteguhan iman dan kepemimpinan Khulafaurasyidin dalam kehidupan bermasyarakat',
    ],
    pancasila: [
      'menganalisis keterkaitan nilai-nilai antar-sila Pancasila sebagai satu kesatuan yang utuh',
      'mempraktikkan pengamalan norma hukum, kesusilaan, dan kesopanan di sekolah serta masyarakat',
      'menghormati keberagaman budaya di tingkat provinsi hingga nasional dalam semangat Bhinneka Tunggal Ika',
      'melaksanakan gotong royong dan musyawarah mufakat dalam kegiatan persiapan kelulusan maupun proyek sekolah',
    ],
    bindo: [
      'menganalisis informasi tersirat, sudut pandang tokoh, serta argumen dalam teks fiksi dan eksplanasi',
      'menulis teks pidato persuasif, resensi buku, dan formulir resmi dengan struktur baku dan ejaan tepat',
      'membedakan kalimat langsung dan tidak langsung serta penggunaan ungkapan dan peribahasa',
      'mempresentasikan hasil karya atau laporan proyek di depan audiens secara efektif dan percaya diri',
    ],
    mtk: [
      'melakukan operasi hitung campuran pecahan, desimal, dan persen serta menyelesaikan masalah rasio',
      'menentukan luas permukaan dan volume bangun ruang sederhana (kubus dan balok) serta jaring-jaringnya',
      'menganalisis data tunggal menggunakan rata-rata (mean), median, modus, dan diagram lingkaran/batang',
      'memahami konsep peluang sederhana dalam konteks permainan dan kejadian sehari-hari',
    ],
    ipas: [
      'menganalisis sistem gerak, peredaran darah, dan cara menjaga kesehatan organ tubuh manusia',
      'menjelaskan sistem tata surya, rotasi, dan revolusi bumi serta dampaknya terhadap waktu dan musim',
      'memahami krisis energi, pemanfaatan energi terbarukan, dan upaya mitigasi perubahan iklim',
      'menganalisis perjuangan mempertahankan kemerdekaan Indonesia serta peran Indonesia di era globalisasi',
    ],
    pjok: [
      'mempraktikkan strategi kerja sama tim dan sportivitas dalam permainan bola besar serta bola kecil',
      'melakukan rangkaian gerak senam ketangkasan dan kebugaran jasmani sesuai prosedur keselamatan',
      'memahami cara pencegahan cedera olahraga dan penanganan pertolongan pertama sederhana (P3K)',
    ],
    seni: [
      'menciptakan karya seni rupa dua dan tiga dimensi dengan memperhatikan proporsi, perspektif, dan prinsip desain',
      'mengolah limbah menjadi karya kriya pameran kelas bernilai estetis dan fungsional',
      'mengevaluasi dan mengapresiasi karya seni rupa secara objektif dan konstruktif',
    ],
    bing: [
      'menggunakan bentuk lampau sederhana (simple past tense) untuk menceritakan pengalaman dan liburan',
      'memahami teks naratif pendek dan pesan singkat (short message) berbahasa Inggris secara tepat',
      'menyampaikan rencana masa depan sederhana menggunakan ungkapan "I will ..." dan "I am going to ..."',
    ],
    bjawa: [
      'memahami isi teks pidato (sesorah) dan cerita wayang serta memetik nilai keteladanan di dalamnya',
      'menyampaikan sesorah singkat atau dialog menggunakan unggah-ungguh basa krama alus dengan lancar',
      'membaca dan menulis kalimat beraksara Jawa menggunakan pasangan dan sandhangan panyigeg wanda',
    ],
    'mulok-btq': [
      'menerapkan hukum tajwid mim sukun, qalqalah, dan waqaf saat membaca Al-Qur’an secara tartil',
      'menulis ayat pilihan Al-Qur’an dengan kaidah khat naskhi dasar yang rapi dan seimbang',
      'menghafal surah-surah pilihan Juz 30 beserta pemahaman isi kandungan pokoknya',
    ],
    'mulok-plh': [
      'merancang proyek pelestarian lingkungan sekolah (bank sampah, biopori, atau taman hijau) secara terpadu',
      'menganalisis jejak sampah dan konsumsi energi serta menyusun solusi ramah lingkungan',
      'mempraktikkan budaya hidup bersih, sehat, dan minim sampah plastik secara berkelanjutan',
    ],
    'mulok-batik': [
      'merancang dan membuat karya batik tulis atau cap sederhana dengan memperhatikan kerapatan isen-isen',
      'memahami proses pewarnaan dan pelorodan secara aman dengan bimbingan guru',
      'memamerkan hasil karya batik daerah beserta penjelasan makna motifnya',
    ],
  },
};

export function getTpsForSubjectAndClass(
  subjectId: string,
  fase: string,
  kelas: string
): TujuanPembelajaran[] | null {
  const grade = detectGradeLevelFromKelas(kelas, fase);
  const gradeBank = TP_BY_GRADE[grade];
  const descriptions = gradeBank?.[subjectId];
  if (!descriptions) return null;

  return descriptions.map((description, idx) => ({
    id: `${subjectId}-k${grade}-${idx + 1}`,
    code: `TP.${idx + 1}`,
    description,
  }));
}

export function applyCurriculumTpsToState(
  subjects: Subject[],
  students: Student[],
  fase: string,
  kelas: string
): { subjects: Subject[]; students: Student[] } {
  const updatedSubjects = subjects.map((subject) => {
    const templateTps = getTpsForSubjectAndClass(subject.id, fase, kelas);
    if (!templateTps) return subject;
    return {
      ...subject,
      tps: templateTps,
    };
  });

  const subjectMap = new Map(updatedSubjects.map((s) => [s.id, s]));

  const updatedStudents = students.map((student) => {
    const nextGrades = { ...student.grades };

    for (const oldSubject of subjects) {
      const newSubject = subjectMap.get(oldSubject.id);
      const currentGrade = nextGrades[oldSubject.id];
      if (!newSubject || !currentGrade) continue;

      const remapTpIds = (ids: string[]) => {
        const mapped: string[] = [];
        ids.forEach((oldId) => {
          const oldIdx = oldSubject.tps.findIndex((t) => t.id === oldId);
          const candidate =
            oldIdx >= 0
              ? newSubject.tps[Math.min(oldIdx, newSubject.tps.length - 1)]
              : undefined;
          if (candidate && !mapped.includes(candidate.id)) {
            mapped.push(candidate.id);
          }
        });
        return mapped;
      };

      const masteredTpIds = remapTpIds(currentGrade.masteredTpIds);
      const guidanceTpIds = remapTpIds(currentGrade.guidanceTpIds).filter(
        (id) => !masteredTpIds.includes(id)
      );

      nextGrades[oldSubject.id] = {
        ...currentGrade,
        masteredTpIds,
        guidanceTpIds,
        description: currentGrade.isManualDescription
          ? currentGrade.description
          : buildCompetencyDescription({
              studentName: student.namaLengkap,
              score: currentGrade.score,
              subject: newSubject,
              masteredTpIds,
              guidanceTpIds,
            }),
      };
    }

    return {
      ...student,
      grades: nextGrades,
    };
  });

  return {
    subjects: updatedSubjects,
    students: updatedStudents,
  };
}
