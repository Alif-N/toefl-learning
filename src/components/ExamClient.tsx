"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, Send } from "lucide-react";
import { AudioPlayer } from "@/components/AudioPlayer";
import { ErrorSentence } from "@/components/ErrorSentence";
import { REAL_TOEFL_COUNTS } from "@/lib/questionSelector";
import {
  SECTION_TIME_LIMITS_SECONDS,
  calculateTotalScore,
  convertRawToScaled,
  formatDuration,
} from "@/lib/scoring";
import { useTimer } from "@/lib/useTimer";
import type {
  ExamMode,
  OptionLetter,
  Question,
  QuestionBank,
  SectionType,
  SessionResult,
} from "@/lib/types";

interface ExamClientProps {
  bank: QuestionBank;
  mode: ExamMode;
  timeLimits?: Partial<Record<SectionType, number>>;
}

const SECTION_ORDER: SectionType[] = ["listening", "structure", "reading"];

const SECTION_LABELS: Record<SectionType, string> = {
  listening: "Section 1: Listening Comprehension",
  structure: "Section 2: Structure & Written Expression",
  reading: "Section 3: Reading Comprehension",
};

export function ExamClient({ bank, mode, timeLimits }: ExamClientProps) {
  const router = useRouter();
  const activeSections: SectionType[] = useMemo(() => {
    const present = SECTION_ORDER.filter((sec) =>
      bank.questions.some((q) => q.section === sec)
    );
    return present.length > 0 ? present : SECTION_ORDER;
  }, [bank.questions]);

  const getSectionTimeLimit = useCallback(
    (sec: SectionType) => {
      const customSec = timeLimits?.[sec];
      if (customSec && customSec > 0) return customSec;
      const count = bank.questions.filter((q) => q.section === sec).length;
      const standardCount = REAL_TOEFL_COUNTS[sec];
      if (count <= 0) return SECTION_TIME_LIMITS_SECONDS[sec];
      return Math.max(
        60,
        Math.round((count / standardCount) * SECTION_TIME_LIMITS_SECONDS[sec])
      );
    },
    [bank.questions, timeLimits]
  );

  const [sectionIdx, setSectionIdx] = useState(0);
  const currentSection = activeSections[sectionIdx];

  const sectionQuestions = useMemo(
    () => bank.questions.filter((q) => q.section === currentSection),
    [bank.questions, currentSection]
  );

  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionLetter>>({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const elapsedRef = useRef(0);
  const [showListeningIntro, setShowListeningIntro] = useState(currentSection === "listening");

  const currentQuestion: Question | undefined = sectionQuestions[questionIdx];

  const finishExam = useCallback(
    async (totalElapsed: number) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);

      const countSection = (sec: SectionType) => {
        const qs = bank.questions.filter((q) => q.section === sec);
        const correct = qs.filter((q) => answers[q.id] === q.correctAnswer).length;
        return { correct, total: qs.length };
      };

      const l = countSection("listening");
      const s = countSection("structure");
      const r = countSection("reading");

      const scaledScores = {
        listening: convertRawToScaled("listening", l.correct, l.total),
        structure: convertRawToScaled("structure", s.correct, s.total),
        reading: convertRawToScaled("reading", r.correct, r.total),
      };

      const session: SessionResult = {
        id: `session-${Date.now()}`,
        date: new Date().toISOString(),
        mode,
        rawScores: {
          listening: l.correct,
          structure: s.correct,
          reading: r.correct,
        },
        totalQuestions: {
          listening: l.total,
          structure: s.total,
          reading: r.total,
        },
        scaledScores,
        totalScore: calculateTotalScore(scaledScores),
        durationSeconds: totalElapsed,
        userAnswers: answers,
        questionIds: bank.questions.map((q) => q.id),
      };

      try {
        const res = await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(session),
        });
        if (!res.ok) {
          throw new Error("Gagal menyimpan hasil sesi");
        }
        router.replace(`/review/${session.id}`);
      } catch {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [answers, bank.questions, mode, router]
  );

  const handleSectionAdvance = useCallback(() => {
    if (sectionIdx < activeSections.length - 1) {
      const nextSection = activeSections[sectionIdx + 1];
      setSectionIdx((i) => i + 1);
      setQuestionIdx(0);
      resetTimer(getSectionTimeLimit(nextSection));
    } else {
      void finishExam(elapsedRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionIdx, activeSections, finishExam, getSectionTimeLimit]);

  const { remainingSeconds, elapsedSeconds, resetTimer } = useTimer({
    initialSeconds: getSectionTimeLimit(currentSection),
    running: !submitting,
    onExpire: handleSectionAdvance,
  });

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  const currentPassage = useMemo(() => {
    if (!currentQuestion?.passageId) return undefined;
    return bank.passages.find((p) => p.id === currentQuestion.passageId);
  }, [bank.passages, currentQuestion]);

  const selectOption = (letter: OptionLetter) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: letter }));
  };

  if (!currentQuestion) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
        Tidak ada soal pada section ini.
      </div>
    );
  }

  const isLastQuestionInSection = questionIdx === sectionQuestions.length - 1;
  const isLastSection = sectionIdx === activeSections.length - 1;

  const questionCard = (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {currentQuestion.part}
            </span>
            <span className="ml-2 text-xs text-slate-500">
              Soal {questionIdx + 1} dari {sectionQuestions.length}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-400">{currentQuestion.id}</span>
        </div>

        {/* Listening Audio Player */}
        {currentQuestion.section === "listening" && currentQuestion.audioUrl && (
          <div className="mb-5">
            <AudioPlayer
              src={currentQuestion.audioUrl}
              lockSeek={mode === "full"}
              maxPlays={mode === "full" ? 1 : 3}
              label={
                currentQuestion.audioGroupId
                  ? `${currentQuestion.part} (Audio Grup)`
                  : `Audio Soal ${questionIdx + 1}`
              }
            />
          </div>
        )}

        {/* Structure Error Recognition Sentence */}
        {currentQuestion.errorSentence && (
          <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <ErrorSentence
              sentence={currentQuestion.errorSentence}
              selectedAnswer={answers[currentQuestion.id]}
              onSelect={selectOption}
            />
            <p className="mt-2 text-xs text-slate-500">
              Klik langsung pada kata bergaris bawah atau pilih A, B, C, D di bawah.
            </p>
          </div>
        )}

        {/* Question Prompt */}
        <h2 className="mb-5 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
          {currentQuestion.errorSentence
            ? "Identify the incorrect underlined part (A, B, C, or D):"
            : currentQuestion.question}
        </h2>

        {/* Options */}
        <div className="space-y-2.5">
          {currentQuestion.options.map((opt) => {
            const letter = opt.charAt(0) as OptionLetter;
            const selected = answers[currentQuestion.id] === letter;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => selectOption(letter)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition sm:text-base ${
                  selected
                    ? "border-indigo-600 bg-indigo-50 font-medium text-indigo-950 ring-1 ring-indigo-600"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    selected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {letter}
                </span>
                <span>{opt.replace(/^[A-D]\.\s*/, "")}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setQuestionIdx((i) => Math.max(0, i - 1))}
          disabled={questionIdx === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:gap-1.5 sm:px-3.5 sm:text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          Sebelumnya
        </button>

        {isLastQuestionInSection ? (
          <button
            type="button"
            onClick={() =>
              isLastSection ? void finishExam(elapsedSeconds) : handleSectionAdvance()
            }
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50 sm:px-4 sm:text-sm"
          >
            {isLastSection ? (
              <>
                <Send className="h-4 w-4" />
                {submitting ? "Menyimpan..." : "Selesai & Lihat Skor"}
              </>
            ) : (
              <>
                Lanjut Section Berikutnya
                <ChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setQuestionIdx((i) => Math.min(sectionQuestions.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Selanjutnya
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Exam Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            {mode === "full"
              ? "Full TOEFL ITP Simulation"
              : mode === "custom"
                ? "Custom Simulation"
                : "Section Practice"}
          </div>
          <h1 className="text-base font-bold text-slate-900 sm:text-lg">
            {SECTION_LABELS[currentSection]}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold ${
              remainingSeconds <= 120
                ? "bg-red-50 text-red-700"
                : "bg-slate-100 text-slate-800"
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatDuration(remainingSeconds)}
          </div>
          <button
            type="button"
            onClick={() => void finishExam(elapsedSeconds)}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <CheckCircle2 className="h-4 w-4" />
            Akhiri Sesi
          </button>
        </div>
      </div>

      {/* Listening Intro Audio (played once at the start of Listening section) */}
      {currentSection === "listening" && showListeningIntro && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Petunjuk Section 1 (Diputar 1 Kali di Awal)
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Listening Comprehension Directions
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowListeningIntro(false)}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Mulai Soal →
            </button>
          </div>
          <audio
            src="/audio/L-INTRO.mp3"
            controls
            autoPlay
            onEnded={() => setShowListeningIntro(false)}
            className="w-full"
          />
          <p className="mt-2 text-xs text-slate-600">
            Audio arahan akan diputar sekali di awal. Setelah selesai (atau klik <strong>Mulai Soal</strong>), Anda akan langsung masuk ke Soal 1.
          </p>
        </div>
      )}

      {/* Main Content: Split-screen for Reading, Single focused column for Listening/Structure */}
      {currentSection === "reading" && currentPassage ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <article className="max-h-[45vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:max-h-[72vh]">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-700">
              {currentPassage.topic}
            </div>
            <h2 className="mb-4 text-xl font-bold text-slate-900">{currentPassage.title}</h2>
            <div className="space-y-4 text-[15px] leading-7 text-slate-700">
              {currentPassage.content.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </article>
          <div>{questionCard}</div>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">{questionCard}</div>
      )}

      {/* Question Number Navigator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-2 text-xs font-medium text-slate-500">Navigasi Soal</div>
        <div className="flex flex-wrap gap-1.5">
          {sectionQuestions.map((q, idx) => {
            const answered = Boolean(answers[q.id]);
            const active = idx === questionIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuestionIdx(idx)}
                className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white ring-2 ring-indigo-300"
                    : answered
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
