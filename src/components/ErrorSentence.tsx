"use client";

import React from "react";
import type { OptionLetter } from "@/lib/types";

interface ErrorSentenceProps {
  sentence: string;
  selectedAnswer?: OptionLetter;
  onSelect?: (letter: OptionLetter) => void;
}

/**
 * Parses tokens like [A:migratory birds] and renders them underlined with A/B/C/D labels.
 * When `onSelect` is provided, each underlined segment is directly clickable.
 */
export function ErrorSentence({
  sentence,
  selectedAnswer,
  onSelect,
}: ErrorSentenceProps) {
  const parts = sentence.split(/(\[[A-D]:[^\]]+\])/g);

  return (
    <p className="text-base leading-10 text-slate-900 sm:text-lg sm:leading-11">
      {parts.map((part, idx) => {
        const match = part.match(/^\[([A-D]):([^\]]+)\]$/);
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const [, rawLetter, text] = match;
        const letter = rawLetter as OptionLetter;
        const isSelected = selectedAnswer === letter;

        if (onSelect) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(letter)}
              className={`mx-0.5 inline-flex flex-col items-center rounded-md px-1 py-0.5 align-baseline transition ${
                isSelected
                  ? "bg-indigo-100 ring-2 ring-indigo-500"
                  : "hover:bg-indigo-50"
              }`}
              title={`Pilih ${letter}: ${text}`}
            >
              <span
                className={`border-b-2 px-0.5 font-medium ${
                  isSelected
                    ? "border-indigo-700 text-indigo-950"
                    : "border-indigo-600 text-slate-900"
                }`}
              >
                {text}
              </span>
              <span
                className={`mt-0.5 text-[11px] font-bold leading-none ${
                  isSelected ? "text-indigo-800" : "text-indigo-600"
                }`}
              >
                {letter}
              </span>
            </button>
          );
        }

        return (
          <span key={idx} className="mx-0.5 inline-flex flex-col items-center align-baseline">
            <span className="border-b-2 border-indigo-600 px-0.5 font-medium text-slate-900">
              {text}
            </span>
            <span className="mt-0.5 text-[11px] font-bold leading-none text-indigo-700">
              {letter}
            </span>
          </span>
        );
      })}
    </p>
  );
}
