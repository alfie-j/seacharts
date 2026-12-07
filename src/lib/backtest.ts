import { CASES, TESTS, type TestStory } from "./data";
import { CONTROLS } from "./data/controls";
import { extractDeal } from "./extract/rules";
import { analyse, caseAsDeal, DEFAULT_OPTIONS, type MatchOptions } from "./match";
import { SIGNAL_BY_ID } from "./taxonomy";
import type { DealState, ReefId, TradeCase } from "./types";

/* ---------- text-similarity baseline: nearest posts by TF-IDF cosine ---------- */

function tokens(text: string): string[] {
  const out: string[] = [];
  const cjk = text.replace(/[^一-鿿]/g, " ").split(/\s+/);
  for (const run of cjk) for (let i = 0; i + 1 < run.length; i++) out.push(run.slice(i, i + 2));
  for (const w of text.toLowerCase().match(/[a-z][a-z/]{1,}/g) ?? []) out.push(w);
  return out;
}

function tfidfIndex(cases: TradeCase[]) {
  const docs = cases.map((c) => {
    const tf = new Map<string, number>();
    for (const t of tokens(c.text)) tf.set(t, (tf.get(t) ?? 0) + 1);
    return tf;
  });
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t: string) => Math.log((cases.length + 1) / ((df.get(t) ?? 0) + 1)) + 1;
  const vec = (tf: Map<string, number>) => {
    const v = new Map<string, number>();
    let norm = 0;
    for (const [t, f] of tf) { const w = (1 + Math.log(f)) * idf(t); v.set(t, w); norm += w * w; }
    return { v, norm: Math.sqrt(norm) || 1 };
  };
  const vecs = docs.map(vec);
  return {
    query(text: string, exclude?: string) {
      const tf = new Map<string, number>();
      for (const t of tokens(text)) tf.set(t, (tf.get(t) ?? 0) + 1);
      const q = vec(tf);
      return cases
        .map((c, i) => {
          if (c.id === exclude) return { c, cos: -1 };
          let dot = 0;
          for (const [t, w] of q.v) { const x = vecs[i].v.get(t); if (x) dot += w * x; }
          return { c, cos: dot / (q.norm * vecs[i].norm) };
        })
        .sort((a, b) => b.cos - a.cos);
    },
  };
}

/* ---------- scoring ---------- */

export interface Prediction { flagged: string[]; top: string | null }

export interface Score {
  n: number;
  /** Share of stories where a true hazard was flagged. */
  hit: number;
  /** Share of stories where the top-ranked hazard was a true one. */
  top1: number;
  /** Average number of flagged hazards that were not in the truth. */
  extras: number;
}

function score(rows: { truth: string[]; pred: Prediction }[]): Score {
  const n = rows.length || 1;
  return {
    n: rows.length,
    hit: rows.filter((r) => r.pred.flagged.some((f) => r.truth.includes(f))).length / n,
    top1: rows.filter((r) => r.pred.top !== null && r.truth.includes(r.pred.top)).length / n,
    extras: rows.reduce((a, r) => a + r.pred.flagged.filter((f) => !r.truth.includes(f)).length, 0) / n,
  };
}

function predict(deal: DealState, opts: Partial<MatchOptions>): Prediction {
  const a = analyse(deal, CASES, opts);
  const flagged = a.reefs.filter((r) => r.level !== "watch").map((r) => r.reef);
  return { flagged, top: flagged[0] ?? null };
}

function baselinePredict(index: ReturnType<typeof tfidfIndex>, text: string, tau: number, exclude?: string): Prediction {
  const near = index.query(text, exclude).slice(0, 3).filter((x) => x.cos >= tau && x.c.reef);
  const flagged = [...new Set(near.map((x) => x.c.reef as string))];
  return { flagged, top: flagged[0] ?? null };
}

const f1 = (s: Score) => { const p = s.hit / (s.hit + s.extras || 1); return (2 * p * s.hit) / (p + s.hit || 1); };

