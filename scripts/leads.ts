/**
 * Ranks unread Zhihu posts in the corpus by how strongly they match a hazard, so a person or
 * the most promising ones can be read first. Machine-made and unreviewed.
 * Output: data/annotations/leads.jsonl
 */
import { readFileSync, writeFileSync } from "node:fs";
import { CASES } from "../src/lib/data";
import { extractDeal } from "../src/lib/extract/rules";
import { analyse } from "../src/lib/match";

type Row = { id: string; kind: string; url: string; title: string; text: string; votes: number | null; authority: string };
const rows = readFileSync("data/zhihu/corpus.jsonl", "utf-8").trim().split("\n").map((l) => JSON.parse(l) as Row);
const used = new Set(CASES.map((c) => c.source.url));
const leads = rows
  .filter((r) => r.url.includes("zhihu.com") && !used.has(r.url) && r.text.length >= 100)
  .map((r) => {
    const a = analyse(extractDeal(r.text), CASES, { threshold: 0.25 });
    const top = a.reefs.filter((x) => x.level !== "watch");
    return { id: r.id, kind: r.kind, url: r.url, title: r.title, votes: r.votes ?? 0, authority: r.authority, chars: r.text.length,
      predicted: top.map((x) => x.reef), strength: Number((top[0]?.evidence ?? 0).toFixed(2)), signals: a.deal.signals.filter((s) => s.by !== "derived").map((s) => s.id) };
  })
  .filter((l) => l.predicted.length)
  .sort((a, b) => b.strength - a.strength || b.votes - a.votes);
writeFileSync("data/annotations/leads.jsonl", leads.map((l) => JSON.stringify(l)).join("\n") + "\n");
const by: Record<string, number> = {};
for (const l of leads) by[l.predicted[0]] = (by[l.predicted[0]] ?? 0) + 1;
console.log(leads.length, "leads;", { qa: leads.filter((l) => l.kind === "qa").length, longer: leads.filter((l) => l.kind !== "qa").length }, by);
