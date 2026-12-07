/**
 * Grounding quality: are the precedents shown for each warning relevant to the deal?
 * For the 24 held-out stories cut before the loss, in combined mode (saved DeepSeek Pro outputs), DeepSeek grades
 * each flagged hazard's top two precedents against a fixed rubric. Grades are saved to data/llm/grounding-grades.json.
 *
 *   NODE_USE_ENV_PROXY=1 DEEPSEEK_API_KEY=proxy-injected npx tsx scripts/grade-grounding.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { handCut, runBacktest } from "../src/lib/backtest";
import { CASE_BY_ID, CASES, TESTS } from "../src/lib/data";
import { chatJSON } from "../src/lib/llm/deepseek";
import { analyse, combineWithModel } from "../src/lib/match";
import { REEF_BY_ID } from "../src/lib/taxonomy";
import type { ReefId } from "../src/lib/types";

const { tuned } = runBacktest();
const saved = JSON.parse(readFileSync("data/llm/deepseek-cut.json", "utf-8"));
const OUT = "data/llm/grounding-grades.json";
const grades: Record<string, { grade: number; reason: string }> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf-8")) : {};

const RUBRIC =
  "You check whether a past case is a useful precedent for a live export deal. Grade:\n" +
  "2 = the same mechanism and a similar setup (e.g. the same kind of payment term, the same trick, the same document problem); a seller reading it would recognise their own situation.\n" +
  "1 = the same broad hazard, but a clearly different setup; somewhat useful.\n" +
  "0 = not relevant to this deal.\n" +
  'Judge only relevance to the deal, not whether the hazard will happen. Return JSON: {"grade": 0|1|2, "reason": "one short sentence"}.';

type Job = { key: string; story: string; hazard: string; caseId: string; text: string; truth: string[]; rank: number };
const jobs: Job[] = [];
for (const t of TESTS) {
  const text = handCut(t); const s = saved[t.id]; if (!text || !s) continue;
  const c = combineWithModel(analyse(s.deal, CASES, { threshold: tuned.threshold }), s.plain);
  for (const r of c.reefs) {
    if (r.level === "watch") continue;
    r.matches.slice(0, 2).forEach((m, rank) => jobs.push({ key: `${t.id}|${r.reef}|${m.caseId}`, story: t.id, hazard: r.reef, caseId: m.caseId, text, truth: t.truth, rank }));
  }
}
const todo = jobs.filter((j) => !grades[j.key]);
let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (i < todo.length) {
    const j = todo[i++]; const cs = CASE_BY_ID[j.caseId]; const def = REEF_BY_ID[j.hazard as ReefId];
    const user = `<deal>\n${j.text}\n</deal>\n\nHazard raised for this deal: ${def.name.en}: ${def.how.en}\n\n<precedent>\nTitle: ${cs.title.zh}\nSummary: ${cs.title.en}\nLesson: ${cs.lesson.en}\nExcerpt: ${cs.text.slice(0, 700)}\n</precedent>`;
    try {
      const { json } = await chatJSON(RUBRIC, user);
      const g = z.object({ grade: z.number(), reason: z.string() }).safeParse(json);
      if (g.success) { grades[j.key] = { grade: Math.max(0, Math.min(2, Math.round(g.data.grade))), reason: g.data.reason }; writeFileSync(OUT, JSON.stringify(grades, null, 1)); }
    } catch (e) { console.error("failed", j.key, e instanceof Error ? e.message : e); }
  }
}));

const pct = (x: number) => `${Math.round(x * 100)}%`;
const warnings = new Map<string, Job[]>();
for (const j of jobs) { const k = `${j.story}|${j.hazard}`; warnings.set(k, [...(warnings.get(k) ?? []), j]); }
const report = (filter: (js: Job[]) => boolean, label: string) => {
  const ws = [...warnings.values()].filter(filter);
  const first = ws.map((js) => grades[js.find((x) => x.rank === 0)!.key]?.grade ?? -1);
  const best = ws.map((js) => Math.max(...js.map((x) => grades[x.key]?.grade ?? -1)));
  console.log(`${label}: ${ws.length} warnings with posts | first post relevant (grade >= 1) ${pct(first.filter((g) => g >= 1).length / ws.length)}, same mechanism (2) ${pct(first.filter((g) => g === 2).length / ws.length)} | best of two: >=1 ${pct(best.filter((g) => g >= 1).length / ws.length)}, 2 ${pct(best.filter((g) => g === 2).length / ws.length)}`);
};
report(() => true, "All flagged warnings");
report((js) => js[0].truth.includes(js[0].hazard), "Correct warnings");
writeFileSync("docs/grounding-results.json", JSON.stringify({ jobs: jobs.length, graded: Object.keys(grades).length }, null, 1));
