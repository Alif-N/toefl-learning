import { DashboardClient } from "@/components/DashboardClient";
import { readHistory, readQuestions, readSettings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [history, settings, bank] = await Promise.all([
    readHistory(),
    readSettings(),
    readQuestions(),
  ]);

  const totalBankCounts = {
    listening: bank.questions.filter((q) => q.section === "listening").length,
    structure: bank.questions.filter((q) => q.section === "structure").length,
    reading: bank.questions.filter((q) => q.section === "reading").length,
  };

  return (
    <DashboardClient
      initialHistory={history}
      initialSettings={settings}
      totalBankCounts={totalBankCounts}
    />
  );
}
