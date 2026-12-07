import { COUNTRIES, COUNTRY_BY_CODE, INDUSTRIES, SIGNALS } from "../taxonomy";
import { STAGES, type Bi, type DealState, type DetectedSignal, type StageId } from "../types";

const NEGATION = /(没有?|未|不|无|别|not|no|without|never)\s?.{0,6}$/i;

/** Sentence around a match, trimmed so it can be shown and highlighted. */
function sentenceAt(text: string, index: number, length: number): string {
  const stop = /[。！？!?\n；;]/;
  let a = index;
  while (a > 0 && !stop.test(text[a - 1]) && index - a < 90) a--;
  let b = index + length;
  while (b < text.length && !stop.test(text[b]) && b - index < 110) b++;
  return text.slice(a, b).trim();
}

function firstMatch(text: string, patterns: RegExp[]): RegExpExecArray | null {
  let best: RegExpExecArray | null = null;
  for (const p of patterns) {
    const m = new RegExp(p.source, p.flags.replace("g", "")).exec(text);
    if (m && (!best || m.index < best.index)) best = m;
  }
  return best;
}

const STAGE_CUES: [StageId, RegExp][] = [
  ["payment", /逾期|拖欠|尾款.{0,8}(迟迟|一直|还没)|催款|overdue|still unpaid|past due/i],
  ["arrival", /(已经?|早就)?到港|货到了|已被?提走|滞港|arrived at|landed|at (the )?destination port/i],
  ["shipping", /已(经)?(装船|发货|出运|开船)|船开后|货物?(顺利)?(开船|上船|出运)|提单(也)?(顺利)?签出|shipped|on board|vessel (sailed|departed)|在途|快到港|明天到港|(ship|vessel) (arrives|will arrive|is arriving|arriving)/i],
  ["production", /生产中|已(经)?(投产|排产)|货做好了|定金(已|先)?(到|收)|in production|deposit received/i],
  ["terms", /合同|形式发票|\bPI\b|付款方式|信用证|proforma|contract|payment terms?|L\/C/i],
  ["sample", /样品|samples?/i],
];

export function detectStage(text: string): StageId {
  for (const [stage, cue] of STAGE_CUES) if (cue.test(text)) return stage;
  return "inquiry";
}

function detectMarket(text: string): string | null {
  let best: { code: string; at: number; n: number } | null = null;
  for (const c of COUNTRIES) {
    const g = new RegExp(c.patterns.source, "gi");
    const hits = [...text.matchAll(g)];
    if (!hits.length) continue;
    const cand = { code: c.code, at: hits[0].index ?? 0, n: hits.length };
    // Prefer the most-mentioned country; break ties by first mention. Region codes lose to countries.
    const regional = c.code.length > 2;
    if (!best || (!regional && COUNTRY_BY_CODE[best.code].code.length > 2) || (regional === best.code.length > 2 && (cand.n > best.n || (cand.n === best.n && cand.at < best.at)))) best = cand;
  }
  return best?.code ?? null;
}

function detectDeposit(text: string): number | null {
  const m =
    /(\d{1,3}) ?%.{0,8}(定金|订金|预付|deposit|advance|down ?payment|T\/T)/i.exec(text) ??
    /(?:定金|订金|预付款?|deposit|advance).{0,6}?(\d{1,3}) ?%/i.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  return n > 0 && n <= 100 ? n : null;
}

function paymentSummary(text: string): string | null {
  const parts: string[] = [];
  if (/T\/T|电汇|定金|订金|deposit/i.test(text)) parts.push("T/T");
  if (/信用证|L\/C|letter of credit/i.test(text)) parts.push("L/C");
  if (/D\/P|付款交单/i.test(text)) parts.push("D/P");
  if (/D\/A|承兑交单/i.test(text)) parts.push("D/A");
  if (/\bO\/?A\b|赊销|账期|open account/i.test(text)) parts.push("O/A");
  return parts.length ? parts.join(" + ") : null;
}

/**
 * Deterministic deal reader. It reads signals by pattern and derives a few from parsed
 * fields. It is the offline floor: the LLM extractor adds to it, never replaces it.
 */
export function extractDeal(text: string): DealState {
  const signals: DetectedSignal[] = [];
  const has = (id: string) => signals.some((s) => s.id === id);
  const add = (id: string, evidence: string, quoted: boolean, by: DetectedSignal["by"], confidence: number) => {
    if (!has(id)) signals.push({ id, evidence, quoted, by, confidence });
  };

  for (const def of SIGNALS) {
    if (!def.patterns) continue;
    const m = firstMatch(text, def.patterns);
    if (!m) continue;
    if (def.polarity === "safe" && NEGATION.test(text.slice(Math.max(0, m.index - 10), m.index))) continue;
    add(def.id, sentenceAt(text, m.index, m[0].length), true, "rules", 0.8);
  }

  const market = detectMarket(text);
  const industry = INDUSTRIES.find((i) => i.patterns.test(text));
  const hasBattery = INDUSTRIES.some((i) => i.battery && i.patterns.test(text));
  const depositPct = detectDeposit(text);
  const country = market ? COUNTRY_BY_CODE[market] : undefined;

  if (country) {
    const where = country.name.en;
    if (country.noObl) add("no_obl_destination", `Destination: ${where}`, false, "derived", 0.9);
    if (country.returnConsent) add("return_consent_destination", `Destination: ${where}`, false, "derived", 0.9);
    if (country.sanctions) add("sanctions_destination", `Destination: ${where}`, false, "derived", 0.9);
    if (country.fxRisk) add("fx_risk_destination", `Destination: ${where}`, false, "derived", 0.9);
    if (country.cert && industry?.electronic && !has("cert_ready")) add("cert_not_mentioned", `${where} requires ${country.cert}`, false, "derived", 0.6);
  }
  if (hasBattery && !has("battery_docs_ready")) add("battery_no_docs", "Product contains a lithium battery; no UN38.3 or MSDS mentioned", false, "derived", 0.7);
  if (depositPct !== null) {
    if (depositPct <= 20) add("low_deposit", `Deposit ${depositPct}%`, false, "derived", 0.9);
    if (depositPct >= 30) add("deposit_30", `Deposit ${depositPct}%`, false, "derived", 0.9);
  }

  const incoterm = /\b(FOB|CIF|CFR|EXW|DDP|DAP|FCA)\b/.exec(text)?.[1] ?? null;
  const quantity = /([\d,]{3,})\s*(pcs|pieces|units|sets|台|件|个|条柜|个柜)/i.exec(text)?.[0] ?? /(\d+)\s*(x\s*)?(20|40)\s?(GP|HQ|HC|尺|ft)/i.exec(text)?.[0] ?? null;
  const product = industry ? (industry.patterns.exec(text)?.[0] ?? null) : null;
  const payment = paymentSummary(text);

  const missing: Bi[] = [];
  if (!market) missing.push({ en: "Destination country", zh: "目的国" });
  if (!payment) missing.push({ en: "Payment terms", zh: "付款方式" });
  if (!incoterm) missing.push({ en: "Delivery term (FOB, CIF…)", zh: "贸易术语（FOB、CIF等）" });
  if (!quantity) missing.push({ en: "Quantity", zh: "数量" });

  return {
    product, industry: industry?.id ?? null, quantity, market, incoterm, payment, depositPct, hasBattery,
    stage: detectStage(text), signals, missing, extractor: "rules",
  };
}

export const stageIndex = (s: StageId) => STAGES.indexOf(s);
