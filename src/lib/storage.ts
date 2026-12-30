import fs from "fs/promises";
import path from "path";
import type { QuestionBank, SessionResult, UserSettings } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const QUESTIONS_PATH = path.join(DATA_DIR, "questions.json");
const HISTORY_PATH = path.join(DATA_DIR, "history.json");
const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readQuestions(): Promise<QuestionBank> {
  try {
    const raw = await fs.readFile(QUESTIONS_PATH, "utf-8");
    return JSON.parse(raw) as QuestionBank;
  } catch {
    return { passages: [], questions: [] };
  }
}

export async function writeQuestions(bank: QuestionBank): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(QUESTIONS_PATH, JSON.stringify(bank, null, 2), "utf-8");
}

export async function readHistory(): Promise<SessionResult[]> {
  try {
    const raw = await fs.readFile(HISTORY_PATH, "utf-8");
    const parsed = JSON.parse(raw) as SessionResult[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function writeHistory(history: SessionResult[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(HISTORY_PATH, JSON.stringify(history, null, 2), "utf-8");
}

export async function appendHistory(session: SessionResult): Promise<SessionResult[]> {
  const existing = await readHistory();
  const updated = [...existing, session];
  await writeHistory(updated);
  return updated;
}

export async function deleteHistoryById(id: string): Promise<SessionResult[]> {
  const existing = await readHistory();
  const updated = existing.filter((item) => item.id !== id);
  await writeHistory(updated);
  return updated;
}

export async function clearHistory(): Promise<SessionResult[]> {
  await writeHistory([]);
  return [];
}

export async function readSettings(): Promise<UserSettings> {
  try {
    const raw = await fs.readFile(SETTINGS_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const targetScore =
      typeof parsed.targetScore === "number"
        ? Math.max(310, Math.min(677, Math.round(parsed.targetScore)))
        : 500;
    return { targetScore };
  } catch {
    return { targetScore: 500 };
  }
}

export async function writeSettings(settings: UserSettings): Promise<UserSettings> {
  await ensureDataDir();
  const sanitized: UserSettings = {
    targetScore: Math.max(310, Math.min(677, Math.round(settings.targetScore))),
  };
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(sanitized, null, 2), "utf-8");
  return sanitized;
}
