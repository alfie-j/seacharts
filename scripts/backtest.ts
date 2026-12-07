import { writeFileSync, mkdirSync } from "node:fs";
import { learningCurve, runBacktest, type Score } from "../src/lib/backtest";

const r = runBacktest();
const pct = (x: number) => `${Math.round(x * 100)}%`.padStart(4);
const row = (name: string, s: Score) => `  ${name.padEnd(38)} hit ${pct(s.hit)}   top-1 ${pct(s.top1)}   extra flags/story ${s.extras.toFixed(2)}   (n=${s.n})`;

console.log(`Case base: ${r.caseBase.cases} Zhihu posts`, r.caseBase.byReef);
console.log(`\nRules extractor vs hand annotation (case base): precision ${pct(r.extractor.precision)}, recall ${pct(r.extractor.recall)}`);
console.log("  most missed:", r.extractor.missed.map(([k, v]) => `${k}×${v}`).join(", "));
console.log("  most spurious:", r.extractor.spurious.map(([k, v]) => `${k}×${v}`).join(", "));
console.log(`\nThresholds chosen on the case base: matcher ${r.tuned.threshold}, baseline ${r.tuned.baselineTau}`);
console.log("\nLeave-one-out on the case base (annotated signals in):");
for (const [k, v] of Object.entries(r.leaveOneOut)) console.log(row(k, v));
console.log("\nHeld-out stories from other websites (raw text in, thresholds frozen):");
for (const [k, v] of Object.entries(r.heldOut)) console.log(row(k, v));
console.log(`\nSame stories cut before the outcome is revealed (heuristic cut, ${r.beforeLossKept} of ${r.heldOutRows.length} stories could be cut):`);
for (const [k, v] of Object.entries(r.beforeLoss)) console.log(row(k, v));
console.log(`\nTest set by kind:`, r.testKinds);
console.log(`\nHand-marked: held-out stories cut where the loss is revealed (n=${r.handMarkedRows.length}):`);
for (const [k, v] of Object.entries(r.handMarked)) console.log(row(k, v));
for (const x of r.handMarkedRows) console.log(`    ${x.flagged.some((f) => x.truth.includes(f)) ? "found " : "missed"} | baseline ${x.baseline.some((f) => x.truth.includes(f)) ? "found " : "missed"} | ${x.chars} chars | truth ${x.truth} | flagged ${x.flagged} | ${x.title.slice(0, 28)}`);
console.log(`\nDevelopment set: case-base stories cut by hand, rules reader, leave-one-out (n=${r.caseCut["Sea Chart (full)"].n}):`);
for (const [k, v] of Object.entries(r.caseCut)) console.log(row(k, v));
console.log(`\nSynthetic controls: ${r.controls.alarms} of ${r.controls.n} raised an alarm`, r.controls.rows.filter((c) => c.flagged.length));
if (process.argv.includes("--rows")) for (const x of r.heldOutRows) console.log(`${x.flagged.some((f) => x.truth.includes(f)) ? "HIT " : "MISS"} ${x.id} truth=${x.truth} flagged=${x.flagged} signals=${x.signals}`);

const curve = learningCurve([0.25, 0.5, 0.75, 1], 30, r.tuned.threshold);
console.log("\nDoes more data help? True hazard flagged on held-out stories, by size of case base (rules reader; average of 30 random subsets):");
for (const c of curve) console.log(`  ${String(c.cases).padStart(3)} cases   all items, full text ${pct(c.fullHit)}   stories cut by hand ${pct(c.cutHit)}`);

mkdirSync("docs", { recursive: true });
writeFileSync("docs/backtest-results.json", JSON.stringify({ ...r, learningCurve: curve }, null, 1));