/**
 * Crude "before the loss" cut: keep the story up to the sentence that first reveals the outcome.
 * It is a mechanical stand-in for hand-marked cut points and will sometimes cut too early or too late.
 */
const REVEAL = /(被|已经?|早就|直接)提走|货.{0,3}没了|失联|联系不上|人找不到|玩消失|拒付|拒绝(付款|赎单|支付)|被(冻结|扣留?|骗|没收|查扣|划扣)|钱货两空|财货两空|才发现|才惊觉|才知道|报警|报案|起诉|告上|追不回|血本无归|打水漂|损失|亏(了|掉|损)|赔(付|了|偿)/;
export function cutBeforeLoss(text: string): string | null {
  const m = REVEAL.exec(text);
  if (!m) return null;
  let a = m.index;
  while (a > 0 && !/[。！？!?\n；;]/.test(text[a - 1])) a--;
  const head = text.slice(0, a).trim();
  return head.length >= 120 ? head : null;
}

/** The part of a story before the loss is revealed, using hand-marked cut points. Null if the story has none. */
const PUNCT: Record<string, string> = { ",": "，", "?": "？", ":": "：", ";": "；", "!": "！", "(": "（", ")": "）" };
for (const [a, b] of Object.entries({ ...PUNCT })) PUNCT[b] = a;
const esc = (ch: string) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Find a marker ignoring whitespace and treating half- and full-width punctuation alike. Returns [start, end) or null. */
export function looseFind(text: string, marker: string): [number, number] | null {
  const chars = [...marker].filter((ch) => !/\s/.test(ch)).map((ch) => (PUNCT[ch] ? `[${esc(ch)}${esc(PUNCT[ch])}]` : esc(ch)));
  if (!chars.length) return null;
  const m = new RegExp(chars.join("\\s*")).exec(text);
  return m ? [m.index, m.index + m[0].length] : null;
}

/** The part of a story before the loss is revealed, using hand-marked cut points. Null if there are none. */
export function handCut(t: { text: string; startAt?: string; cutAt?: string; drop?: string[] }): string | null {
  if (!t.cutAt) return null;
  const a = t.startAt ? (looseFind(t.text, t.startAt)?.[0] ?? 0) : 0;
  const b = looseFind(t.text, t.cutAt)?.[0] ?? -1;
  if (b <= a) return null;
  let head = t.text.slice(a, b);
  for (const d of t.drop ?? []) { const f = looseFind(head, d); if (f) head = head.slice(0, f[0]) + head.slice(f[1]); }
  return head.trim();
}

export interface BacktestResult {
  caseBase: { cases: number; byReef: Record<string, number> };
  /** How well the rules extractor reproduces the hand-annotated signals on the case base. */
  extractor: { precision: number; recall: number; missed: [string, number][]; spurious: [string, number][] };
  /** Thresholds chosen on the case base (leave-one-out), then frozen. */
  tuned: { threshold: number; baselineTau: number };
  leaveOneOut: Record<string, Score>;
  heldOut: Record<string, Score>;
  heldOutRows: { id: string; title: string; host: string; url: string; truth: string[]; flagged: string[]; top: string | null; baseline: string[]; signals: string[] }[];
  controls: { n: number; alarms: number; rows: { id: string; flagged: string[] }[] };
  /** Held-out stories cut before the outcome is revealed (heuristic cut; only stories where a cut was possible). */
  beforeLoss: Record<string, Score>;
  beforeLossKept: number;
  /** Held-out stories with hand-marked cut points: the text before the loss is revealed. */
  handMarked: Record<string, Score>;
  handMarkedRows: { id: string; title: string; truth: string[]; flagged: string[]; baseline: string[]; chars: number }[];
  testKinds: Record<string, number>;
  /** Development set: case-base stories cut by hand, read by the rules reader, each matched against the other cases. */
  caseCut: Record<string, Score>;
}

