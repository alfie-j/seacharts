import { NextResponse } from "next/server";
import { CASES } from "@/lib/data";
import { extractDeal } from "@/lib/extract/rules";
import { modelAvailable, modelHazards, provider, readDeal } from "@/lib/llm/provider";
import { analyse, combineWithModel } from "@/lib/match";
import { zhihuConfigured } from "@/lib/zhihu";

export async function POST(req: Request) {
  const { text } = (await req.json()) as { text?: string };
  if (!text || text.trim().length < 20) return NextResponse.json({ error: "Paste at least a few lines of the deal papers." }, { status: 400 });
  let deal = extractDeal(text);
  let hazards: string[] | null = null;
  let note: string | null = null;
  if (modelAvailable()) {
    const [d, h] = await Promise.allSettled([readDeal(text), modelHazards(text)]);
    if (d.status === "fulfilled") deal = d.value;
    if (h.status === "fulfilled") hazards = h.value;
    if (d.status === "rejected" || h.status === "rejected") note = "The model did not answer in full; part of this chart comes from the rules reader only.";
  }
  const base = analyse(deal, CASES);
  const analysis = hazards ? combineWithModel(base, hazards) : base;
  return NextResponse.json({ analysis, llm: deal.extractor === "llm+rules" || !!hazards, provider: provider(), combined: !!hazards, zhihu: zhihuConfigured(), note });
}
