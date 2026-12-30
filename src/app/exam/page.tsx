import { ExamClient } from "@/components/ExamClient";
import { REAL_TOEFL_COUNTS, selectRandomQuestions } from "@/lib/questionSelector";
import { readQuestions } from "@/lib/storage";
import type { ExamMode, SectionType } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ExamPageProps {
  searchParams: Promise<{
    mode?: string;
    preset?: string;
    listening?: string;
    structure?: string;
    reading?: string;
    listeningTime?: string;
    structureTime?: string;
    readingTime?: string;
  }>;
}

function parseCount(raw: string | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

function parseMinutesToSeconds(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n) || n <= 0) return undefined;
  return Math.min(n, 180) * 60;
}

export default async function ExamPage({ searchParams }: ExamPageProps) {
  const params = await searchParams;
  const bank = await readQuestions();

  const hasCustomParams =
    params.listening !== undefined ||
    params.structure !== undefined ||
    params.reading !== undefined;

  let listeningCount = 0;
  let structureCount = 0;
  let readingCount = 0;

  if (hasCustomParams) {
    listeningCount = parseCount(params.listening, 0);
    structureCount = parseCount(params.structure, 0);
    readingCount = parseCount(params.reading, 0);
  } else if (params.mode === "listening") {
    listeningCount = REAL_TOEFL_COUNTS.listening;
  } else if (params.mode === "structure") {
    structureCount = REAL_TOEFL_COUNTS.structure;
  } else if (params.mode === "reading") {
    readingCount = REAL_TOEFL_COUNTS.reading;
  } else {
    listeningCount = REAL_TOEFL_COUNTS.listening;
    structureCount = REAL_TOEFL_COUNTS.structure;
    readingCount = REAL_TOEFL_COUNTS.reading;
  }

  const selectedBank = selectRandomQuestions(bank, {
    listening: listeningCount,
    structure: structureCount,
    reading: readingCount,
    preset: params.preset === "real" ? "real" : "custom",
  });

  const activeSections = (["listening", "structure", "reading"] as const).filter((sec) =>
    selectedBank.questions.some((q) => q.section === sec)
  );

  let mode: ExamMode = "custom";
  if (params.preset === "real") {
    mode = "full";
  } else if (activeSections.length === 1) {
    mode = activeSections[0];
  } else if (
    activeSections.length === 3 &&
    listeningCount === REAL_TOEFL_COUNTS.listening &&
    structureCount === REAL_TOEFL_COUNTS.structure &&
    readingCount === REAL_TOEFL_COUNTS.reading
  ) {
    mode = "full";
  }

  const timeLimits: Partial<Record<SectionType, number>> = {
    listening: parseMinutesToSeconds(params.listeningTime),
    structure: parseMinutesToSeconds(params.structureTime),
    reading: parseMinutesToSeconds(params.readingTime),
  };

  return <ExamClient bank={selectedBank} mode={mode} timeLimits={timeLimits} />;
}
