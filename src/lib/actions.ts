import { REEF_BY_ID } from "./taxonomy";
import type { Analysis, Mitigation, ReefId } from "./types";

export interface Countermeasure extends Mitigation { reef: ReefId }

/** Countermeasures for every flagged hazard, strongest hazard first. */
export function countermeasures(a: Analysis): Countermeasure[] {
  const out: Countermeasure[] = [];
  for (const r of a.reefs) {
    if (r.level === "watch") continue;
    for (const m of REEF_BY_ID[r.reef].mitigations) if (!out.some((x) => x.id === m.id)) out.push({ ...m, reef: r.reef });
  }
  return out;
}

/** Template reply used when no model is configured. English only. */
export function draftReplyTemplate(a: Analysis): string {
  const steps = countermeasures(a);
  const missing = a.deal.missing.map((x) => x.en.toLowerCase());
  const lines = ["Dear Sir or Madam,", "", "Thank you for your message. We would be glad to work with you on this order."];
  if (missing.length) lines.push("", `To prepare a firm offer, could you confirm the following: ${missing.join("; ")}.`);
  if (steps.length) {
    lines.push("", "So that the order runs smoothly for both sides, these are our terms:");
    steps.slice(0, 5).forEach((s, i) => lines.push(`${i + 1}. ${s.clause}`));
  }
  lines.push("", "We look forward to your confirmation.", "", "Best regards");
  return lines.join("\n");
}
