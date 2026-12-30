import type { SectionScoreMap, SectionType } from "./types";

// Official TOEFL ITP Scaled Score Conversion Tables
// Section 1: Listening Comprehension (0..50 -> 31..68)
const LISTENING_TABLE: number[] = [
  31, 31, 31, 31, 31, 31, 31, 31, 31, 31, // 0-9
  32, 32, 33, 35, 37, 38, 39, 41, 41, 42, // 10-19
  43, 44, 45, 45, 46, 47, 48, 48, 49, 49, // 20-29
  50, 51, 51, 52, 52, 53, 54, 54, 55, 56, // 30-39
  57, 57, 58, 59, 60, 61, 62, 63, 65, 66, // 40-49
  68, // 50
];

// Section 2: Structure & Written Expression (0..40 -> 31..68)
const STRUCTURE_TABLE: number[] = [
  31, 31, 31, 31, 31, 31, 31, 31, 31, 31, // 0-9
  31, 33, 35, 36, 37, 38, 40, 41, 42, 43, // 10-19
  44, 45, 46, 47, 48, 49, 50, 51, 52, 53, // 20-29
  54, 55, 56, 57, 58, 60, 61, 63, 65, 67, // 30-39
  68, // 40
];

// Section 3: Reading Comprehension (0..50 -> 31..67)
const READING_TABLE: number[] = [
  31, 31, 31, 31, 31, 31, 31, 31, 31, 31, // 0-9
  31, 31, 31, 32, 34, 35, 36, 37, 38, 39, // 10-19
  40, 41, 42, 43, 43, 44, 45, 46, 46, 47, // 20-29
  48, 48, 49, 50, 51, 52, 52, 53, 54, 54, // 30-39
  55, 56, 57, 58, 59, 60, 61, 63, 65, 66, // 40-49
  67, // 50
];

const STANDARD_MAX: Record<SectionType, number> = {
  listening: 50,
  structure: 40,
  reading: 50,
};

/**
 * Converts a raw score to an official TOEFL ITP scaled score.
 * If the practice set has fewer questions than the full TOEFL ITP section,
 * scales the raw score proportionally to the standard item count first.
 */
export function convertRawToScaled(
  section: SectionType,
  rawCorrect: number,
  totalInSet: number
): number {
  if (totalInSet <= 0) return 31;

  const standardMax = STANDARD_MAX[section];
  const clampedRaw = Math.max(0, Math.min(rawCorrect, totalInSet));
  const equivalentRaw = Math.round((clampedRaw / totalInSet) * standardMax);

  const table =
    section === "listening"
      ? LISTENING_TABLE
      : section === "structure"
        ? STRUCTURE_TABLE
        : READING_TABLE;

  return table[Math.max(0, Math.min(equivalentRaw, table.length - 1))];
}

/**
 * Official TOEFL ITP total score formula:
 * ((Scaled S1 + Scaled S2 + Scaled S3) * 10) / 3, rounded to nearest integer.
 * Range: 310 - 677.
 */
export function calculateTotalScore(scaled: SectionScoreMap): number {
  const sum = scaled.listening + scaled.structure + scaled.reading;
  const total = Math.round((sum * 10) / 3);
  return Math.max(310, Math.min(677, total));
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const SECTION_TIME_LIMITS_SECONDS: Record<SectionType, number> = {
  listening: 35 * 60, // Official TOEFL ITP: 35 minutes (50 questions)
  structure: 25 * 60, // Official TOEFL ITP: 25 minutes (40 questions)
  reading: 55 * 60,   // Official TOEFL ITP: 55 minutes (50 questions)
};
