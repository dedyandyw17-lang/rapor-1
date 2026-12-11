import type { Student, Subject } from '../types/erapor';

function joinIndonesianList(items: string[]): string {
  const cleaned = items.map((s) => s.trim().replace(/\.+$/, '')).filter(Boolean);
  if (cleaned.length === 0) return '';
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} dan ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(', ')}, serta ${cleaned[cleaned.length - 1]}`;
}

function formatFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Siswa';
  return trimmed;
}

export function buildCompetencyDescription({
  studentName,
  score,
  subject,
  masteredTpIds,
  guidanceTpIds,
}: {
  studentName: string;
  score: number | null;
  subject: Subject;
  masteredTpIds: string[];
  guidanceTpIds: string[];
}): string {
  const nama = formatFirstName(studentName);
  const masteredTexts = subject.tps
    .filter((tp) => masteredTpIds.includes(tp.id))
    .map((tp) => tp.description);
  const guidanceTexts = subject.tps
    .filter((tp) => guidanceTpIds.includes(tp.id))
    .map((tp) => tp.description);

  const parts: string[] = [];

  if (masteredTexts.length > 0) {
    const levelLabel =
      score !== null && score >= 90
        ? 'penguasaan yang sangat baik'
        : score !== null && score >= 80
        ? 'penguasaan yang baik'
        : 'kemampuan yang cukup baik';
    parts.push(`Ananda ${nama} menunjukkan ${levelLabel} dalam ${joinIndonesianList(masteredTexts)}.`);
  } else if (score !== null) {
    const fallbackLabel =
      score >= 85
        ? 'penguasaan yang baik'
        : score >= 75
        ? 'kemampuan yang cukup baik'
        : 'perkembangan belajar';
    parts.push(
      `Ananda ${nama} menunjukkan ${fallbackLabel} pada muatan pelajaran ${subject.name}.`
    );
  }

  if (guidanceTexts.length > 0) {
    parts.push(
      `Perlu bimbingan dan peningkatan dalam ${joinIndonesianList(guidanceTexts)}.`
    );
  }

  return parts.join(' ');
}

export function computeClassSubjectAverages(
  students: Student[],
  subjects: Subject[]
): Record<string, number> {
  const averages: Record<string, number> = {};
  for (const subject of subjects) {
    const validScores = students
      .map((s) => s.grades[subject.id]?.score)
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    if (validScores.length === 0) {
      averages[subject.id] = 0;
    } else {
      const sum = validScores.reduce((acc, n) => acc + n, 0);
      averages[subject.id] = Math.round((sum / validScores.length) * 10) / 10;
    }
  }
  return averages;
}

export function computeStudentAverage(student: Student, subjects: Subject[]): number {
  const validScores = subjects
    .map((subj) => student.grades[subj.id]?.score)
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (validScores.length === 0) return 0;
  const sum = validScores.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / validScores.length) * 10) / 10;
}
