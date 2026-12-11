import {
  createDummyDataState,
  createInitialEmptyState,
  DEFAULT_KOKURIKULER_TEMPLATES,
  DEFAULT_SUBJECTS,
  MAX_STUDENTS,
} from '../data/defaults';
import type { ERaporState } from '../types/erapor';

const STORAGE_KEY = 'erapor_kurmer_sd_fase_c_v1';
const MULOK_SEEDED_KEY = 'erapor_mulok_3_seeded_v1';

export function loadERaporState(): ERaporState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(MULOK_SEEDED_KEY, '1');
      return createDummyDataState();
    }
    const parsed = JSON.parse(raw) as Partial<ERaporState>;
    const base = createInitialEmptyState();

    let subjects =
      Array.isArray(parsed.subjects) && parsed.subjects.length > 0
        ? parsed.subjects
        : base.subjects;

    // One-time migration for existing saved state so the 3 new selectable Muatan Lokal appear
    if (!localStorage.getItem(MULOK_SEEDED_KEY)) {
      const existingIds = new Set(subjects.map((s) => s.id));
      const newMuloks = DEFAULT_SUBJECTS.filter(
        (s) => s.isMulok && !existingIds.has(s.id)
      ).map((s) => ({ ...s, tps: s.tps.map((t) => ({ ...t })) }));
      if (newMuloks.length > 0) {
        subjects = [...subjects, ...newMuloks];
      }
      localStorage.setItem(MULOK_SEEDED_KEY, '1');
    }

    const students = Array.isArray(parsed.students)
      ? parsed.students.slice(0, MAX_STUDENTS)
      : [];

    const kokurikulerTemplates =
      Array.isArray(parsed.kokurikulerTemplates) &&
      parsed.kokurikulerTemplates.length > 0
        ? parsed.kokurikulerTemplates
        : DEFAULT_KOKURIKULER_TEMPLATES.map((t) => ({ ...t }));

    return {
      school: {
        ...base.school,
        ...(parsed.school ?? {}),
      },
      subjects,
      students,
      kokurikulerTemplates,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return createDummyDataState();
  }
}

export function saveERaporState(state: ERaporState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota errors silently
  }
}
