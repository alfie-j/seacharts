import { COUNTRY_BY_CODE, REEFS, REEF_BY_ID, SIGNAL_BY_ID } from "./taxonomy";
import { STAGES, type Analysis, type CaseMatch, type DealState, type ReefHit, type ReefId, type TradeCase } from "./types";

export interface MatchOptions {
  /** Weight rare signals more. */
  idf: boolean;
  /** Weight signals that point to one hazard type more than ones seen everywhere. */
  specificity: boolean;
  /** Boost precedents from the same market, region or industry. */
  context: boolean;
  /** Flag a hazard from its hallmark signals even when no precedent matches. */
  hallmarkRules: boolean;
  threshold: number;
  /** Case id to leave out (for leave-one-out evaluation). */
  exclude?: string;
}

export const DEFAULT_OPTIONS: MatchOptions = { idf: true, specificity: true, context: true, hallmarkRules: true, threshold: 0.3 };

export interface Model {
  weight: Record<string, number>;
  df: Record<string, number>;
  n: number;
}

const isRisk = (id: string) => SIGNAL_BY_ID[id]?.polarity === "risk";

/** Signal weights are learned from the case base, not set by hand. */
export function buildModel(cases: TradeCase[], opts: Pick<MatchOptions, "idf" | "specificity">): Model {
  const df: Record<string, number> = {};
  const byReef: Record<string, Record<string, number>> = {};
  for (const c of cases) {
    for (const s of new Set(c.signals)) {
      df[s] = (df[s] ?? 0) + 1;
      if (c.reef) ((byReef[s] ??= {})[c.reef] = (byReef[s][c.reef] ?? 0) + 1);
    }
  }
  const n = cases.length;
  const weight: Record<string, number> = {};
  for (const s of Object.keys(SIGNAL_BY_ID)) {
    if (!isRisk(s)) continue;
    const d = df[s] ?? 0;
    const idf = opts.idf ? Math.log((n + 1) / (d + 1)) + 1 : 1;
    // Share of this signal's cases that fall in its most common hazard type, smoothed.
    const top = Math.max(0, ...Object.values(byReef[s] ?? {}));
    const purity = (top + 0.5) / (d + 1.5);
    weight[s] = idf * (opts.specificity ? 0.4 + 0.6 * purity : 1);
  }
  return { weight, df, n };
}

const regionOf = (code: string | null) => (code ? (COUNTRY_BY_CODE[code]?.region ?? null) : null);

export function matchCase(deal: DealState, c: TradeCase, model: Model, opts: MatchOptions): CaseMatch | null {
  const dealSig = new Map(deal.signals.filter((s) => isRisk(s.id)).map((s) => [s.id, s.confidence]));
  const caseSig = [...new Set(c.signals)].filter(isRisk);
  const shared = caseSig.filter((s) => dealSig.has(s));
  if (!shared.length) return null;
  const hallmarks = c.reef ? REEF_BY_ID[c.reef].hallmarks : [];
  if (shared.length < 2 && !shared.some((s) => hallmarks.includes(s))) return null;

  const total = caseSig.reduce((a, s) => a + model.weight[s], 0);
  const got = shared.reduce((a, s) => a + model.weight[s] * (dealSig.get(s) ?? 0), 0);
  const coverage = total ? got / total : 0;

  const sameMarket = !!deal.market && deal.market === c.market;
  const sameRegion = !sameMarket && !!regionOf(deal.market) && regionOf(deal.market) === regionOf(c.market);
  const sameIndustry = !!deal.industry && deal.industry === c.industry;
  const ctx = opts.context ? (sameMarket ? 0.15 : 0) + (sameRegion ? 0.08 : 0) + (sameIndustry ? 0.08 : 0) : 0;
  const score = Math.min(1, coverage * (1 + ctx) * (0.6 + 0.4 * c.credibility));
  return { caseId: c.id, score, coverage, shared, sameMarket, sameRegion, sameIndustry };
}

