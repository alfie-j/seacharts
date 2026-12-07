import { z } from "zod";

export type Lang = "en" | "zh";
export type Bi = { en: string; zh: string };

/** A deal is a voyage through these stages, in order. */
export const STAGES = [
  "inquiry",
  "vetting",
  "sample",
  "terms",
  "production",
  "shipping",
  "arrival",
  "payment",
] as const;
export type StageId = (typeof STAGES)[number];

export const REEF_IDS = [
  "fake_buyer",
  "sample_harvest",
  "fake_payment",
  "tainted_funds",
  "payment_diversion",
  "lc_refusal",
  "open_account_default",
  "release_without_payment",
  "abandon_squeeze",
  "balance_withheld",
  "customs_seizure",
  "sanctions_funds",
  "compliance_docs",
] as const;
export type ReefId = (typeof REEF_IDS)[number];

export type Polarity = "risk" | "safe";

export interface SignalDef {
  id: string;
  polarity: Polarity;
  /** Stage at which the signal is usually first visible. */
  stage: StageId;
  label: Bi;
  /** Regexes for the rules extractor. Derived signals have none. */
  patterns?: RegExp[];
  /** One line telling an LLM extractor when to assign this signal. */
  hint: string;
}

export interface Mitigation {
  id: string;
  action: Bi;
  /** Wording the seller can put in a reply or contract. */
  clause: string;
  /** How a buyer typically pushes back, for rehearsal. */
  pushback: string;
  /** What the pushback usually means, and how to hold the line. */
  captain: Bi;
}

export interface ReefDef {
  id: ReefId;
  name: Bi;
  /** One sentence: how this goes wrong. */
  how: Bi;
  /** Where the loss lands. */
  wreckStage: StageId;
  /** Latest stage at which it can still be avoided cheaply. */
  steerStage: StageId;
  /** Signals that are enough on their own to match a precedent. */
  hallmarks: string[];
  /** Safe signals that weaken this reef. */
  defusedBy: string[];
  mitigations: Mitigation[];
}

export type Outcome = "loss" | "dispute" | "near_miss" | "safe";

export interface CaseSource {
  /** "zhihu": a post returned by the Zhihu open platform. "seed": written by hand, shown as such. */
  kind: "seed" | "zhihu";
  url?: string;
  author?: string;
  badge?: string;
  votes?: number;
  /** Zhihu authority level, "1" (low) to "4" (very high). */
  authority?: string;
  time?: number | null;
}

export interface TradeCase {
  id: string;
  /** null for safe passages. */
  reef: ReefId | null;
  outcome: Outcome;
  /** ISO-style country code, a region code (LATAM, NA), or "" when the post does not say. */
  market: string;
  industry: string;
  /** Risk signals present before the loss. */
  signals: string[];
  /** Safe signals that were present (and may or may not have helped). */
  safe: string[];
  title: Bi;
  /** Excerpt as returned by the API (about 1,000 characters, not the full post). */
  text: string;
  lesson: Bi;
  lossUsd?: number | null;
  /** 0..1. For mined cases: upvotes, author background and corroboration. */
  credibility: number;
  source: CaseSource;
  /** story: has a before and an after. report or explainer: no usable "before". */
  kind?: "story" | "report" | "explainer";
  /** Hand-marked: where the story proper starts, and the first words of the sentence where the loss is revealed. */
  startAt?: string;
  cutAt?: string;
}

export interface Debate {
  id: string;
  reef: ReefId;
  question: Bi;
  /** Where the positions come from and how they were counted. */
  basis: Bi;
  url?: string;
  positions: { stance: Bi; argument: Bi; count?: number; links: { label: string; url: string }[] }[];
}

export interface DetectedSignal {
  id: string;
  /** Verbatim text from the deal papers, or a note for derived signals. */
  evidence: string;
  /** True when `evidence` is a verbatim quote that can be highlighted. */
  quoted: boolean;
  confidence: number;
  by: "rules" | "llm" | "derived";
}

export interface DealState {
  product: string | null;
  industry: string | null;
  quantity: string | null;
  market: string | null;
  incoterm: string | null;
  payment: string | null;
  depositPct: number | null;
  hasBattery: boolean;
  stage: StageId;
  signals: DetectedSignal[];
  missing: Bi[];
  extractor: "rules" | "llm+rules";
}

export interface CaseMatch {
  caseId: string;
  score: number;
  coverage: number;
  shared: string[];
  sameMarket: boolean;
  sameRegion: boolean;
  sameIndustry: boolean;
}

export type ReefLevel = "watch" | "reef" | "wreck";

export interface ReefHit {
  reef: ReefId;
  evidence: number;
  level: ReefLevel;
  matches: CaseMatch[];
  /** Risk signals in the deal that match this reef's precedents. */
  signals: string[];
  /** Safe signals in the deal that weaken it. */
  defusers: string[];
  /** True if the deal has already sailed past the last cheap exit. */
  pastSteerPoint: boolean;
  /** Who raised it: the model reading the papers, matching precedents, or both. Absent in rules-only mode. */
  raisedBy?: ("model" | "precedents")[];
}

export interface Analysis {
  deal: DealState;
  reefs: ReefHit[];
  /** Safe passages that share risk signals with this deal. */
  safePassages: CaseMatch[];
  overall: number;
  threshold: number;
}

/** Shape the LLM extractor must return. Signal ids are validated separately. */
export const LlmDealSchema = z.object({
  product: z.string().nullable(),
  quantity: z.string().nullable(),
  market: z.string().nullable(),
  incoterm: z.string().nullable(),
  payment: z.string().nullable(),
  depositPct: z.number().nullable(),
  stage: z.enum(STAGES),
  signals: z.array(
    z.object({
      id: z.string(),
      quote: z.string(),
      confidence: z.number(),
    }),
  ),
});
export type LlmDeal = z.infer<typeof LlmDealSchema>;

export const MinedCaseSchema = z.object({
  isTradeCase: z.boolean(),
  reef: z.enum(REEF_IDS).nullable(),
  outcome: z.enum(["loss", "dispute", "near_miss", "safe"]),
  market: z.string(),
  industry: z.string(),
  signals: z.array(z.string()),
  titleEn: z.string(),
  titleZh: z.string(),
  summaryEn: z.string(),
  lessonEn: z.string(),
  lessonZh: z.string(),
  lossUsd: z.number().nullable(),
});
export type MinedCase = z.infer<typeof MinedCaseSchema>;
