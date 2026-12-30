import { NextResponse } from "next/server";
import { readQuestions, writeQuestions } from "@/lib/storage";
import type { QuestionBank } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const bank = await readQuestions();
    return NextResponse.json(bank);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to read questions", detail: String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<QuestionBank>;
    if (!Array.isArray(body.questions) || !Array.isArray(body.passages)) {
      return NextResponse.json(
        { error: "Invalid question bank format: expected { passages: [], questions: [] }" },
        { status: 400 }
      );
    }
    const bank: QuestionBank = {
      passages: body.passages,
      questions: body.questions,
    };
    await writeQuestions(bank);
    return NextResponse.json(bank);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to save questions", detail: String(error) },
      { status: 500 }
    );
  }
}
