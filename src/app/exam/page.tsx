import { ExamClient } from "@/components/ExamClient";
import { readQuestions } from "@/lib/storage";
import type { ExamMode } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ExamPageProps {
  searchParams: Promise<{ mode?: string; test?: string }>;
}

const VALID_MODES: ExamMode[] = ["full", "listening", "structure", "reading"];

export default async function ExamPage({ searchParams }: ExamPageProps) {
  const params = await searchParams;
  const rawMode = params.mode ?? "full";
  const mode: ExamMode = VALID_MODES.includes(rawMode as ExamMode)
    ? (rawMode as ExamMode)
    : "full";

  const bank = await readQuestions();
  const availableTests = Array.from(
    new Set(bank.questions.map((q) => q.testId).filter((t): t is string => Boolean(t)))
  );
  const selectedTest =
    params.test && availableTests.includes(params.test)
      ? params.test
      : availableTests[0];

  const filteredBank = selectedTest
    ? {
        ...bank,
        questions: bank.questions.filter((q) => q.testId === selectedTest),
      }
    : bank;

  return <ExamClient bank={filteredBank} mode={mode} />;
}