export function runBacktest(): BacktestResult {
  const risk = (id: string) => SIGNAL_BY_ID[id]?.polarity === "risk";
  const index = tfidfIndex(CASES);

  // 1. Extractor against annotations (case base only).
  let tp = 0, fp = 0, fn = 0;
  const missed = new Map<string, number>(), spurious = new Map<string, number>();
  for (const c of CASES) {
    const got = new Set(extractDeal(c.text).signals.map((s) => s.id).filter(risk));
    const want = new Set(c.signals.filter(risk));
    for (const s of want) if (got.has(s)) tp++; else { fn++; missed.set(s, (missed.get(s) ?? 0) + 1); }
    for (const s of got) if (!want.has(s)) { fp++; spurious.set(s, (spurious.get(s) ?? 0) + 1); }
  }
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

  // 2. Leave-one-out on the case base with annotated signals; pick thresholds here only.
  const looRows = (opts: Partial<MatchOptions>) => CASES.map((c) => ({ truth: [c.reef as string], pred: predict(caseAsDeal(c), { ...opts, exclude: c.id }) }));
  let threshold = DEFAULT_OPTIONS.threshold, bestF = -1;
  for (const t of [0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5]) {
    const f = f1(score(looRows({ threshold: t })));
    if (f > bestF) { bestF = f; threshold = t; }
  }
  let baselineTau = 0.1; bestF = -1;
  for (const t of [0.04, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2]) {
    const f = f1(score(CASES.map((c) => ({ truth: [c.reef as string], pred: baselinePredict(index, c.text, t, c.id) }))));
    if (f > bestF) { bestF = f; baselineTau = t; }
  }

  const variants: Record<string, Partial<MatchOptions>> = {
    "Sea Chart (full)": { threshold },
    "without signal weighting": { threshold, idf: false, specificity: false },
    "without market context": { threshold, context: false },
    "precedents only (no hallmark rules)": { threshold, hallmarkRules: false },
  };
  const leaveOneOut: Record<string, Score> = {};
  for (const [name, opts] of Object.entries(variants)) leaveOneOut[name] = score(looRows(opts));
  leaveOneOut["text similarity baseline"] = score(CASES.map((c) => ({ truth: [c.reef as string], pred: baselinePredict(index, c.text, baselineTau, c.id) })));

  // 3. Held-out stories from other websites: raw text in, frozen thresholds.
  const deals = TESTS.map((t: TestStory) => ({ t, deal: extractDeal(t.text) }));
  const heldOut: Record<string, Score> = {};
  for (const [name, opts] of Object.entries(variants)) heldOut[name] = score(deals.map(({ t, deal }) => ({ truth: t.truth, pred: predict(deal, opts) })));
  heldOut["text similarity baseline"] = score(TESTS.map((t) => ({ truth: t.truth, pred: baselinePredict(index, t.text, baselineTau) })));

  const heldOutRows = deals.map(({ t, deal }) => {
    const p = predict(deal, { threshold });
    return { id: t.id, title: t.title, host: t.host, url: t.url, truth: t.truth, flagged: p.flagged, top: p.top,
      baseline: baselinePredict(index, t.text, baselineTau).flagged, signals: deal.signals.filter((s) => risk(s.id)).map((s) => s.id) };
  });

  // 3b. The same stories cut before the outcome is revealed.
  const cut = TESTS.map((t) => ({ t, head: cutBeforeLoss(t.text) })).filter((x): x is { t: TestStory; head: string } => !!x.head);
  const beforeLoss: Record<string, Score> = {
    "Sea Chart (full)": score(cut.map(({ t, head }) => ({ truth: t.truth, pred: predict(extractDeal(head), { threshold }) }))),
    "text similarity baseline": score(cut.map(({ t, head }) => ({ truth: t.truth, pred: baselinePredict(index, head, baselineTau) }))),
  };

  // 3c. Hand-marked cut points (only narrative stories have them).
  const marked = TESTS.map((t) => ({ t, head: handCut(t) })).filter((x): x is { t: TestStory; head: string } => !!x.head);
  const handMarkedRows = marked.map(({ t, head }) => ({ id: t.id, title: t.title, truth: t.truth, chars: head.length,
    flagged: predict(extractDeal(head), { threshold }).flagged, baseline: baselinePredict(index, head, baselineTau).flagged }));
  const handMarked: Record<string, Score> = {
    "Sea Chart (full)": score(handMarkedRows.map((x) => ({ truth: x.truth, pred: { flagged: x.flagged, top: x.flagged[0] ?? null } }))),
    "text similarity baseline": score(handMarkedRows.map((x) => ({ truth: x.truth, pred: { flagged: x.baseline, top: x.baseline[0] ?? null } }))),
  };
  const testKinds: Record<string, number> = {};
  for (const t of TESTS) testKinds[t.kind] = (testKinds[t.kind] ?? 0) + 1;

  // 3d. The case base's own stories, cut by hand before the loss, read by the rules reader, leave-one-out.
  // This is the development set: tune the reader and matcher here, never on the held-out stories.
  const caseCuts = CASES.map((c) => ({ c, head: handCut(c) })).filter((x): x is { c: TradeCase; head: string } => !!x.head);
  const caseCut: Record<string, Score> = {
    "Sea Chart (full)": score(caseCuts.map(({ c, head }) => ({ truth: [c.reef as string], pred: predict(extractDeal(head), { threshold, exclude: c.id }) }))),
    "text similarity baseline": score(caseCuts.map(({ c, head }) => ({ truth: [c.reef as string], pred: baselinePredict(index, head, baselineTau, c.id) }))),
  };

  // 4. Synthetic controls: ordinary protected deals should raise nothing.
  const ctl = CONTROLS.map((c) => ({ id: c.id, flagged: predict(extractDeal(c.text), { threshold }).flagged }));

  const byReef: Record<string, number> = {};
  for (const c of CASES) byReef[c.reef as ReefId] = (byReef[c.reef as ReefId] ?? 0) + 1;

  return {
    caseBase: { cases: CASES.length, byReef },
    extractor: { precision: tp / (tp + fp || 1), recall: tp / (tp + fn || 1), missed: top(missed), spurious: top(spurious) },
    tuned: { threshold, baselineTau },
    leaveOneOut, heldOut, heldOutRows,
    controls: { n: ctl.length, alarms: ctl.filter((c) => c.flagged.length).length, rows: ctl },
    beforeLoss, beforeLossKept: cut.length, handMarked, handMarkedRows, testKinds, caseCut,
  };
}

