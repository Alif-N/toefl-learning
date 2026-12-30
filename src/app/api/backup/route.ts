import { NextResponse } from "next/server";
import {
  readHistory,
  readQuestions,
  readSettings,
  writeHistory,
  writeQuestions,
  writeSettings,
} from "@/lib/storage";
import type { BackupPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, history, questions] = await Promise.all([
      readSettings(),
      readHistory(),
      readQuestions(),
    ]);

    const payload: BackupPayload = {
      exportedAt: new Date().toISOString(),
      settings,
      history,
      questions,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="toefl-itp-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to export backup", detail: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Partial<BackupPayload>;

    if (payload.settings && typeof payload.settings.targetScore === "number") {
      await writeSettings(payload.settings);
    }
    if (Array.isArray(payload.history)) {
      await writeHistory(payload.history);
    }
    if (
      payload.questions &&
      Array.isArray(payload.questions.questions) &&
      Array.isArray(payload.questions.passages)
    ) {
      await writeQuestions(payload.questions);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to import backup", detail: String(error) },
      { status: 500 }
    );
  }
}
