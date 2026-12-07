import { describe, expect, it } from "vitest";
import { runBacktest } from "../src/lib/backtest";
import { CASES, TESTS } from "../src/lib/data";
import { SAMPLES } from "../src/lib/data/samples";
import { extractDeal } from "../src/lib/extract/rules";
import { analyse, combineWithModel } from "../src/lib/match";
import { REEF_BY_ID, SIGNAL_BY_ID } from "../src/lib/taxonomy";

const run = (id: string) => analyse(extractDeal(SAMPLES.find((s) => s.id === id)!.text), CASES, { threshold: 0.25 });
const flagged = (id: string) => run(id).reefs.filter((r) => r.level !== "watch").map((r) => r.reef);

describe("data", () => {
  it("every case uses known signals and hazard types, and is a Zhihu post", () => {
    for (const c of CASES) {
      expect(REEF_BY_ID[c.reef!], c.id).toBeDefined();
      for (const s of [...c.signals, ...c.safe]) expect(SIGNAL_BY_ID[s], `${c.id}: ${s}`).toBeDefined();
      expect(c.source.url).toContain("zhihu.com");
    }
  });
  it("no held-out story is a Zhihu post or shares a link with a case", () => {
    const urls = new Set(CASES.map((c) => c.source.url));
    for (const t of TESTS) { expect(t.url).not.toContain("zhihu.com"); expect(urls.has(t.url)).toBe(false); }
  });
});

describe("demo deals", () => {
  it("Dubai: flags release without payment first, and third-party payment", () => {
    const a = run("dubai");
    expect(a.deal.market).toBe("AE");
    expect(a.reefs[0].reef).toBe("release_without_payment");
    expect(flagged("dubai")).toContain("tainted_funds");
    expect(a.reefs[0].matches.length).toBeGreaterThan(2);
  });
  it("Brazil D/P: flags release without payment and the squeeze at port", () => {
    expect(run("brazil").deal.market).toBe("BR");
    expect(flagged("brazil")).toEqual(expect.arrayContaining(["release_without_payment", "abandon_squeeze"]));
  });
  it("account-change email: flags payment diversion and does not read 'send us' as the United States", () => {
    expect(flagged("email")).toEqual(["payment_diversion"]);
    expect(run("email").deal.market).toBeNull();
  });
  it("protected repeat order: flags nothing", () => {
    expect(flagged("safe")).toEqual([]);
  });
  it("evidence quotes are verbatim text from the papers", () => {
    const text = SAMPLES[0].text;
    for (const s of extractDeal(text).signals) if (s.quoted) expect(text).toContain(s.evidence);
  });
});

describe("backtest", () => {
  it("runs, and no control deal raises an alarm", () => {
    const r = runBacktest();
    expect(r.heldOutRows.length).toBe(TESTS.length);
    expect(r.controls.alarms).toBe(0);
    expect(r.leaveOneOut["Sea Chart (full)"].hit).toBeGreaterThan(r.leaveOneOut["text similarity baseline"].hit);
  });
});

describe("combined mode", () => {
  it("leads with the model's hazards, keeps their precedents, adds strong precedent-only hazards and demotes weak ones", () => {
    const base = run("dubai");
    const strongOnly = base.reefs.find((r) => r.level === "wreck" && r.reef !== "payment_diversion")!;
    const c = combineWithModel(base, ["payment_diversion", "not_a_hazard"]);
    expect(c.reefs[0].reef).toBe("payment_diversion");
    expect(c.reefs[0].raisedBy).toContain("model");
    expect(c.reefs.find((r) => r.reef === strongOnly.reef)?.level).toBe("wreck");
    expect(c.reefs.some((r) => (r.reef as string) === "not_a_hazard")).toBe(false);
    for (const r of c.reefs) if (!r.raisedBy?.includes("model") && r.level !== "wreck") expect(r.level).toBe("watch");
  });
});
