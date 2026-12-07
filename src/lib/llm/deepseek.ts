/**
 * DeepSeek client (OpenAI-compatible chat API).
 * Needs DEEPSEEK_API_KEY. Behind a proxy that injects the real key for api.deepseek.com,
 * set DEEPSEEK_API_KEY=proxy-injected and NODE_USE_ENV_PROXY=1.
 */
import { z } from "zod";
import { extractDeal } from "../extract/rules";
import { COUNTRIES, REEF_BY_ID, SIGNAL_BY_ID } from "../taxonomy";
import { LlmDealSchema, REEF_IDS, type Analysis, type DealState, type TradeCase } from "../types";
import { briefing, dealLine, MARKETS, norm, SIGNAL_GUIDE } from "./prompts";

const BASE = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
export const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL ?? "deepseek-flash";

export function deepseekAvailable(): boolean {
  return !!process.env.DEEPSEEK_API_KEY;
}

export interface ChatResult { content: string; usage?: { prompt_tokens: number; completion_tokens: number } }

/** One chat call that must return a JSON object. Retries on network errors, 429 and 5xx. */
export async function chatJSON(system: string, user: string, opts: { model?: string; maxTokens?: number } = {}): Promise<{ json: unknown; usage?: ChatResult["usage"] }> {
  const body = {
    model: opts.model ?? DEEPSEEK_MODEL,
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
    response_format: { type: "json_object" },
    max_tokens: opts.maxTokens ?? 16000,
  };
  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(300_000),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`DeepSeek HTTP ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`DeepSeek HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`), { fatal: true });
      const data = (await res.json()) as { choices: { message: { content: string } }[]; usage?: ChatResult["usage"] };
      const content = data.choices?.[0]?.message?.content ?? "";
      return { json: JSON.parse(content), usage: data.usage };
    } catch (e) {
      lastErr = e;
      if ((e as { fatal?: boolean }).fatal) break;
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
  throw lastErr;
}

const HAZARD_LIST = REEF_IDS.map((id) => `${id}: ${REEF_BY_ID[id].how.en}`).join("\n");

/**
 * The plain-model baseline: the same text and the same list of hazard types, but no signal vocabulary
 * and no case base. Returns hazard ids, most likely first.
 */
export async function plainHazardsDS(text: string, model?: string): Promise<string[]> {
  const system =
    "You assess an export deal for a small Chinese exporter. The text describes the deal so far (it may be an email, notes or a narrative). " +
    "From the list below, return the hazard types this deal is exposed to, most likely first. Include only hazards the text gives a reason to expect. " +
    'Return JSON: {"hazards": [hazard ids]}. Return an empty list if none apply.\n\n' + HAZARD_LIST;
  const { json } = await chatJSON(system, text, { model });
  const out = z.object({ hazards: z.array(z.string()) }).safeParse(json);
  return out.success ? out.data.hazards.filter((h) => (REEF_IDS as readonly string[]).includes(h)) : [];
}

/**
 * DeepSeek reads the deal papers; its signals are merged with the rules reader's. A model signal is kept
 * only if its quote appears verbatim in the papers (ignoring whitespace and punctuation width).
 */
export async function extractDealDS(text: string, model?: string): Promise<DealState> {
  const base = extractDeal(text);
  const system =
    "You read an exporter's deal papers (inquiries, chat logs, invoices, contracts, letter-of-credit drafts, or a narrative of a deal so far; Chinese and English mixed) " +
    "for a tool that warns small exporters about trade risks. Your output feeds a precedent matcher, so describe only what the text shows. " +
    "For each signal you assign, give a quote copied character for character from the text; signals without an exact quote are discarded downstream. " +
    "Assign a signal only when the text shows it for this deal, not when it merely discusses the topic in general.\n\n" +
    `Signals:\n${SIGNAL_GUIDE}\n\nMarket codes: ${MARKETS}. Use the code for the buyer's country, or null.\n` +
    "Stage is how far the deal has got: inquiry, vetting, sample, terms, production, shipping, arrival, payment.\n\n" +
    'Return JSON with exactly these keys: {"product": string|null, "quantity": string|null, "market": string|null, "incoterm": string|null, "payment": string|null, ' +
    '"depositPct": number|null, "stage": string, "signals": [{"id": string, "quote": string, "confidence": number between 0 and 1}]}';
  const { json } = await chatJSON(system, `<deal_papers>\n${text}\n</deal_papers>`, { model });
  const parsed = LlmDealSchema.safeParse(json);
  if (!parsed.success) return base;
  const out = parsed.data;
  const haystack = norm(text);
  const signals = [...base.signals];
  for (const s of out.signals) {
    const def = SIGNAL_BY_ID[s.id];
    if (!def?.patterns) continue;
    if (!s.quote || !haystack.includes(norm(s.quote))) continue;
    const existing = signals.find((x) => x.id === s.id);
    const confidence = Math.max(0.3, Math.min(1, s.confidence));
    if (existing) { existing.by = "llm"; existing.evidence = s.quote; existing.confidence = Math.max(existing.confidence, confidence); }
    else signals.push({ id: s.id, evidence: s.quote, quoted: true, confidence, by: "llm" });
  }
  for (const s of signals) if (s.by === "rules") s.confidence = 0.45;
  const market = out.market && COUNTRIES.some((c) => c.code === out.market) ? out.market : base.market;
  return { ...base, product: out.product ?? base.product, quantity: out.quantity ?? base.quantity, market, incoterm: out.incoterm ?? base.incoterm,
    payment: out.payment ?? base.payment, depositPct: out.depositPct ?? base.depositPct, stage: out.stage, signals, extractor: "llm+rules" };
}

