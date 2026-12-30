import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, LayoutDashboard } from "lucide-react";
import { StartSimulationNavButton } from "@/components/StartSimulationNavButton";
import { readQuestions } from "@/lib/storage";
import "./globals.css";

export const metadata: Metadata = {
  title: "TOEFL ITP Local Studio",
  description: "Platform latihan TOEFL ITP pribadi berbasis lokal (local-first).",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bank = await readQuestions();
  const totalBankCounts = {
    listening: bank.questions.filter((q) => q.section === "listening").length,
    structure: bank.questions.filter((q) => q.section === "structure").length,
    reading: bank.questions.filter((q) => q.section === "reading").length,
  };

  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900 sm:gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white sm:h-9 sm:w-9">
                <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-bold tracking-tight">TOEFL ITP Studio</div>
                <div className="hidden text-xs font-normal text-slate-500 sm:block">
                  Local-First Practice
                </div>
              </div>
            </Link>

            <nav className="flex items-center gap-1.5 sm:gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 sm:px-3 sm:text-sm"
                aria-label="Dashboard"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <StartSimulationNavButton totalBankCounts={totalBankCounts} />
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white/80 py-4">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
            <span>TOEFL ITP Local Studio</span>
            <span>
              Dibantu oleh <strong className="font-semibold text-slate-700">Antigravity</strong>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
