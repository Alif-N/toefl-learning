#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const QUESTIONS_PATH = path.join(ROOT, "data", "questions.json");
const PUBLIC_AUDIO_DIR = path.join(ROOT, "public", "audio");
const GEMINI_MODEL = "gemini-3.8-flash-tts";

const GEMINI_VOICES = {
  M: "Puck",
  W: "Kore",
  N: "Charon",
};

const EDGE_VOICES = {
  M: "en-US-AndrewNeural",
  W: "en-US-EmmaNeural",
  N: "en-US-GuyNeural",
};

const FORCE = process.argv.includes("--force");
const EDGE_ONLY =
  process.argv.includes("--edge-only") ||
  process.argv.includes("--engine=edge") ||
  process.env.TTS_ENGINE === "edge";

async function loadEnvLocal() {
  try {
    const envPath = path.join(ROOT, ".env.local");
    const content = await fs.readFile(envPath, "utf-8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env.local is optional if GEMINI_API_KEY is already in system environment
  }
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function synthesizeWithGemini(text, speaker, outWavPath, apiKey) {
  const voiceName = GEMINI_VOICES[speaker] ?? "Puck";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const prompt = `Read verbatim in a clear, neutral American English TOEFL exam voice:\n${text}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini TTS HTTP ${res.status}: ${errBody.slice(0, 160)}`);
  }

  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part?.inlineData?.data) {
    throw new Error("Gemini TTS response did not contain audio inlineData");
  }

  const mimeType = part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
  const buffer = Buffer.from(part.inlineData.data, "base64");
  const rawPath = `${outWavPath}.raw`;
  await fs.writeFile(rawPath, buffer);

  try {
    if (mimeType.toLowerCase().includes("pcm") || mimeType.toLowerCase().includes("l16")) {
      const rateMatch = mimeType.match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? rateMatch[1] : "24000";
      await execFileAsync("ffmpeg", [
        "-y",
        "-f",
        "s16le",
        "-ar",
        sampleRate,
        "-ac",
        "1",
        "-i",
        rawPath,
        "-ar",
        "24000",
        "-ac",
        "1",
        outWavPath,
      ]);
    } else {
      await execFileAsync("ffmpeg", [
        "-y",
        "-i",
        rawPath,
        "-ar",
        "24000",
        "-ac",
        "1",
        outWavPath,
      ]);
    }
  } finally {
    await fs.rm(rawPath, { force: true });
  }
}

async function synthesizeWithEdgeTts(text, speaker, outWavPath) {
  const voice = EDGE_VOICES[speaker] ?? "en-US-AndrewNeural";
  const tempMp3 = `${outWavPath}.edge.mp3`;

  try {
    await execFileAsync("edge-tts", ["--voice", voice, "--text", text, "--write-media", tempMp3]);
    await execFileAsync("ffmpeg", [
      "-y",
      "-i",
      tempMp3,
      "-ar",
      "24000",
      "-ac",
      "1",
      outWavPath,
    ]);
  } finally {
    await fs.rm(tempMp3, { force: true });
  }
}

async function createSilenceWav(durationSec, outWavPath) {
  await execFileAsync("ffmpeg", [
    "-y",
    "-f",
    "lavfi",
    "-i",
    "anullsrc=r=24000:cl=mono",
    "-t",
    String(durationSec),
    outWavPath,
  ]);
}

