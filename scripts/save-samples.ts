/**
 * Runs the full app pipeline (DeepSeek reader + DeepSeek hazards + precedents, then the reply)
 * on each built-in sample deal and saves the results for the static public demo.
 *
 *   NODE_USE_ENV_PROXY=1 DEEPSEEK_API_KEY=... npx tsx scripts/save-samples.ts
 *
 * Output: src/lib/data/samples-saved.json. The demo labels these as saved, with the date and model.
 */
import { writeFileSync } from "node:fs";
import { CASES, CASE_BY_ID } from "../src/lib/data";
import { SAMPLES } from "../src/lib/data/samples";
import { DEEPSEEK_MODEL, deepseekAvailable, draftReplyDS, extractDealDS, plainHazardsDS } from "../src/lib/llm/deepseek";
import { analyse, combineWithModel } from "../src/lib/match";

async function main() {
  if (!deepseekAvailable()) throw new Error("Set DEEPSEEK_API_KEY.");
  const savedAt = new Date().toISOString().slice(0, 10);
  const out = [];
  for (const s of SAMPLES) {
    const [deal, hazards] = await Promise.all([extractDealDS(s.text), plainHazardsDS(s.text)]);
    const analysis = combineWithModel(analyse(deal, CASES), hazards);
    const reply = analysis.reefs.length ? await draftReplyDS(s.text, analysis, CASE_BY_ID) : null;
    out.push({ sample: s.id, model: DEEPSEEK_MODEL, savedAt, analysis, reply });
    console.log(s.id, "hazards:", analysis.reefs.map((r) => `${r.reef}(${r.level}, ${r.matches.length} posts, ${(r.raisedBy ?? []).join("+")})`).join(", ") || "none");
  }
  writeFileSync("src/lib/data/samples-saved.json", JSON.stringify(out, null, 1) + "\n");
}

main().catch((e) => { console.error(e); process.exit(1); });
