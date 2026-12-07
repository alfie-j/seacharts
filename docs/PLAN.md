# The plan

Written 2026-11-16, updated 2026-11-29, for whoever continues this. It says what to do, in what order, how to tell whether each step worked, and what to do in each case. The project rules are in the README.

## 1. The thesis, and how much of it is shown

**Thesis.** Translation is solved, so what sinks small exporters is missing experience. Zhihu holds that experience as first-hand stories. If those stories are turned into precedents described by observable signals, a live deal can be matched against them before the loss, and every warning can point to the post it came from.

| Claim | Status | Evidence |
|---|---|---|
| Zhihu holds enough real trade stories to build from | Shown | 63 cases from about 250 excerpts read |
| A general model can't spot these risks before the loss | **Disproved** | DeepSeek alone finds 83 to 88% of hazards on the 24 cut stories, more than Sea Chart's rules (67%) |
| The case base can back the model's warnings with real precedents | **Shown on small data** | 95% of the hazards DeepSeek finds correctly have a matching Zhihu post |
| Precedents add detection on top of the model | Slightly | Combined 92% against 83 to 88% for the model alone, with more extra flags |
| Signals beat words when the ending is removed | Shown on small data | 62% against 14% on 42 cut stories; 56% against 17% on the 18 newest, run once |
| The precedents shown are relevant to the deal | Shown by a model grader, spot-checked | First precedent relevant for all 36 graded warnings; a close match in about 6 of 10 (RESEARCH table J). A person should regrade |
| A real exporter finds it useful | Not tested | Nobody outside this project has used it |

The model experiment ran on 2026-11-29 with DeepSeek. Its outcome fell between the plan's "about equal" and "model clearly ahead" branches, and the design was inverted accordingly: in combined mode the model raises the hazards and the case base backs them (`combineWithModel` in `src/lib/match.ts`). The pitch moves from detection to grounding.

## 2. Critical path

Do these in order. Each has a decision attached.

### Step 1. Done: the general-model experiment (2026-11-29)

See `docs/RESEARCH.md` section 5, table I. Rerun with `NODE_USE_ENV_PROXY=1 DEEPSEEK_API_KEY=proxy-injected npm run backtest:ds -- all` (cached, free) or with `DEEPSEEK_MODEL=deepseek-flash`.

### Step 2. Mostly done: grounding quality (2026-11-29, table J)

Left to do: a person regrades the 36 warnings; DeepSeek runs on the 18 new test stories once its balance is topped up (it returned HTTP 402 after 5), then regrade. Original brief:

"A matching post exists" is not the same as "the post shown helps". For each of the 24 cut stories in combined mode, take the hazards raised and the top two precedents shown for each, and grade whether each precedent is relevant to that deal (same mechanism, similar terms or market). A person is best; DeepSeek with a fixed rubric is a usable first pass if its grades are spot-checked. Report the share of warnings whose first precedent is relevant. This is the number the pitch should rest on.

Also worth checking: does showing the precedent change what a seller would do? Even three exporters reacting to the Dubai demo would be evidence.

### Step 2b. Fill the case base where the model raises hazards with no post

Partly done on 2026-11-29: nine cases added, including the first four compliance-document cases. Count, on the 71 test items, the hazards DeepSeek raises that have no matching post (`modelFlagsBackedByPost` in `docs/backtest-ds-results.json` gives the share). Target those hazard types with Zhihu searches (the paid balance was not reaching the API on 2026-11-29: the key returned 30002 after the free 10; the owner should check the console) and annotate the new cases by hand.

### Step 3. Make the labels trustworthy (two hours of a person's time)

All labels and cut points were written by one AI reader. Ask the owner, or anyone with trade experience, to check the 71 test labels in `data/annotations/tests.jsonl` against the linked pages, the 42 test cut points, and a random 15 of the cases. Record agreement as a number. Until this is done, every result needs the caveat.

### Step 4. Grow the case base (ongoing, cheap)

- `npm run leads` ranks the unread posts. Read the top of the list and append the good ones to `cases.jsonl` and run `python3 scripts/research/build_cases.py`.
- When Zhihu quota is available, run the queries in `docs/RESEARCH.md` section 6. Product-compliance, sample fraud, sanctions and fake buyers are thin.
- Rerun `npm run backtest` after each batch and watch the learning curve. If it flattens, stop adding and work on the reader.

### Step 5. Build the demo around the strongest true statement

See `docs/PITCH.md`. Do not write the pitch before step 1; the claim depends on it.

## 3. Engineering backlog

Ordered by value. None blocks the critical path.

| Item | Why | Where |
|---|---|---|
| A symmetric match score | A deal showing two signals of a seven-signal case scores low; try it on the development set | `src/lib/match.ts` |
| Rules reader precision (46%) | It is the measured bottleneck without a model | `src/lib/taxonomy.ts` patterns; tune on cases only |
| Use safe-passage cases as negative evidence | Today they only show in the panel | `src/lib/match.ts` |
| Calibrate "evidence" to a frequency | The percentage is a score, not a probability; the label says "evidence" for that reason | `src/lib/match.ts`, backtest |
| File upload for PDF invoices and credit drafts | Real deal papers are files, not pasted text | new route; Zhihu has a PDF-parsing interface |
| Live "what does Zhihu say" lookups per hazard | Deeper sponsor integration; costs quota | `src/lib/zhihu.ts`, `/api/context` exists |
| Zhihu knowledge base as the case store | Sponsor integration. A default base exists; one Markdown upload failed to parse. Ask the owner before uploading anything | not started |
| Streaming for Direct Answer's larger models | The agent model timed out without it | `src/lib/zhihu.ts` |
| Persist a deal across visits | A deal moves through stages over weeks | not started |

## 4. Risks

| Risk | What to do |
|---|---|
| Zhihu quota stays at about 10 calls a day | It resets daily (confirmed 2026-11-29). The saved corpus is enough for the demo. Ask the organisers for a hackathon allowance; search costs 20 yuan per 1,000 calls if topping up is allowed |
| The model API is not reachable from the venue | The app works without it (rules reader, template reply, scripted drill). Record a video of the model-backed flow as a fallback. Ask the owner whether a specific model is required |
| A judge checks a case against its post | Good: every case links to its source. The risk is an annotation that overstates the excerpt. Step 2 reduces it |
| The country flags are treated as legal fact | They are as reported in posts. The interface should say so wherever a flag drives a warning |
| "Couldn't ChatGPT do this?" | It can spot most risks, and we say so. It cannot show that the risk has hit real exporters, link to them, or say what they lost and did. 95% of its correct warnings are backed by a Zhihu post in our case base |
| Excerpts are only about 1,000 characters | A case can miss what the full post says. Link out, and never quote beyond the excerpt |

## 5. Questions only the owner can answer

1. What are the judging criteria, and is the demo live, recorded or slides?
2. When is the deadline, and is anyone else on the team?
3. Is a particular model or platform required or favoured?
4. Which trade corridor should the demo go deep on? The data supports UAE (3 cases, one more from Saudi Arabia, plus compliance notes) and Brazil (4 cases, the clearest mechanism).
5. Should the repository stay private? It holds Zhihu excerpts.
6. Can someone with export experience review the labels?
