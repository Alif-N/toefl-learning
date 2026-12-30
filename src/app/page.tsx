import { DashboardClient } from "@/components/DashboardClient";
import { readHistory, readQuestions, readSettings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [history, settings, bank] = await Promise.all([
    readHistory(),
    readSettings(),
    readQuestions(),
  ]);

  const testIds = Array.from(
    new Set(bank.questions.map((q) => q.testId).filter((t): t is string => Boolean(t)))
  );

  const countsByTest: Record<string, { listening: number; structure: number; reading: number }> =
    {};
  for (const tid of testIds) {
    countsByTest[tid] = {
      listening: bank.questions.filter((q) => q.testId === tid && q.section === "listening").length,
      structure: bank.questions.filter((q) => q.testId === tid && q.section === "structure").length,
      reading: bank.questions.filter((q) => q.testId === tid && q.section === "reading").length,
    };
  }

  return (
    <DashboardClient
      initialHistory={history}
      initialSettings={settings}
      testIds={testIds}
      countsByTest={countsByTest}
    />
  );
}