export function analyse(deal: DealState, cases: TradeCase[], partial: Partial<MatchOptions> = {}): Analysis {
  const opts = { ...DEFAULT_OPTIONS, ...partial };
  const pool = opts.exclude ? cases.filter((c) => c.id !== opts.exclude) : cases;
  const model = buildModel(pool, opts);
  const dealRisk = new Set(deal.signals.filter((s) => isRisk(s.id)).map((s) => s.id));
  const dealSafe = new Set(deal.signals.filter((s) => !isRisk(s.id)).map((s) => s.id));

  const matches = pool.map((c) => ({ c, m: matchCase(deal, c, model, opts) })).filter((x): x is { c: TradeCase; m: CaseMatch } => !!x.m);

  const reefs: ReefHit[] = [];
  for (const def of REEFS) {
    const mine = matches.filter((x) => x.c.reef === def.id).sort((a, b) => b.m.score - a.m.score);
    const top = mine.slice(0, 3);
    let evidence = 1 - top.reduce((a, x) => a * (1 - x.m.score), 1);
    const hallmarkHits = def.hallmarks.filter((h) => dealRisk.has(h));
    if (opts.hallmarkRules && hallmarkHits.length) {
      const rule = 1 - Math.pow(1 - 0.32, hallmarkHits.length);
      evidence = 1 - (1 - evidence) * (1 - rule);
    }
    const defusers = def.defusedBy.filter((d) => dealSafe.has(d));
    evidence *= Math.pow(0.55, Math.min(2, defusers.length));
    if (evidence < opts.threshold * 0.6) continue;
    const signals = [...new Set([...top.flatMap((x) => x.m.shared), ...hallmarkHits])];
    reefs.push({
      reef: def.id as ReefId,
      evidence,
      level: evidence >= Math.max(0.6, opts.threshold + 0.25) ? "wreck" : evidence >= opts.threshold ? "reef" : "watch",
      matches: mine.slice(0, 6).map((x) => x.m),
      signals,
      defusers,
      pastSteerPoint: STAGES.indexOf(deal.stage) > STAGES.indexOf(def.steerStage),
    });
  }
  reefs.sort((a, b) => b.evidence - a.evidence);

  const safePassages = matches
    .filter((x) => x.c.outcome === "near_miss" && x.c.safe.length > 0)
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, 4)
    .map((x) => x.m);

  const flagged = reefs.filter((r) => r.level !== "watch");
  const overall = 1 - flagged.reduce((a, r) => a * (1 - r.evidence), 1);
  return { deal, reefs, safePassages, overall, threshold: opts.threshold };
}

/** Turn an annotated case into a deal, for leave-one-out evaluation. */
export function caseAsDeal(c: TradeCase): DealState {
  return {
    product: null, industry: c.industry || null, quantity: null, market: c.market || null, incoterm: null, payment: null, depositPct: null,
    hasBattery: false, stage: "terms", missing: [], extractor: "rules",
    signals: [...c.signals, ...c.safe].map((id) => ({ id, evidence: "", quoted: false, confidence: 1, by: "derived" as const })),
  };
}

/**
 * Combined mode, used when a model is configured. Measured on 2026-11-29 (docs/RESEARCH.md): a plain model
 * finds hazards before the loss better than the matcher, while the case base backs almost every one of them
 * with a real post. So the model's hazards lead; each keeps whatever precedents match; strong precedent
 * matches the model did not raise are added; weaker precedent-only hazards stay as "watch".
 */
export function combineWithModel(a: Analysis, modelHazards: string[]): Analysis {
  const known = new Set<string>(REEFS.map((r) => r.id));
  const model = modelHazards.filter((h) => known.has(h));
  const byId = new Map(a.reefs.map((r) => [r.reef as string, r]));
  const out: ReefHit[] = [];
  model.forEach((id, rank) => {
    const hit = byId.get(id);
    const def = REEF_BY_ID[id as ReefId];
    const evidence = Math.max(hit?.evidence ?? 0, 0.5 - 0.05 * rank);
    out.push({
      reef: id as ReefId, evidence, level: (hit?.level === "wreck" ? "wreck" : "reef"),
      matches: hit?.matches ?? [], signals: hit?.signals ?? [], defusers: hit?.defusers ?? [],
      pastSteerPoint: STAGES.indexOf(a.deal.stage) > STAGES.indexOf(def.steerStage),
      raisedBy: hit && hit.matches.length ? ["model", "precedents"] : ["model"],
    });
  });
  for (const r of a.reefs) {
    if (model.includes(r.reef)) continue;
    out.push({ ...r, level: r.level === "wreck" ? "wreck" : "watch", raisedBy: ["precedents"] });
  }
  const flagged = out.filter((r) => r.level !== "watch");
  const overall = 1 - flagged.reduce((p, r) => p * (1 - r.evidence), 1);
  return { ...a, reefs: out, overall };
}
