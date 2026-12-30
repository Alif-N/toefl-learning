import { NextResponse } from "next/server";
import { appendHistory, clearHistory, deleteHistoryById, readHistory } from "@/lib/storage";
import type { SessionResult } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const history = await readHistory();
    return NextResponse.json(history);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to read history", detail: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = (await request.json()) as SessionResult;
    if (!session || !session.id || !session.mode) {
      return NextResponse.json(
        { error: "Invalid session payload" },
        { status: 400 }
      );
    }
    const updated = await appendHistory(session);
    return NextResponse.json({ session, totalSessions: updated.length }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to save session", detail: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all");

    if (all === "true") {
      const updated = await clearHistory();
      return NextResponse.json({ ok: true, history: updated });
    }

    if (!id) {
      return NextResponse.json(
        { error: "Missing query parameter: id or all=true" },
        { status: 400 }
      );
    }

    const updated = await deleteHistoryById(id);
    return NextResponse.json({ ok: true, history: updated });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete history", detail: String(error) },
      { status: 500 }
    );
  }
}
