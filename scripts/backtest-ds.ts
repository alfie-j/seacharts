/**
 * The plain-model experiment, with DeepSeek.
 *
 *   NODE_USE_ENV_PROXY=1 DEEPSEEK_API_KEY=proxy-injected npx tsx scripts/backtest-ds.ts [dev|cut|full|all]
 *
 * On identical text it compares:
 *   - Sea Chart, rules reader            (no model)
 *   - Sea Chart, DeepSeek reader         (model signals must quote the text verbatim)
 *   - DeepSeek alone                     (same hazard list, no signals, no case base)
 * Sets: dev = 36 case stories cut by hand (leave-one-out); cut = 24 held-out stories cut by hand; full = 53 held-out items.
 * Every model output is saved to data/llm/ so a rerun costs nothing and results can be audited.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { handCut, runBacktest } from "../src/lib/backtest";
import { CASES, TESTS } from "../src/lib/data";
import { extractDeal } from "../src/lib/extract/rules";
import { DEEPSEEK_MODEL, deepseekAvailable, extractDealDS, plainHazardsDS } from "../src/lib/llm/deepseek";
import { analyse } from "../src/lib/match";
import type { DealState } from "../src/lib/types";

if (!deepseekAvailable()) { console.error("Set DEEPSEEK_API_KEY (proxy-injected in the cloud environment) and NODE_USE_ENV_PROXY=1."); process.exit(1); }
const which = process.argv[2] ?? "all";
mkdirSync("data/llm", { recursive: true });
const { tuned } = runBacktest();

type Item = { id: string; truth: string[]; text: string; exclude?: string };
const sets: Record<string, Item[]> = {
  dev: CASES.map((c) => ({ c, h: handCut(c) })).filter((x) => x.h).map(({ c, h }) => ({ id: c.id, truth: [c.reef as string], text: h as string, exclude: c.id })),
  cut: TESTS.map((t) => ({ t, h: handCut(t) })).filter((x) => x.h).map(({ t, h }) => ({ id: t.id, truth: t.truth, text: h as string })),
  full: TESTS.map((t) => ({ id: t.id, truth: t.truth, text: t.text })),
};

type Saved = { model: string; plain: string[]; deal: DealState };
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const x = items[i++]; await fn(x); } }));
}
const pct = (x: number) => `${Math.round(x * 100)}%`.padStart(4);
const summaryFile = DEEPSEEK_MODEL === "deepseek-v4-pro" ? "docs/backtest-ds-results.json" : `docs/backtest-${DEEPSEEK_MODEL}-results.json`;
const summary: Record<string, Record<string, { n: number; hit: number; top1: number; extras: number }> & { grounding?: any }> = existsSync(summaryFile) ? JSON.parse(readFileSync(summaryFile, "utf-8")) : {};

for (const name of which === "all" ? ["dev", "cut", "full"] : [which]) {
  const file = DEEPSEEK_MODEL === "deepseek-v4-pro" ? `data/llm/deepseek-${name}.json` : `data/llm/${DEEPSEEK_MODEL}-${name}.json`;
  const cache: Record<string, Saved> = existsSync(file) ? JSON.parse(readFileSync(file, "utf-8")) : {};
  const todo = sets[name].filter((x) => !cache[x.id] || cache[x.id].model !== DEEPSEEK_MODEL);
  let done = 0;
  await pool(todo, Number(process.env.DS_CONCURRENCY ?? 4), async (x) => {
    try {
      const [plain, deal] = await Promise.all([plainHazardsDS(x.text), extractDealDS(x.text)]);
      cache[x.id] = { model: DEEPSEEK_MODEL, plain, deal };
      writeFileSync(file, JSON.stringify(cache, null, 1));
    } catch (e) { console.error("failed", x.id, e instanceof Error ? e.message : e); }
    if (++done % 10 === 0) console.error(`${name}: ${done}/${todo.length}`);
  });

  // DS_SUBSET=first24 or new18 (cut set only): score the 24 stories cut before 2026-11-29's
  // enlargement, or the 18 added then, without spending calls or overwriting the summary.
  const subset = process.env.DS_SUBSET;
  const first24 = new Set<string>(JSON.parse(readFileSync("data/annotations/cut-first24.json", "utf-8")));
  const inSubset = (id: string) => !subset || (subset === "first24" ? first24.has(id) : subset === "new18" ? !first24.has(id) : true);
  const items = sets[name].filter((x) => cache[x.id] && inSubset(x.id));
  const flag = (d: DealState, exclude?: string) => analyse(d, CASES, { threshold: tuned.threshold, exclude }).reefs.filter((r) => r.level !== "watch").map((r) => r.reef as string);
  const rows: Record<string, { truth: string[]; flagged: string[] }[]> = { "Sea Chart, rules reader": [], "Sea Chart, DeepSeek reader": [], "DeepSeek alone": [], "DeepSeek + precedents (combined)": [] };
  let flags = 0, backed = 0, trueFlags = 0, trueBacked = 0;
  for (const x of items) {
    const a = analyse(cache[x.id].deal, CASES, { threshold: tuned.threshold, exclude: x.exclude });
    rows["Sea Chart, rules reader"].push({ truth: x.truth, flagged: flag(extractDeal(x.text), x.exclude) });
    rows["Sea Chart, DeepSeek reader"].push({ truth: x.truth, flagged: a.reefs.filter((r) => r.level !== "watch").map((r) => r.reef as string) });
    rows["DeepSeek alone"].push({ truth: x.truth, flagged: cache[x.id].plain });
    const strong = a.reefs.filter((r) => r.level === "wreck").map((r) => r.reef as string);
    rows["DeepSeek + precedents (combined)"].push({ truth: x.truth, flagged: [...new Set([...cache[x.id].plain, ...strong])] });
    const withPost = new Set(a.reefs.filter((r) => r.matches.length > 0).map((r) => r.reef as string));
    for (const f of cache[x.id].plain) { flags++; if (withPost.has(f)) backed++; if (x.truth.includes(f)) { trueFlags++; if (withPost.has(f)) trueBacked++; } }
  }
  summary[name] = { grounding: { modelFlagsBackedByPost: backed / (flags || 1), correctModelFlagsBackedByPost: trueBacked / (trueFlags || 1) } } as any;
  console.log(`\n${name}${subset ? ` [${subset}]` : ""} (n=${items.length} of ${sets[name].length}, model ${DEEPSEEK_MODEL}, threshold ${tuned.threshold}):`);
  for (const [k, rs] of Object.entries(rows)) {
    const n = rs.length || 1;
    const hit = rs.filter((r) => r.flagged.some((f) => r.truth.includes(f))).length / n;
    const top1 = rs.filter((r) => r.flagged[0] && r.truth.includes(r.flagged[0])).length / n;
    const top2 = rs.filter((r) => r.flagged.slice(0, 2).some((f) => r.truth.includes(f))).length / n;
    const extras = rs.reduce((a, r) => a + r.flagged.filter((f) => !r.truth.includes(f)).length, 0) / n;
    const avg = rs.reduce((a, r) => a + r.flagged.length, 0) / n;
    console.log(`  ${k.padEnd(32)} hit ${pct(hit)}   top-1 ${pct(top1)}   top-2 ${pct(top2)}   extra flags ${extras.toFixed(2)}   flags/item ${avg.toFixed(2)}`);
    (summary[name] as any)[k] = { n: rs.length, hit, top1, extras };
  }
  console.log(`  DeepSeek's hazards backed by at least one matching Zhihu post: ${pct(backed / (flags || 1))} of all, ${pct(trueBacked / (trueFlags || 1))} of the correct ones`);
  if (!subset) writeFileSync(summaryFile, JSON.stringify({ ...summary, model: DEEPSEEK_MODEL, threshold: tuned.threshold }, null, 1));
}