/**
 * Does more Zhihu data help? Rebuilds the case base from random subsets and re-scores the
 * held-out stories. Seeded, so the output is reproducible. Averages over `draws` subsets.
 */
export function learningCurve(fractions = [0.25, 0.5, 0.75, 1], draws = 30, threshold = 0.25) {
  let seed = 20261116;
  const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const full = TESTS.map((t) => ({ t, deal: extractDeal(t.text) }));
  const cut = TESTS.map((t) => ({ t, head: handCut(t) })).filter((x): x is { t: TestStory; head: string } => !!x.head).map(({ t, head }) => ({ t, deal: extractDeal(head) }));
  const hitRate = (set: { t: TestStory; deal: DealState }[], pool: TradeCase[]) =>
    set.filter(({ t, deal }) => analyse(deal, pool, { threshold }).reefs.some((r) => r.level !== "watch" && t.truth.includes(r.reef))).length / (set.length || 1);
  return fractions.map((f) => {
    const k = Math.max(1, Math.round(CASES.length * f));
    const n = f === 1 ? 1 : draws;
    let a = 0, b = 0;
    for (let d = 0; d < n; d++) {
      const pool = f === 1 ? CASES : [...CASES].map((c) => ({ c, r: rand() })).sort((x, y) => x.r - y.r).slice(0, k).map((x) => x.c);
      a += hitRate(full, pool); b += hitRate(cut, pool);
    }
    return { cases: k, fullHit: a / n, cutHit: b / n };
  });
}