async function concatToMp3(wavPaths, finalMp3Path) {
  const listPath = `${finalMp3Path}.concat.txt`;
  const lines = wavPaths.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`);
  await fs.writeFile(listPath, lines.join("\n"), "utf-8");

  try {
    await execFileAsync("ffmpeg", [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listPath,
      "-af",
      "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-ac",
      "1",
      "-ar",
      "24000",
      "-b:a",
      "128k",
      finalMp3Path,
    ]);
  } finally {
    await fs.rm(listPath, { force: true });
  }
}

/**
 * Generates all turns of a track using a single consistent engine (never mixes Gemini + edge-tts).
 */
async function generateTrackSegments(dialogue, tmpDir, engine, apiKey) {
  const shortSilence = path.join(tmpDir, "silence-short.wav");
  const narratorSilence = path.join(tmpDir, "silence-narrator.wav");
  await createSilenceWav(0.65, shortSilence);
  await createSilenceWav(1.0, narratorSilence);

  const segments = [];
  for (let i = 0; i < dialogue.length; i++) {
    const turn = dialogue[i];
    const segPath = path.join(tmpDir, `turn-${engine}-${String(i).padStart(2, "0")}.wav`);

    if (engine === "gemini") {
      await synthesizeWithGemini(turn.text, turn.speaker, segPath, apiKey);
    } else {
      await synthesizeWithEdgeTts(turn.text, turn.speaker, segPath);
    }

    if (i > 0) {
      const prev = dialogue[i - 1];
      const useLongPause = turn.speaker === "N" || prev.speaker === "N";
      segments.push(useLongPause ? narratorSilence : shortSilence);
    }
    segments.push(segPath);
  }
  return segments;
}

async function main() {
  await loadEnvLocal();
  await fs.mkdir(PUBLIC_AUDIO_DIR, { recursive: true });

  const apiKey = process.env.GEMINI_API_KEY;
  const preferGemini = !EDGE_ONLY && Boolean(apiKey);

  console.log(
    `Engine mode: ${preferGemini ? "gemini (fallback: edge-tts per-track)" : "edge-tts only"} | Force=${FORCE}`
  );

  const raw = await fs.readFile(QUESTIONS_PATH, "utf-8");
  const bank = JSON.parse(raw);

  // Deduplicate by audioUrl so grouped passages (Part B / Part C) are generated once
  const jobs = new Map();
  jobs.set("/audio/L-INTRO.mp3", {
    id: "L-INTRO",
    audioUrl: "/audio/L-INTRO.mp3",
    dialogue: [
      {
        speaker: "N",
        text: "Section One: Listening Comprehension. In this section of the test, you will have an opportunity to demonstrate your ability to understand conversations and talks in English. There are three parts to this section: Part A, short dialogues; Part B, longer conversations; and Part C, short talks. Listen carefully to each recording and choose the best answer to each question.",
      },
    ],
  });
  for (const q of bank.questions || []) {
    if (q.section === "listening" && q.audioUrl && Array.isArray(q.dialogue) && q.dialogue.length > 0) {
      if (!jobs.has(q.audioUrl)) {
        jobs.set(q.audioUrl, { id: q.audioGroupId || q.id, audioUrl: q.audioUrl, dialogue: q.dialogue });
      }
    }
  }

  console.log(`Found ${jobs.size} unique Listening audio track(s).`);

  for (const job of jobs.values()) {
    const fileName = path.basename(job.audioUrl);
    const outPath = path.join(PUBLIC_AUDIO_DIR, fileName);

    if (!FORCE && (await fileExists(outPath))) {
      console.log(`[SKIP] ${fileName} already exists.`);
      continue;
    }

    console.log(`[GEN] ${fileName} (${job.dialogue.length} turn(s))...`);
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "toefl-tts-"));

    try {
      let segments;
      let usedEngine = preferGemini ? "gemini" : "edge-tts";

      if (preferGemini) {
        try {
          segments = await generateTrackSegments(job.dialogue, tmpDir, "gemini", apiKey);
        } catch (err) {
          usedEngine = "edge-tts";
          console.warn(
            `  [FALLBACK TRACK] ${fileName} -> switching entire track to edge-tts (${err.message})`
          );
          segments = await generateTrackSegments(job.dialogue, tmpDir, "edge-tts", null);
        }
      } else {
        segments = await generateTrackSegments(job.dialogue, tmpDir, "edge-tts", null);
      }

      await concatToMp3(segments, outPath);
      console.log(`[DONE] public/audio/${fileName} (${usedEngine})`);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  }

  console.log("Audio generation complete.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
