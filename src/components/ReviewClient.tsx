"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileAudio,
  XCircle,
} from "lucide-react";
import { AudioPlayer } from "@/components/AudioPlayer";
import { ErrorSentence } from "@/components/ErrorSentence";
import { formatDuration } from "@/lib/scoring";
import type { DialogueLine, QuestionBank, SectionType, SessionResult } from "@/lib/types";

interface ReviewClientProps {
  session: SessionResult;
  bank: QuestionBank;
}

export function ReviewClient({ session, bank }: ReviewClientProps) {
  const [sectionFilter, setSectionFilter] = useState<"all" | SectionType>("all");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [openTranscripts, setOpenTranscripts] = useState<Record<string, boolean>>({});

  // Map audioGroupId -> dialogue so Part B / C questions can all display their transcript
  const groupDialogues = useMemo(() => {
    const map: Record<string, DialogueLine[]> = {};
    for (const q of bank.questions) {
      if (q.audioGroupId && q.dialogue && q.dialogue.length > 0) {
        map[q.audioGroupId] = q.dialogue;
      }
    }
    return map;
  }, [bank.questions]);

  const relevantQuestions = useMemo(() => {
    let baseQuestions = bank.questions;
    if (session.questionIds && session.questionIds.length > 0) {
      const byId = new Map(bank.questions.map((q) => [q.id, q]));
      baseQuestions = session.questionIds
        .map((id) => byId.get(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q));
    } else if (session.mode !== "full" && session.mode !== "custom") {
      baseQuestions = bank.questions.filter((q) => q.section === session.mode);
    }

    return baseQuestions.filter((q) => {
      if (sectionFilter !== "all" && q.section !== sectionFilter) return false;
      if (onlyWrong && session.userAnswers[q.id] === q.correctAnswer) return false;
      return true;
    });
  }, [bank.questions, onlyWrong, sectionFilter, session.mode, session.questionIds, session.userAnswers]);

  const toggleTranscript = (id: string) => {
    setOpenTranscripts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>
        <span className="text-xs text-slate-500">
          {new Date(session.date).toLocaleString("id-ID")} • Durasi{" "}
          {formatDuration(session.durationSeconds)}
        </span>
      </div>

      {/* Score Summary Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Hasil & Pembahasan (
              {session.mode === "full"
                ? "Full Simulation"
                : session.mode === "custom"
                  ? "Custom Simulation"
                  : session.mode}
              )
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Skor TOEFL ITP Anda</h1>
          </div>
          <div className="rounded-2xl bg-indigo-600 px-6 py-3 text-center text-white shadow-sm">
            <div className="text-xs font-medium text-indigo-100">Total Score (310–677)</div>
            <div className="text-4xl font-extrabold tracking-tight">{session.totalScore}</div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {(["listening", "structure", "reading"] as SectionType[]).map((sec) => {
            const raw = session.rawScores[sec];
            const total = session.totalQuestions[sec] || 0;
            const scaled = session.scaledScores[sec];
            const pct = total > 0 ? Math.round((raw / total) * 100) : 0;
            return (
              <div key={sec} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {sec}
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-slate-900">{scaled}</span>
                  <span className="text-xs font-medium text-slate-600">
                    {raw}/{total} benar ({pct}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "listening", "structure", "reading"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSectionFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                sectionFilter === tab
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab === "all" ? "Semua Section" : tab}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={onlyWrong}
            onChange={(e) => setOnlyWrong(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
          />
          Hanya tampilkan jawaban salah / kosong
        </label>
      </div>

      {/* Questions Breakdown */}
      <div className="space-y-4">
        {relevantQuestions.map((q) => {
          const userAns = session.userAnswers[q.id];
          const isCorrect = userAns === q.correctAnswer;
          const dialogue =
            q.dialogue ?? (q.audioGroupId ? groupDialogues[q.audioGroupId] : undefined);
          const showTranscript = Boolean(openTranscripts[q.id]);

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <span className="text-sm font-bold text-slate-900">{q.id}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {q.part}
                  </span>
                  <span className="text-xs text-slate-400">• {q.topic}</span>
                </div>

                <div className="text-xs font-semibold">
                  <span className="text-slate-500">Jawaban Anda: </span>
                  <span className={isCorrect ? "text-emerald-700" : "text-red-600"}>
                    {userAns ?? "Kosong"}
                  </span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="text-slate-500">Kunci: </span>
                  <span className="text-emerald-700">{q.correctAnswer}</span>
                </div>
              </div>

              {q.section === "listening" && q.audioUrl && (
                <div className="mb-4 space-y-2">
                  <AudioPlayer src={q.audioUrl} lockSeek={false} label={`Putar Ulang (${q.id})`} />
                  {dialogue && dialogue.length > 0 && (
                    <div>
                      <button
                        type="button"
                        onClick={() => toggleTranscript(q.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <FileAudio className="h-3.5 w-3.5 text-indigo-600" />
                        {showTranscript ? "Sembunyikan Transkrip Audio" : "Tampilkan Transkrip Audio"}
                        {showTranscript ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {showTranscript && (
                        <div className="mt-2 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                          {dialogue.map((line, idx) => (
                            <p key={idx}>
                              <span className="font-bold text-indigo-700">
                                {line.speaker === "M"
                                  ? "Man: "
                                  : line.speaker === "W"
                                    ? "Woman: "
                                    : "Narrator: "}
                              </span>
                              {line.text}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {q.errorSentence && (
                <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <ErrorSentence sentence={q.errorSentence} />
                </div>
              )}

              <p className="mb-3 text-sm font-semibold text-slate-900">{q.question}</p>

              <div className="mb-4 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const letter = opt.charAt(0);
                  const isKey = letter === q.correctAnswer;
                  const isUserPick = letter === userAns;
                  return (
                    <div
                      key={opt}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        isKey
                          ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-900"
                          : isUserPick
                            ? "border-red-300 bg-red-50 text-red-900"
                            : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {opt}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs leading-relaxed text-slate-800">
                <span className="font-bold text-indigo-800">Pembahasan: </span>
                {q.explanation}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
