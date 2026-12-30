"use client";

import React from "react";

interface ErrorSentenceProps {
  sentence: string;
}

/**
 * Parses tokens like [A:migratory birds] and renders them underlined with A/B/C/D labels.
 */
export function ErrorSentence({ sentence }: ErrorSentenceProps) {
  const parts = sentence.split(/(\[[A-D]:[^\]]+\])/g);

  return (
    <p className="text-base leading-9 text-slate-900 sm:text-lg sm:leading-10">
      {parts.map((part, idx) => {
        const match = part.match(/^\[([A-D]):([^\]]+)\]$/);
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const [, letter, text] = match;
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
