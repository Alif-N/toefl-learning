"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Clock,
  FileText,
  Headphones,
  Play,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { REAL_TOEFL_COUNTS } from "@/lib/questionSelector";
import { SECTION_TIME_LIMITS_SECONDS } from "@/lib/scoring";
import type { SectionScoreMap, SectionType } from "@/lib/types";

interface SimulationModalProps {
  open: boolean;
  onClose: () => void;
  totalBankCounts: SectionScoreMap;
  initialSection?: SectionType | "all";
}

const SECTION_META: {
  key: SectionType;
  label: string;
  subtitle: string;
  icon: typeof Headphones;
  colorClass: string;
}[] = [
  {
    key: "listening",
    label: "Listening Comprehension",
    subtitle: "Part A, B & C (grup audio tetap urut)",
    icon: Headphones,
    colorClass: "text-indigo-600",
  },
  {
    key: "structure",
    label: "Structure & Written Expression",
    subtitle: "Part A Sentence Completion & Part B Error Recognition",
    icon: FileText,
    colorClass: "text-emerald-600",
  },
  {
    key: "reading",
    label: "Reading Comprehension",
    subtitle: "Soal per bacaan (passage) tetap mengelompok & urut",
    icon: BookOpen,
    colorClass: "text-amber-600",
  },
];

