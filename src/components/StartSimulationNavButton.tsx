"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { SimulationModal } from "@/components/SimulationModal";
import type { SectionScoreMap } from "@/lib/types";

interface StartSimulationNavButtonProps {
  totalBankCounts: SectionScoreMap;
}

export function StartSimulationNavButton({
  totalBankCounts,
}: StartSimulationNavButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700 sm:px-3.5 sm:text-sm"
      >
        <BookOpen className="h-4 w-4 shrink-0" />
        Mulai Simulasi
      </button>

      {open && (
        <SimulationModal
          open={open}
          onClose={() => setOpen(false)}
          totalBankCounts={totalBankCounts}
          initialSection="all"
        />
      )}
    </>
  );
}
