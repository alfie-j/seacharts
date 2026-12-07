import { NextResponse } from "next/server";
import { zhida, zhihuConfigured, ZhihuError } from "@/lib/zhihu";

/** Asks Zhihu Direct Answer a market question. Costs one call of a small daily quota. */
export async function POST(req: Request) {
  const { question } = (await req.json()) as { question?: string };
  if (!question) return NextResponse.json({ error: "No question." }, { status: 400 });
  if (!zhihuConfigured()) return NextResponse.json({ error: "no_secret" }, { status: 503 });
  try { return NextResponse.json({ answer: await zhida(question) }); }
  catch (e) {
    const code = e instanceof ZhihuError ? e.code : "failed";
    return NextResponse.json({ error: code === 30001 || code === 30002 ? "quota" : String(code) }, { status: 502 });
  }
}
