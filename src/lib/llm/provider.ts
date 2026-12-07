/** Picks the model provider for the app's live features: DeepSeek when a key is set, otherwise rules only. */
import type { Analysis, DealState, TradeCase } from "../types";
import { deepseekAvailable, draftReplyDS, extractDealDS, plainHazardsDS, rehearseDS } from "./deepseek";

export type Provider = "deepseek" | null;
export const provider = (): Provider => (deepseekAvailable() ? "deepseek" : null);
export const modelAvailable = () => provider() !== null;

/** The hazards the model itself sees in the papers, most likely first (no case base). */
export const modelHazards = (text: string): Promise<string[]> => plainHazardsDS(text);
export const readDeal = (text: string): Promise<DealState> => extractDealDS(text);
export const draftReply = (text: string, a: Analysis, cases: Record<string, TradeCase>) => draftReplyDS(text, a, cases);
export const rehearse = (a: Analysis, cases: Record<string, TradeCase>, history: { role: "seller" | "buyer"; text: string }[], lang: "en" | "zh") =>
  rehearseDS(a, cases, history, lang);
