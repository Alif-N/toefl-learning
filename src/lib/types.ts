export type SectionType = "listening" | "structure" | "reading";

export type ExamMode = "full" | "custom" | SectionType;

export type OptionLetter = "A" | "B" | "C" | "D";

export interface DialogueLine {
  speaker: "M" | "W" | "N";
  text: string;
}

export interface Passage {
  id: string;
  title: string;
  topic: string;
  content: string;
}

export interface Question {
  id: string;
  testId?: string;
  section: SectionType;
  part: string;
  audioGroupId?: string;
  audioUrl?: string;
  dialogue?: DialogueLine[];
  passageId?: string;
  errorSentence?: string;
  question: string;
  options: string[];
  correctAnswer: OptionLetter;
  explanation: string;
  topic: string;
}

export interface QuestionBank {
  passages: Passage[];
  questions: Question[];
}

export interface SectionScoreMap {
  listening: number;
  structure: number;
  reading: number;
}

export interface SessionResult {
  id: string;
  date: string;
  mode: ExamMode;
  rawScores: SectionScoreMap;
  totalQuestions: SectionScoreMap;
  scaledScores: SectionScoreMap;
  totalScore: number;
  durationSeconds: number;
  userAnswers: Record<string, OptionLetter>;
  questionIds?: string[];
}

export interface UserSettings {
  targetScore: number;
}

export interface BackupPayload {
  exportedAt: string;
  settings: UserSettings;
  history: SessionResult[];
  questions: QuestionBank;
}