/** Drafts the seller's next message to the buyer, in the buyer's language. */
export async function draftReplyDS(text: string, a: Analysis, cases: Record<string, TradeCase>): Promise<string> {
  const system =
    "You draft the next message a small Chinese exporter sends to an overseas buyer. The exporter wants the order and also wants to avoid the risks listed. " +
    "Write in the language the buyer used. Be warm and businesslike, keep it under 220 words, and build in the countermeasures as ordinary commercial terms " +
    'without accusing the buyer of anything or mentioning fraud. Ask for any missing basics. Return JSON: {"reply": string}.';
  const { json } = await chatJSON(system, `Deal papers:\n${text}\n\nDeal: ${dealLine(a.deal)}\nMissing: ${a.deal.missing.map((x) => x.en).join(", ") || "nothing"}\n\nRisks and countermeasures:\n${briefing(a, cases) || "No risks flagged."}`);
  const out = z.object({ reply: z.string() }).safeParse(json);
  if (!out.success) throw new Error("DeepSeek returned no reply.");
  return out.data.reply.trim();
}

/** One turn of negotiation practice: the buyer answers, and the captain explains the subtext to the seller. */
export async function rehearseDS(a: Analysis, cases: Record<string, TradeCase>, history: { role: "seller" | "buyer"; text: string }[], lang: "en" | "zh") {
  const system =
    "This is negotiation practice for a small exporter. You play two parts.\n" +
    "`buyer`: the overseas buyer in this deal, replying to the seller's last message in the language the buyer actually wrote in, which is English if the deal papers and conversation are in English. He wants the terms that are easiest for him and pushes back the way buyers in the precedents did: appeals to trust, to what other suppliers accept, to urgency. He concedes when the seller holds a term firmly and gives him a face-saving reason. Two to four sentences.\n" +
    `\`captain\`: a veteran exporter speaking privately to the seller in ${lang === "zh" ? "Chinese" : "English"}. Say what the buyer's reply really means and what to say next, citing a precedent where one fits. Two or three sentences.\n` +
    'Return JSON: {"buyer": string, "captain": string}.';
  const { json } = await chatJSON(system, `Deal: ${dealLine(a.deal)}\n\nRisks, precedents and countermeasures:\n${briefing(a, cases) || "none"}\n\nConversation so far:\n${history.map((h) => `${h.role}: ${h.text}`).join("\n")}`, { model: "deepseek-flash" });
  const out = z.object({ buyer: z.string(), captain: z.string() }).safeParse(json);
  if (!out.success) throw new Error("DeepSeek returned an unexpected rehearsal turn.");
  return out.data;
}
