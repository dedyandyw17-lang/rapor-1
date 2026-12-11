import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileText, Printer, Users } from 'lucide-react';
import type { SchoolInfo, Student, Subject } from '../types/erapor';
import {
  buildCompetencyDescription,
  computeClassSubjectAverages,
} from '../utils/description';

interface ReportCardViewProps {
  school: SchoolInfo;
  subjects: Subject[];
  students: Student[];
}

interface SingleStudentReportProps {
  student: Student;
  school: SchoolInfo;
  subjects: Subject[];
  classAverages: Record<string, number>;
  paperSize: 'A4' | 'F4';
  showChart: boolean;
}

const SingleStudentReport: React.FC<SingleStudentReportProps> = ({
  student,
  school,
  subjects,
  classAverages,
  paperSize,
  showChart,
}) => {
  const chartData = useMemo(
    () =>
      subjects.map((subj) => ({
        name: subj.code,
        'Nilai Siswa': student.grades[subj.id]?.score ?? 0,
        'Rata-rata Kelas': classAverages[subj.id] ?? 0,
      })),
    [student, subjects, classAverages]
  );

  const regularSubjects = subjects.filter((s) => !s.isMulok);
  const mulokSubjects = subjects.filter((s) => s.isMulok);
  const paperClass = paperSize === 'F4' ? 'paper-f4' : '';

  const renderSubjectRow = (subj: Subject, displayNumber: string | number) => {
    const grade = student.grades[subj.id];
    const score = grade?.score;
    const desc =
      grade?.description?.trim() ||
      buildCompetencyDescription({
        studentName: student.namaLengkap,
        score: score ?? null,
        subject: subj,
        masteredTpIds: grade?.masteredTpIds ?? [],
        guidanceTpIds: grade?.guidanceTpIds ?? [],
      });

    return (
      <tr key={subj.id}>
        <td className="py-1.5 px-2 text-center align-top tabular-nums">
          {displayNumber}
        </td>
        <td className="py-1.5 px-2 align-top font-medium">{subj.name}</td>
        <td className="py-1.5 px-2 text-center align-top font-bold tabular-nums">
          {score !== null && score !== undefined ? score : '-'}
        </td>
        <td className="py-1.5 px-2 align-top text-[9.5pt] leading-[1.32] text-justify">
          {desc || '-'}
        </td>
      </tr>
    );
  };

  return (
    <div className="rapor-sheet">
      {/* HALAMAN 1: IDENTITAS & NILAI INTRAKURIKULER */}
      <section className={`rapor-page ${paperClass} text-[10pt] leading-[1.35]`}>
        <div className="text-center border-b-2 border-black pb-2 mb-3">
          <h1 className="text-[13pt] font-bold tracking-wide uppercase">
            LAPORAN HASIL BELAJAR
          </h1>
          <p className="text-[10.5pt] font-semibold uppercase mt-0.5">
            {school.namaSekolah || 'SEKOLAH DASAR'}
          </p>
        </div>

        <table className="w-full text-[9.5pt] mb-3.5 border-collapse">
          <tbody>
            <tr>
              <td className="w-[18%] py-0.5 align-top">Nama Peserta Didik</td>
              <td className="w-[2%] py-0.5 align-top">:</td>
              <td className="w-[38%] py-0.5 align-top font-bold">
                {student.namaLengkap}
              </td>
              <td className="w-[16%] py-0.5 align-top pl-3">Kelas</td>
              <td className="w-[2%] py-0.5 align-top">:</td>
              <td className="w-[24%] py-0.5 align-top font-semibold">
                {school.kelas}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 align-top">NISN / NIS</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 align-top tabular-nums">
                {student.nisn || '-'} / {student.nis || '-'}
              </td>
              <td className="py-0.5 align-top pl-3">Fase</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 align-top">{school.fase}</td>
            </tr>
            <tr>
              <td className="py-0.5 align-top">Nama Sekolah</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 align-top">{school.namaSekolah}</td>
              <td className="py-0.5 align-top pl-3">Semester</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 align-top">{school.semester}</td>
            </tr>
            <tr>
              <td className="py-0.5 align-top">Alamat Sekolah</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 align-top">{school.alamat}</td>
              <td className="py-0.5 align-top pl-3">Tahun Pelajaran</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 align-top tabular-nums">
                {school.tahunPelajaran}
              </td>
            </tr>
          </tbody>
        </table>

        <h2 className="text-[10.5pt] font-bold mb-1.5">
          A. Nilai Intrakurikuler
        </h2>

        <table className="rapor-table text-[9.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="py-1.5 px-2 text-center w-[6%]">No</th>
              <th className="py-1.5 px-2 text-left w-[27%]">Mata Pelajaran</th>
              <th className="py-1.5 px-2 text-center w-[11%]">Nilai Akhir</th>
              <th className="py-1.5 px-2 text-left w-[56%]">
                Capaian Kompetensi
              </th>
            </tr>
          </thead>
          <tbody>
            {regularSubjects.map((subj, idx) => renderSubjectRow(subj, idx + 1))}
            {mulokSubjects.length > 0 && (
              <>
                <tr>
                  <td
                    colSpan={4}
                    className="py-1 px-2 font-bold bg-slate-50 text-[9pt]"
                  >
                    Muatan Lokal
                  </td>
                </tr>
                {mulokSubjects.map((subj, idx) =>
                  renderSubjectRow(
                    subj,
                    `${regularSubjects.length + idx + 1}`
                  )
                )}
              </>
            )}
          </tbody>
        </table>
      </section>

      {/* HALAMAN 2: P5, EKSKUL, ABSENSI, GRAFIK CAPAIAN & TANDA TANGAN */}
      <section className={`rapor-page ${paperClass} text-[10pt] leading-[1.35]`}>
        <div className="flex items-center justify-between border-b border-black pb-1.5 mb-3 text-[9pt]">
          <div>
            <span className="font-bold">{student.namaLengkap}</span>
            <span className="mx-2">|</span>
            <span>NISN: {student.nisn || '-'}</span>
          </div>
          <div>
            <span>Kelas {school.kelas}</span>
            <span className="mx-2">|</span>
            <span>Semester {school.semester}</span>
            <span className="mx-2">|</span>
            <span>{school.tahunPelajaran}</span>
          </div>
        </div>

        {/* B. Kokurikuler */}
        <h2 className="text-[10pt] font-bold mb-1">B. Kokurikuler</h2>
        <table className="rapor-table text-[9pt] mb-3">
          <thead>
            <tr className="bg-slate-100">
              <th className="py-1 px-2 text-center w-[6%]">No</th>
              <th className="py-1 px-2 text-left w-[30%]">
                Kegiatan Kokurikuler
              </th>
              <th className="py-1 px-2 text-left w-[64%]">
                Capaian / Keterangan
              </th>
            </tr>
          </thead>
          <tbody>
            {student.kokurikuler.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-1.5 px-2 text-center">
                  -
                </td>
              </tr>
            ) : (
              student.kokurikuler.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-1 px-2 text-center align-top">{idx + 1}</td>
                  <td className="py-1 px-2 align-top">
                    {item.tema && <div className="font-bold">{item.tema}</div>}
                    {item.judulProjek && <div>{item.judulProjek}</div>}
                  </td>
                  <td className="py-1 px-2 align-top text-justify">
                    {item.deskripsi}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* C. Ekstrakurikuler */}
        <h2 className="text-[10pt] font-bold mb-1">C. Ekstrakurikuler</h2>
        <table className="rapor-table text-[9pt] mb-3">
          <thead>
            <tr className="bg-slate-100">
              <th className="py-1 px-2 text-center w-[6%]">No</th>
              <th className="py-1 px-2 text-left w-[26%]">
                Kegiatan Ekstrakurikuler
              </th>
              <th className="py-1 px-2 text-center w-[14%]">Predikat</th>
              <th className="py-1 px-2 text-left w-[54%]">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {student.ekstrakurikuler.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-1.5 px-2 text-center">
                  -
                </td>
              </tr>
            ) : (
              student.ekstrakurikuler.map((eks, idx) => (
                <tr key={eks.id}>
                  <td className="py-1 px-2 text-center align-top">{idx + 1}</td>
                  <td className="py-1 px-2 align-top font-semibold">
                    {eks.kegiatan}
                  </td>
                  <td className="py-1 px-2 text-center align-top">
                    {eks.predikat}
                  </td>
                  <td className="py-1 px-2 align-top text-justify">
                    {eks.keterangan}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* D. Ketidakhadiran & E. Catatan Wali Kelas */}
        <div className="grid grid-cols-12 gap-3 mb-3 avoid-break">
          <div className="col-span-5">
            <h2 className="text-[10pt] font-bold mb-1">D. Ketidakhadiran</h2>
            <table className="rapor-table text-[9pt]">
              <tbody>
                <tr>
                  <td className="py-1 px-2 w-[65%]">Sakit</td>
                  <td className="py-1 px-2 text-center tabular-nums">
                    {student.ketidakhadiran.sakit} hari
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-2">Izin</td>
                  <td className="py-1 px-2 text-center tabular-nums">
                    {student.ketidakhadiran.izin} hari
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-2">Tanpa Keterangan</td>
                  <td className="py-1 px-2 text-center tabular-nums">
                    {student.ketidakhadiran.tanpaKeterangan} hari
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="col-span-7">
            <h2 className="text-[10pt] font-bold mb-1">
              E. Catatan Wali Kelas
            </h2>
            <div className="border border-black p-2 min-h-[76px] text-[9pt] leading-[1.35] text-justify">
              {student.catatanWaliKelas || '-'}
            </div>
          </div>
        </div>

        {/* F. Lampiran Grafik Capaian Belajar */}
        {showChart && (
          <div className="mb-3 avoid-break">
            <h2 className="text-[10pt] font-bold mb-1">
              F. Lampiran Grafik Capaian Belajar (Nilai Siswa vs Rata-rata Kelas)
            </h2>
            <div className="border border-black p-2 flex justify-center bg-white">
              <BarChart
                width={650}
                height={185}
                data={chartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#000000' }}
                  interval={0}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#000000' }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                <Bar
                  dataKey="Nilai Siswa"
                  fill="#1d4ed8"
                  isAnimationActive={false}
                  barSize={16}
                />
                <Bar
                  dataKey="Rata-rata Kelas"
                  fill="#94a3b8"
                  isAnimationActive={false}
                  barSize={16}
                />
              </BarChart>
            </div>
          </div>
        )}

        {/* Kolom Tanda Tangan */}
        <div className="mt-4 avoid-break text-[9.5pt]">
          <div className="grid grid-cols-2 gap-8">
            <div className="pl-2">
              <p>Mengetahui,</p>
              <p>Orang Tua / Wali</p>
              <div className="h-14" />
              <p className="border-b border-black w-48" />
            </div>

            <div className="pl-12">
              <p>{school.tempatTanggalRapor}</p>
              <p>Wali Kelas {school.kelas},</p>
              <div className="h-14" />
              <p className="font-bold underline">{school.waliKelas}</p>
              <p className="tabular-nums">NIP. {school.nipWaliKelas || '-'}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center text-center">
            <p>Mengetahui,</p>
            <p>Kepala {school.namaSekolah}</p>
            <div className="h-14" />
            <p className="font-bold underline">{school.kepalaSekolah}</p>
            <p className="tabular-nums">NIP. {school.nipKepalaSekolah || '-'}</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export const ReportCardView: React.FC<ReportCardViewProps> = ({
  school,
  subjects,
  students,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id ?? ''
  );
  const [printScope, setPrintScope] = useState<'single' | 'all'>('single');
  const [paperSize, setPaperSize] = useState<'A4' | 'F4'>('A4');
  const [showChart, setShowChart] = useState<boolean>(true);

  const classAverages = useMemo(
    () => computeClassSubjectAverages(students, subjects),
    [students, subjects]
  );

  const currentStudent =
    students.find((s) => s.id === selectedStudentId) ?? students[0] ?? null;

  const handlePrint = (scope: 'single' | 'all') => {
    setPrintScope(scope);
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  if (students.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <FileText className="w-10 h-10 text-slate-400 mx-auto" />
        <h3 className="text-base font-semibold text-slate-900">
          Belum Ada Rapor untuk Dicetak
        </h3>
        <p className="text-sm text-slate-600">
          Tambahkan siswa dan input nilai terlebih dahulu agar pratinjau dokumen rapor muncul di sini.
        </p>
      </div>
    );
  }

  const studentsToRender =
    printScope === 'all' ? students : currentStudent ? [currentStudent] : [];

  return (
    <div className="space-y-6">
      <style>
        {paperSize === 'F4'
          ? `@media print { @page { size: 215mm 330mm; margin: 10mm 12mm; } }`
          : `@media print { @page { size: A4 portrait; margin: 10mm 12mm; } }`}
      </style>

      {/* Controls Toolbar (hidden during print) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Pilih Peserta Didik
            </label>
            <select
              value={currentStudent?.id ?? ''}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setPrintScope('single');
              }}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-w-[240px]"
            >
              {students.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  {idx + 1}. {s.namaLengkap}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Ukuran Kertas
            </label>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setPaperSize('A4')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  paperSize === 'A4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 (210×297 mm)
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('F4')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  paperSize === 'F4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                F4 / Folio (215×330 mm)
              </button>
            </div>
          </div>

          <div className="pt-5">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showChart}
                onChange={(e) => setShowChart(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Sertakan Grafik Capaian</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handlePrint('single')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Siswa Ini</span>
          </button>
          <button
            type="button"
            onClick={() => handlePrint('all')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            <span>Cetak Massal ({students.length} Siswa)</span>
          </button>
        </div>
      </div>

      {printScope === 'all' && (
        <div className="no-print bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 flex items-center justify-between text-sm text-blue-900">
          <span>
            Mode Pratinjau Cetak Massal aktif ({students.length} siswa · {students.length * 2} halaman).
          </span>
          <button
            type="button"
            onClick={() => setPrintScope('single')}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Kembali ke pratinjau 1 siswa
          </button>
        </div>
      )}

      {/* Printable Report Sheet Container */}
      <div className="print-only-container overflow-x-auto pb-8">
        {studentsToRender.map((student) => (
          <SingleStudentReport
            key={student.id}
            student={student}
            school={school}
            subjects={subjects}
            classAverages={classAverages}
            paperSize={paperSize}
            showChart={showChart}
          />
        ))}
      </div>
    </div>
  );
};