export function SimulationModal({
  open,
  onClose,
  totalBankCounts,
  initialSection = "all",
}: SimulationModalProps) {
  const router = useRouter();

  const [enabled, setEnabled] = useState<Record<SectionType, boolean>>(() => ({
    listening: (initialSection === "all" || initialSection === "listening") && totalBankCounts.listening > 0,
    structure: (initialSection === "all" || initialSection === "structure") && totalBankCounts.structure > 0,
    reading: (initialSection === "all" || initialSection === "reading") && totalBankCounts.reading > 0,
  }));

  const [counts, setCounts] = useState<SectionScoreMap>(() => ({
    listening: Math.min(REAL_TOEFL_COUNTS.listening, totalBankCounts.listening),
    structure: Math.min(REAL_TOEFL_COUNTS.structure, totalBankCounts.structure),
    reading: Math.min(REAL_TOEFL_COUNTS.reading, totalBankCounts.reading),
  }));

  const calcProportionalMinutes = (sec: SectionType, count: number) => {
    if (count <= 0) return 0;
    const stdMax = REAL_TOEFL_COUNTS[sec];
    const stdMin = SECTION_TIME_LIMITS_SECONDS[sec] / 60;
    return Math.max(1, Math.round((count / stdMax) * stdMin));
  };

  const [timesMinutes, setTimesMinutes] = useState<SectionScoreMap>(() => ({
    listening: calcProportionalMinutes(
      "listening",
      Math.min(REAL_TOEFL_COUNTS.listening, totalBankCounts.listening)
    ),
    structure: calcProportionalMinutes(
      "structure",
      Math.min(REAL_TOEFL_COUNTS.structure, totalBankCounts.structure)
    ),
    reading: calcProportionalMinutes(
      "reading",
      Math.min(REAL_TOEFL_COUNTS.reading, totalBankCounts.reading)
    ),
  }));

  const realCounts: SectionScoreMap = useMemo(
    () => ({
      listening: Math.min(REAL_TOEFL_COUNTS.listening, totalBankCounts.listening),
      structure: Math.min(REAL_TOEFL_COUNTS.structure, totalBankCounts.structure),
      reading: Math.min(REAL_TOEFL_COUNTS.reading, totalBankCounts.reading),
    }),
    [totalBankCounts]
  );

  const summary = useMemo(() => {
    let totalQuestions = 0;
    let totalMinutes = 0;
    const secs: SectionType[] = ["listening", "structure", "reading"];
    for (const sec of secs) {
      if (!enabled[sec]) continue;
      const c = Math.max(0, Math.min(counts[sec], totalBankCounts[sec]));
      totalQuestions += c;
      totalMinutes += Math.max(1, timesMinutes[sec] || 1);
    }
    return { totalQuestions, totalMinutes };
  }, [counts, enabled, timesMinutes, totalBankCounts]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const handleToggle = (sec: SectionType) => {
    if (totalBankCounts[sec] <= 0) return;
    setEnabled((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const handleCountChange = (sec: SectionType, rawValue: string) => {
    const parsed = Number.parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) {
      setCounts((prev) => ({ ...prev, [sec]: 0 }));
      return;
    }
    const clamped = Math.max(0, Math.min(parsed, totalBankCounts[sec]));
    setCounts((prev) => ({ ...prev, [sec]: clamped }));
    if (clamped > 0) {
      setTimesMinutes((prev) => ({
        ...prev,
        [sec]: calcProportionalMinutes(sec, clamped),
      }));
    }
  };

  const handleTimeChange = (sec: SectionType, rawValue: string) => {
    const parsed = Number.parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) {
      setTimesMinutes((prev) => ({ ...prev, [sec]: 0 }));
      return;
    }
    const clamped = Math.max(1, Math.min(parsed, 180));
    setTimesMinutes((prev) => ({ ...prev, [sec]: clamped }));
  };

  const startRealSimulation = () => {
    const params = new URLSearchParams({
      preset: "real",
      listening: String(realCounts.listening),
      structure: String(realCounts.structure),
      reading: String(realCounts.reading),
      listeningTime: "35",
      structureTime: "25",
      readingTime: "55",
    });
    onClose();
    router.push(`/exam?${params.toString()}`);
  };

  const startCustomSimulation = () => {
    const l = enabled.listening ? Math.max(0, Math.min(counts.listening, totalBankCounts.listening)) : 0;
    const s = enabled.structure ? Math.max(0, Math.min(counts.structure, totalBankCounts.structure)) : 0;
    const r = enabled.reading ? Math.max(0, Math.min(counts.reading, totalBankCounts.reading)) : 0;

    if (l + s + r <= 0) return;

    const params = new URLSearchParams({
      preset: "custom",
      listening: String(l),
      structure: String(s),
      reading: String(r),
      listeningTime: String(Math.max(1, timesMinutes.listening || 1)),
      structureTime: String(Math.max(1, timesMinutes.structure || 1)),
      readingTime: String(Math.max(1, timesMinutes.reading || 1)),
    });
    onClose();
    router.push(`/exam?${params.toString()}`);
  };

  return createPortal(
    <div
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulation-modal-title"
    >
      <div
        className="animate-modal-panel flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="simulation-modal-title" className="text-lg font-bold text-slate-900">
              Customize Simulasi TOEFL ITP
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Shuffle className="h-3.5 w-3.5 text-indigo-600" />
              Soal diambil secara acak dari seluruh bank soal setiap kali simulasi dimulai.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5">
          {/* Quick Button: Real TOEFL ITP */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-950">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Simulasi TOEFL ITP
                </div>
                <p className="mt-0.5 text-xs text-indigo-800">
                  Listening {realCounts.listening} soal (35 mnt) • Structure {realCounts.structure} soal (25 mnt) • Reading {realCounts.reading} soal (55 mnt)
                </p>
              </div>
              <button
                type="button"
                onClick={startRealSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Play className="h-3.5 w-3.5" />
                Mulai dengan komposisi riil
              </button>
            </div>
          </div>

          {/* Custom Section Selector */}
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Atau Atur Section & Jumlah Soal Sendiri
            </div>

            {SECTION_META.map(({ key, label, subtitle, icon: Icon, colorClass }) => {
              const maxAvail = totalBankCounts[key];
              const isChecked = enabled[key];
              return (
                <div
                  key={key}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    isChecked
                      ? "border-indigo-300 bg-white shadow-2xs"
                      : "border-slate-200 bg-slate-50/70 opacity-70"
                  }`}
                >
                  <label className="flex flex-1 cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={maxAvail <= 0}
                      onChange={() => handleToggle(key)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <Icon className={`h-4 w-4 ${colorClass}`} />
                        {label}
                      </div>
                      <div className="text-xs text-slate-500">{subtitle}</div>
                    </div>
                  </label>

                  <div className="flex flex-wrap items-center gap-3 pl-7 sm:pl-0">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={maxAvail}
                        disabled={!isChecked || maxAvail <= 0}
                        value={counts[key] || ""}
                        onChange={(e) => handleCountChange(key, e.target.value)}
                        aria-label={`Jumlah soal ${label}`}
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                      />
                      <span className="text-xs text-slate-500">/ {maxAvail} soal</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="number"
                        min={1}
                        max={180}
                        disabled={!isChecked || maxAvail <= 0}
                        value={timesMinutes[key] || ""}
                        onChange={(e) => handleTimeChange(key, e.target.value)}
                        aria-label={`Waktu menit ${label}`}
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                      />
                      <span className="text-xs text-slate-500">mnt</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 rounded-b-2xl">
          <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
            <span>
              Total: <strong className="text-slate-900">{summary.totalQuestions} soal</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              ~{summary.totalMinutes} menit
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={startCustomSimulation}
              disabled={summary.totalQuestions <= 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              Mulai Simulasi
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
