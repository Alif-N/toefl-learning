import { NextResponse } from "next/server";
import { readSettings, writeSettings } from "@/lib/storage";
import type { UserSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await readSettings();
    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to read settings", detail: String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<UserSettings>;
    if (typeof body.targetScore !== "number" || Number.isNaN(body.targetScore)) {
      return NextResponse.json(
        { error: "targetScore must be a valid number between 310 and 677" },
        { status: 400 }
      );
    }
    const saved = await writeSettings({ targetScore: body.targetScore });
    return NextResponse.json(saved);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to save settings", detail: String(error) },
      { status: 500 }
    );
  }
}
