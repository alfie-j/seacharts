# Design notes

Why things are the way they are, so they are changed on purpose and not by accident.

## Engine

**Signals are the unit, not text.** A signal is something a seller can observe before anything goes wrong: who names the forwarder, when the balance is due, who is paying. Cases and deals are both described in signals, which is what lets a deal with no ending be compared to stories that have one.

**The vocabulary came from the posts.** It was written after reading the corpus. Several signals were not in the first plan: payment in RMB to a personal card, requests to pass money on, a lookalike address hidden in CC, terms loosened order by order. "Old customer" was planned as a safe signal and became a risk-context signal because so many defaults came from old customers.

**Two readers.** The rules reader (`extract/rules.ts`) is deterministic, free and quotes the sentence each signal came from. The model reader (`llm/deepseek.ts`) adds signals, but each must carry a quote that appears verbatim in the papers or it is dropped. Rules-only signals the model did not confirm are kept at lower confidence. The reason: a warning the seller cannot trace to their own words is not actionable, and a model must not be able to invent a risk.

**Matching** (`match.ts`). A deal matches a case when they share two risk signals, or one that is a hallmark of the case's hazard type. The score is the share of the case's signal weight found in the deal, raised slightly for the same market, region or industry and scaled by the post's credibility (Zhihu authority level and upvotes). A hazard's evidence combines its three best cases, plus a fixed amount for each hallmark signal present, and is cut by safe signals that defuse that hazard. Weights are computed from the case base (rarity, and how concentrated a signal is in one hazard type), not set by hand.

**Combined mode (since 2026-11-29).** When a model is configured, it reads the papers and names the hazards it sees, in parallel. `combineWithModel` makes the model's hazards lead, attaches whatever precedents match each one, adds hazards the precedents match strongly ("wreck") that the model missed, and shows weaker precedent-only hazards as "watch". This follows the measurement that a general model detects hazards better than the matcher, while the case base backs 95% of its correct warnings. Each hazard records who raised it, and the panel says so.

**"Evidence", not "risk".** The percentage is a matching score. It is not a probability of loss and the interface never calls it one.

**Hallmark rules exist because the case base is small.** Without them, hazards with few or no cases never fire. The interface says "no post yet" when a hazard was flagged by rule alone. As the case base grows, re-check whether they still earn their place (the backtest reports the run without them).

**Where the loss lands and where to avoid it.** Each hazard has both. A deal past the avoidance stage is told so, because the advice changes from "negotiate" to "limit the damage".

## Interface

**The subject is a nautical chart**, since 出海 is literally going to sea. The conventions are borrowed from real charts and each carries meaning:

- Water tint deepens around a hazard; land is buff. Hazards are drawn in chart magenta with the rock symbol inside a dotted danger circle.
- Following chart lettering, things at sea (hazards) are set in italic and things on land (ports, stages) upright.
- The number under a hazard is a sounding: how many posts support it.
- The course is the deal's stages; the boat is where the deal is now; a line from the selected hazard points to the stage where it is cheapest to avoid.

**The chart is the one bold element.** Everything else is plain type on white, in one family (IBM Plex Sans, with the condensed cut for figures). Fonts are bundled with the app so it does not depend on a font service at the venue.

**Honesty rules for copy:**

- Hand-written material is labelled as hand-written (demo deals, control deals).
- An empty chart says "no matching posts", never "safe".
- AI-written lessons and counts say so on the case-base page.
- Zhihu excerpts are shown as excerpts with a link, never as the full post.

**Bilingual, English default**, switchable in the header. Case titles show the post's own Chinese title in Chinese mode and a written English title in English mode.

**Layout holds at phone width**; the chart scales as one image.

## Data flow

```
Zhihu open platform ──▶ data/zhihu/raw ──▶ corpus.jsonl
                                            │  read and annotated
                                            ▼
                         data/annotations/{cases,tests}.jsonl
                                            │  build_cases.py
                                            ▼
                         src/lib/data/{cases,tests}.json ──▶ app and backtest
```

Deal papers never leave the server except to the model, and only when a key is set.
