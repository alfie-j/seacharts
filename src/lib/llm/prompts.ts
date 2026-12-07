/** Prompt helpers shared by the model client: the signal guide, market codes, the verbatim check, and deal briefings. */
import { COUNTRIES, REEF_BY_ID, SIGNALS } from "../taxonomy";
import type { Analysis, DealState, TradeCase } from "../types";

export const SIGNAL_GUIDE = SIGNALS.filter((s) => s.patterns).map((s) => `- ${s.id} (${s.polarity}): ${s.hint}`).join("\n");
export const MARKETS = COUNTRIES.map((c) => `${c.code}=${c.name.en}`).join(", ");

const WIDTH: Record<string, string> = { "，": ",", "？": "?", "：": ":", "；": ";", "！": "!", "（": "(", "）": ")", "“": '"', "”": '"', "‘": "'", "’": "'" };
/** For the verbatim check: ignore whitespace and treat half- and full-width punctuation alike. */
export const norm = (s: string) => s.replace(/\s+/g, "").replace(/[，？：；！（）“”‘’]/g, (c) => WIDTH[c] ?? c);

export function briefing(a: Analysis, cases: Record<string, TradeCase>): string {
  const flagged = a.reefs.filter((r) => r.level !== "watch");
  return flagged
    .map((r) => {
      const def = REEF_BY_ID[r.reef];
      const pre = r.matches.slice(0, 3).map((m) => cases[m.caseId]).filter(Boolean)
        .map((c) => `  - ${c.title.en}. Lesson: ${c.lesson.en}`).join("\n");
      const fix = def.mitigations.map((x) => `  - ${x.action.en}: "${x.clause}"`).join("\n");
      return `${def.name.en}: ${def.how.en}\n Precedents:\n${pre || "  - none in the case base"}\n Countermeasures:\n${fix}`;
    })
    .join("\n\n");
}

export const dealLine = (d: DealState) =>
  `Product: ${d.product ?? "unknown"}; quantity: ${d.quantity ?? "unknown"}; destination: ${d.market ?? "unknown"}; term: ${d.incoterm ?? "unknown"}; payment: ${d.payment ?? "unknown"}; stage: ${d.stage}.`;

