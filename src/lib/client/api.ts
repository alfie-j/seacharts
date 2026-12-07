/**
 * How the main screen gets its results.
 *
 * Normal build: calls the server routes, which use DeepSeek and Zhihu when keys are set.
 * Static build (NEXT_PUBLIC_STATIC=1, the public GitHub Pages demo): no server and no keys.
 * Pasted deals are read in the browser by the rules reader; the built-in sample deals show
 * DeepSeek results saved ahead of time by `npm run save-samples`, and say so.
 */
import { draftReplyTemplate } from "@/lib/actions";
import { CASES } from "@/lib/data";
import { SAMPLES } from "@/lib/data/samples";
import savedRuns from "@/lib/data/samples-saved.json";
import { extractDeal } from "@/lib/extract/rules";
import { analyse } from "@/lib/match";
import type { Analysis } from "@/lib/types";

export const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";

export interface SavedRun {
  sample: string;
  model: string;
  savedAt: string;
  analysis: Analysis;
  reply: string | null;
}

export interface ChartResult {
  analysis: Analysis;
  llm: boolean;
  provider: string | null;
  combined: boolean;
  note: string | null;
  /** Date of the saved model run when the result was not computed live. */
  savedAt?: string;
}

const RUNS = savedRuns as unknown as SavedRun[];

function savedFor(text: string): SavedRun | null {
  const sample = SAMPLES.find((s) => s.text.trim() === text.trim());
  return sample ? RUNS.find((r) => r.sample === sample.id) ?? null : null;
}

async function post<T>(path: string, body: unknown): Promise<{ ok: boolean; status: number; json: T }> {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, status: res.status, json: (await res.json()) as T };
}

export async function chartDeal(text: string): Promise<ChartResult> {
  if (!STATIC) {
    const { ok, json } = await post<ChartResult & { error?: string }>("/api/analyze", { text });
    if (!ok) throw new Error(json.error ?? "Request failed");
    return json;
  }
  if (text.trim().length < 20) throw new Error("Paste at least a few lines of the deal papers.");
  const run = savedFor(text);
  if (run) return { analysis: run.analysis, llm: true, provider: run.model, combined: true, note: null, savedAt: run.savedAt };
  return { analysis: analyse(extractDeal(text), CASES), llm: false, provider: null, combined: false, note: null };
}

export async function draftReplyFor(text: string, analysis: Analysis): Promise<{ reply: string; by: "model" | "saved" | "template" }> {
  if (!STATIC) return (await post<{ reply: string; by: "model" | "template" }>("/api/reply", { text, analysis })).json;
  const run = savedFor(text);
  if (run?.reply) return { reply: run.reply, by: "saved" };
  return { reply: draftReplyTemplate(analysis), by: "template" };
}

export async function rehearseTurn(analysis: Analysis, history: { role: "seller" | "buyer"; text: string }[], lang: "en" | "zh"):
  Promise<{ status: "ok"; buyer: string; captain: string } | { status: "no_model" } | { status: "error"; error: string }> {
  if (STATIC) return { status: "no_model" };
  const { ok, status, json } = await post<{ buyer: string; captain: string; error?: string }>("/api/rehearse", { analysis, history, lang });
  if (status === 503) return { status: "no_model" };
  if (!ok) return { status: "error", error: json.error ?? "failed" };
  return { status: "ok", buyer: json.buyer, captain: json.captain };
}

export async function askZhihu(question: string): Promise<{ answer: string } | { error: string }> {
  if (STATIC) return { error: "static" };
  try {
    const { ok, json } = await post<{ answer: string; error?: string }>("/api/context", { question });
    return ok ? { answer: json.answer } : { error: json.error ?? "failed" };
  } catch { return { error: "unreachable" }; }
}
