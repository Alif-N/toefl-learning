"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Database,
  Download,
  FileText,
  Headphones,
  Play,
  Save,
  SlidersHorizontal,
  Target,
  Trash2,
  Upload,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SimulationModal } from "@/components/SimulationModal";
import { formatDuration } from "@/lib/scoring";
import type { SectionScoreMap, SectionType, SessionResult, UserSettings } from "@/lib/types";

interface DashboardClientProps {
  initialHistory: SessionResult[];
  initialSettings: UserSettings;
  totalBankCounts: SectionScoreMap;
}

export function DashboardClient({
  initialHistory,
  initialSettings,
  totalBankCounts,
}: DashboardClientProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialSection, setModalInitialSection] = useState<SectionType | "all">("all");
  const totalAllQuestions =
    totalBankCounts.listening + totalBankCounts.structure + totalBankCounts.reading;
  const [history, setHistory] = useState<SessionResult[]>(initialHistory);
  const [targetScore, setTargetScore] = useState<number>(initialSettings.targetScore);
  const [targetInput, setTargetInput] = useState<string>(String(initialSettings.targetScore));
  const [savingTarget, setSavingTarget] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const chartData = useMemo(() => {
    return history.map((item, index) => ({
      name: `#${index + 1} (${new Date(item.date).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      })})`,
      totalScore: item.totalScore,
      listening: item.scaledScores.listening,
      structure: item.scaledScores.structure,
      reading: item.scaledScores.reading,
    }));
  }, [history]);

  const sectionStats = useMemo(() => {
    const calc = (sec: "listening" | "structure" | "reading") => {
      const relevant = history.filter(
        (h) =>
          h.mode === "full" ||
          h.mode === sec ||
          (h.mode === "custom" && (h.totalQuestions[sec] || 0) > 0)
      );
      if (relevant.length === 0) return { avgScaled: 0, accuracy: 0, sessions: 0 };
      const avgScaled = Math.round(
        relevant.reduce((acc, h) => acc + h.scaledScores[sec], 0) / relevant.length
      );
      const totalCorrect = relevant.reduce((acc, h) => acc + h.rawScores[sec], 0);
      const totalQ = relevant.reduce((acc, h) => acc + (h.totalQuestions[sec] || 1), 0);
      const accuracy = Math.round((totalCorrect / totalQ) * 100);
      return { avgScaled, accuracy, sessions: relevant.length };
    };

    return {
      listening: calc("listening"),
      structure: calc("structure"),
      reading: calc("reading"),
    };
  }, [history]);

  const latestScore = history.length > 0 ? history[history.length - 1].totalScore : 0;

  const handleSaveTarget = async () => {
    const parsed = Number(targetInput);
    if (Number.isNaN(parsed) || parsed < 310 || parsed > 677) {
      setStatusMessage("Target skor harus antara 310 dan 677.");
      return;
    }
    setSavingTarget(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetScore: parsed }),
      });
      if (!res.ok) throw new Error("Gagal menyimpan target.");
      const saved = (await res.json()) as UserSettings;
      setTargetScore(saved.targetScore);
      setTargetInput(String(saved.targetScore));
      setStatusMessage("Target skor tersimpan ke data/settings.json.");
    } catch {
      setStatusMessage("Terjadi kesalahan saat menyimpan target.");
    } finally {
      setSavingTarget(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      if (!res.ok) throw new Error("Import gagal");
      const [hRes, sRes] = await Promise.all([fetch("/api/history"), fetch("/api/settings")]);
      if (hRes.ok) setHistory(await hRes.json());
      if (sRes.ok) {
        const s = (await sRes.json()) as UserSettings;
        setTargetScore(s.targetScore);
        setTargetInput(String(s.targetScore));
      }
      setStatusMessage("Backup JSON berhasil diimpor.");
    } catch {
      setStatusMessage("File JSON tidak valid atau gagal diimpor.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!window.confirm("Hapus riwayat sesi ini?")) return;
    try {
      const res = await fetch(`/api/history?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus sesi");
      const data = (await res.json()) as { history: SessionResult[] };
      setHistory(data.history);
      setStatusMessage("Riwayat sesi berhasil dihapus.");
    } catch {
      setStatusMessage("Gagal menghapus riwayat sesi.");
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Hapus SEMUA riwayat sesi latihan?")) return;
    try {
      const res = await fetch("/api/history?all=true", { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus semua riwayat");
      setHistory([]);
      setStatusMessage("Semua riwayat sesi berhasil dihapus.");
    } catch {
      setStatusMessage("Gagal menghapus semua riwayat.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Hero + Target Score */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:col-span-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Latihan TOEFL ITP
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulasi lokal berbasis JSON & audio MP3. Pantau progres skor menuju target Anda.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Database className="h-4 w-4 text-indigo-600" />
              <span>Total Bank Soal Dimiliki:</span>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-indigo-700">
                {totalAllQuestions} soal
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span>
                Listening: <strong className="text-slate-900">{totalBankCounts.listening}</strong>
              </span>
              <span>
                Structure: <strong className="text-slate-900">{totalBankCounts.structure}</strong>
              </span>
              <span>
                Reading: <strong className="text-slate-900">{totalBankCounts.reading}</strong>
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setModalInitialSection("all");
                setModalOpen(true);
              }}
              className="flex flex-col justify-between rounded-xl bg-indigo-600 p-4 text-left text-white shadow-sm transition hover:bg-indigo-700"
            >
              <div className="flex items-center justify-between">
                <Play className="h-5 w-5" />
                <SlidersHorizontal className="h-4 w-4 text-indigo-200" />
              </div>
              <div className="mt-3">
                <div className="text-sm font-semibold">Mulai Simulasi</div>
                <div className="text-xs text-indigo-100">Custom / TOEFL Asli</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalInitialSection("listening");
                setModalOpen(true);
              }}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-slate-900 transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <Headphones className="h-5 w-5 text-indigo-600" />
              <div className="mt-3">
                <div className="text-sm font-semibold">Listening</div>
                <div className="text-xs text-slate-500">{totalBankCounts.listening} soal tersedia</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalInitialSection("structure");
                setModalOpen(true);
              }}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-slate-900 transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <FileText className="h-5 w-5 text-emerald-600" />
              <div className="mt-3">
                <div className="text-sm font-semibold">Structure</div>
                <div className="text-xs text-slate-500">{totalBankCounts.structure} soal tersedia</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalInitialSection("reading");
                setModalOpen(true);
              }}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-slate-900 transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <BookOpen className="h-5 w-5 text-amber-600" />
              <div className="mt-3">
                <div className="text-sm font-semibold">Reading</div>
                <div className="text-xs text-slate-500">{totalBankCounts.reading} soal tersedia</div>
              </div>
            </button>
          </div>

          {modalOpen && (
            <SimulationModal
              key={modalInitialSection}
              open={modalOpen}
              onClose={() => setModalOpen(false)}
              totalBankCounts={totalBankCounts}
              initialSection={modalInitialSection}
            />
          )}
        </div>

        {/* Target Score & Backup */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Target className="h-4 w-4 text-indigo-600" />
                Target Skor Pribadi
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                Terakhir: {latestScore || "-"}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                type="number"
                min={310}
                max={677}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveTarget}
                disabled={savingTarget}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                Simpan
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Rentang resmi TOEFL ITP: 310 – 677</p>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-2 text-xs font-medium text-slate-500">Backup & Restore JSON</div>
            <div className="flex gap-2">
              <a
                href="/api/backup"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </a>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
            {statusMessage && (
              <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p>
            )}
          </div>
        </div>
      </section>

      {/* Section Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Listening Comprehension",
            stats: sectionStats.listening,
            max: 68,
            accent: "text-indigo-600",
          },
          {
            title: "Structure & Written Exp.",
            stats: sectionStats.structure,
            max: 68,
            accent: "text-emerald-600",
          },
          {
            title: "Reading Comprehension",
            stats: sectionStats.reading,
            max: 67,
            accent: "text-amber-600",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {card.title}
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <div className={`text-3xl font-bold ${card.accent}`}>
                {card.stats.avgScaled || "-"}
                <span className="text-sm font-normal text-slate-400"> / {card.max}</span>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-slate-800">{card.stats.accuracy}%</div>
                <div className="text-xs text-slate-500">Akurasi rata-rata</div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Score Trend Line Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Tren Skor TOEFL ITP</h2>
            <p className="text-xs text-slate-500">
              Garis putus-putus menunjukkan target skor pribadi Anda ({targetScore}).
            </p>
          </div>
        </div>

        <div className="h-56 w-full sm:h-72">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
              Belum ada riwayat sesi. Mulai simulasi pertama Anda!
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis domain={[310, 677]} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={targetScore}
                  stroke="#ef4444"
                  strokeDasharray="6 4"
                  label={{
                    value: `Target ${targetScore}`,
                    position: "insideTopRight",
                    fill: "#dc2626",
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="totalScore"
                  name="Skor Total"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 5, fill: "#4f46e5" }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Session History Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">Riwayat Sesi Latihan</h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Semua
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Belum ada riwayat sesi latihan.
          </p>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="space-y-3 sm:hidden">
              {[...history].reverse().map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-slate-500">
                        {new Date(item.date).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <span className="mt-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-700 ring-1 ring-slate-200">
                        {item.mode === "full" ? "Full Simulation" : item.mode}
                      </span>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-xl font-extrabold leading-none ${
                          item.totalScore >= targetScore ? "text-emerald-600" : "text-indigo-600"
                        }`}
                      >
                        {item.totalScore}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {formatDuration(item.durationSeconds)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-white p-2 text-center text-xs ring-1 ring-slate-200/80">
                    <div>
                      <div className="text-[10px] text-slate-400">Listening</div>
                      <div className="font-semibold text-slate-800">
                        {item.scaledScores.listening}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Structure</div>
                      <div className="font-semibold text-slate-800">
                        {item.scaledScores.structure}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Reading</div>
                      <div className="font-semibold text-slate-800">
                        {item.scaledScores.reading}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      href={`/review/${item.id}`}
                      className="flex-1 rounded-lg border border-indigo-200 bg-white py-1.5 text-center text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      Review & Pembahasan
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(item.id)}
                      title="Hapus sesi ini"
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="whitespace-nowrap pb-3 pr-4">Tanggal</th>
                    <th className="whitespace-nowrap pb-3 pr-4">Mode</th>
                    <th className="whitespace-nowrap pb-3 pr-4">Listening</th>
                    <th className="whitespace-nowrap pb-3 pr-4">Structure</th>
                    <th className="whitespace-nowrap pb-3 pr-4">Reading</th>
                    <th className="whitespace-nowrap pb-3 pr-4">Skor Total</th>
                    <th className="whitespace-nowrap pb-3 pr-4">Durasi</th>
                    <th className="whitespace-nowrap pb-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...history].reverse().map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap py-3 pr-4 text-slate-700">
                        {new Date(item.date).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                          {item.mode === "full" ? "Full Simulation" : item.mode}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-800">
                        {item.scaledScores.listening}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-800">
                        {item.scaledScores.structure}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-800">
                        {item.scaledScores.reading}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`font-bold ${
                            item.totalScore >= targetScore ? "text-emerald-600" : "text-indigo-600"
                          }`}
                        >
                          {item.totalScore}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-slate-600">
                        {formatDuration(item.durationSeconds)}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/review/${item.id}`}
                            className="inline-flex items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50"
                          >
                            Review & Pembahasan
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(item.id)}
                            title="Hapus sesi ini"
                            className="inline-flex items-center rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
