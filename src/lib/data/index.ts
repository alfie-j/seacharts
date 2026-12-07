import casesJson from "./cases.json";
import testsJson from "./tests.json";
import type { TradeCase } from "../types";

export interface TestStory {
  id: string;
  truth: string[];
  title: string;
  url: string;
  host: string;
  text: string;
  /** story: a narrative with a before and an after. report: news or a case brief that states the outcome up front. explainer: general guidance. */
  kind: "story" | "report" | "explainer";
  /** Hand-marked: where the story proper starts, and the first words of the sentence that reveals the loss. */
  startAt?: string;
  cutAt?: string;
  /** Headings inside the kept part that give the ending away. */
  drop?: string[];
}

export const CASES = casesJson as unknown as TradeCase[];
export const TESTS = testsJson as unknown as TestStory[];
export const CASE_BY_ID: Record<string, TradeCase> = Object.fromEntries(CASES.map((c) => [c.id, c]));
