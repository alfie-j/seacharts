import { NextResponse } from "next/server";
import { draftReplyTemplate } from "@/lib/actions";
import { CASE_BY_ID } from "@/lib/data";
import { draftReply, modelAvailable } from "@/lib/llm/provider";
import type { Analysis } from "@/lib/types";

export async function POST(req: Request) {
  const { text, analysis } = (await req.json()) as { text: string; analysis: Analysis };
  if (modelAvailable()) {
    try { return NextResponse.json({ reply: await draftReply(text, analysis, CASE_BY_ID), by: "model" }); }
    catch { /* fall through to the template */ }
  }
  return NextResponse.json({ reply: draftReplyTemplate(analysis), by: "template" });
}
