import { NextResponse } from "next/server";
import { CASE_BY_ID } from "@/lib/data";
import { modelAvailable, rehearse } from "@/lib/llm/provider";
import type { Analysis } from "@/lib/types";

export async function POST(req: Request) {
  const { analysis, history, lang } = (await req.json()) as { analysis: Analysis; history: { role: "seller" | "buyer"; text: string }[]; lang: "en" | "zh" };
  if (!modelAvailable()) return NextResponse.json({ error: "no_model" }, { status: 503 });
  try { return NextResponse.json(await rehearse(analysis, CASE_BY_ID, history, lang)); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "failed" }, { status: 502 }); }
}
