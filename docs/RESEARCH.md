# Research notes

Observed on 2026-11-16 and 2026-11-29. Where something is an inference, it says so.

## 1. The Zhihu open platform

Base URL `https://developer.zhihu.com`. Every call sends `Authorization: Bearer <Access Secret>` and `X-Request-Timestamp: <unix seconds>`. Client: `src/lib/zhihu.ts`.

| Interface | Path | What came back |
|---|---|---|
| Zhihu search | `GET /api/v1/content/zhihu_search` | At most 10 results, no paging (`HasMore` is always false). `ContentText` is an excerpt capped near 1,000 characters. Carries upvotes, author, verification badge, `AuthorityLevel` 1 to 4, timestamps, link. |
| Web-wide search | `GET /api/v1/content/global_search` | At most 20 results. Excerpts are longer (up to about 3,000 characters). About half the results were Zhihu-hosted. `Filter` takes `host=="…"` and `publish_time` comparisons; Zhihu hosts cannot be filtered. |
| Question answers | `GET /api/v1/content/question_answers` | Pages through the answers under one question, 50 per call. Summaries are short: median about 200 characters. |
| Direct Answer (直答) | `POST /v1/chat/completions` | OpenAI-style chat. `zhida-fast-1p5` answered in about 13 seconds with a structured answer that names its sources in prose but returns no links. `zhida-thinking-1p5` answered once. `zhida-agent` timed out (HTTP 504) on its one non-streaming call. |
| Hot list | `GET /api/v1/content/hot_list` | 30 trending items: title, link, thumbnail, summary. Not trade-related. |
| Knowledge base | `/api/v1/knowledge/*` | A private default base now exists on the account (id `7708775977608071209`, empty). One upload of a Markdown file of case summaries failed with error 40006, "file parsing failed"; nothing was stored. Not retried: uploading is the owner's call. Search is untested. |
| Quota | `GET /api/v1/quota` | Free to call. |

Things that matter for the build:

- **No full text for other people's posts.** The only full-text interface covers the account's own posts.
- **`SortBy` on Zhihu search filters after ranking.** `VoteUpCount:none:(10,)` returned 6 results that were less on-topic. Plain queries worked better.
- **Paging parameters do nothing on Zhihu search.** Breadth has to come from many distinct queries.
- **Web-wide search can exclude Zhihu.** `Filter` with `host!="www.zhihu.com" AND host!="zhuanlan.zhihu.com"` worked and returned 20 non-Zhihu results. `host=="www.52by.com"` (a trade-forum site) returned 20; `host=="bbs.fobshanghai.com"` returned 1.
- **The same post comes back as a different excerpt on different days.** Three posts in the case base returned a different window of text on 2026-11-29 (one only 49% similar). `build_corpus.py` now pins a post's text to the day it was first fetched.
- **Quota is far below the advertised 5,000 a day, but it does reset daily.** The account shows 10 a day for search, web-wide search, question answers and knowledge base, and 2 for Direct Answer; the docs say unverified accounts get this low tier. On 2026-11-29 every counter was back at zero, so the allowance is daily, not one-time. The counter lags behind real use: on 2026-11-16, 19 Zhihu searches and 18 web-wide searches succeeded before error 30002 ("quota exceeded"). On 2026-11-29 the new key, which the owner says carries paid balance for about 10,000 calls, also returned 30002 after the free tier and the quota call still showed 10 a day, so the paid balance was not being applied.
- **Price after the free tier:** Zhihu search 20 yuan per 1,000 calls, web-wide search 5, Direct Answer 20.
- **An MCP server exists** at `https://developer.zhihu.com/api/mcp/v1` with the same four tools. Not used here.

### Checked 2026-12-02 against the platform's own docs

The full docs are saved in `data/zhihu/platform-docs-2026-12-02.json` (from `/console/api/v3/docs`), and the official zhihu-cli skill's hackathon page was read.

- **Error 30002 is not the daily limit.** 30001 is rate or daily quota; 30002 is "额外配置的累计成功次数额度耗尽", a separately configured cumulative cap on the account. That is what the new key hit on 2026-11-29, so the account has some extra cap set that was used up, or set at zero. Only Zhihu can say which: email openplatform@zhihu.com or ask in the hackathon group.
- **Paid calls** are charged per successful call, from 体验余额 (trial balance) first, then 充值余额 (topped-up balance); if neither covers a call it is refused. Prices per 1,000 calls: web-wide search 5 yuan, Zhihu search 20, hot list 10, Direct Answer 20, question answers 20, knowledge base search 10.
- **Free tiers depend on verification.** The current docs give defaults for verified accounts on some interfaces (question discovery 100 a day, creator 500, tools 10) against 10, 10 and 2 for "未实名等低额度用户". They no longer state a figure for search; the 5,000 a day seen in November is not in the current docs. On 2026-12-02 the account showed 10 a day for both searches and 2 for Direct Answer and hot list.
- **More quota:** the platform's FAQ says to email openplatform@zhihu.com with the use case and expected volume; they answer within a working day.



`data/zhihu/raw` holds every response, pulled by `scripts/research/pull_zhihu.py`: 28 Zhihu searches, 27 web-wide searches, 31 question-answer pages and 5 Direct Answer replies over two days. `build_corpus.py` merges them into `data/zhihu/corpus.jsonl`:

- 1,186 unique items, about 890,000 characters
- 218 Zhihu search excerpts, 459 web-wide excerpts, 509 answer summaries
- 912 of the 1,186 are Zhihu-hosted

About 200 of the highest-ranked items have been read (ranked by `scripts/research/triage.py`, which scores first-person story markers), plus the 48 answer summaries under one question about sample fees. `npm run leads` ranks every unread Zhihu post by how strongly it matches a hazard (`data/annotations/leads.jsonl`).

**Fiction is excluded.** Web-wide search returns many content-farm "stories" (mostly on toutiao.com and 163.com) with named characters, dialogue and the same headline told with different names and amounts. These are likely invented and are never used as cases or test items.

## 3. What the posts showed

These changed the design. Each is visible in the case base.

- **Old customers default.** Many open-account losses come from buyers of three to eight years who ask for looser terms order by order. "Repeat customer" is treated as a context signal, not a safe one.
- **Dirty money is a major hazard nobody planned for.** Payment in RMB to a personal card, payment by third parties, and requests to pass money on end with the seller's account frozen by police. Six cases. This became its own hazard type.
- **Holding the original bill of lading is not control.** In Brazil cargo is released without it. With a buyer-named forwarder issuing its own bill, the forwarder can release it. Ten cases, the largest group.
- **The same buyer behaves differently by document.** One Dubai case: the telex-released shipment was paid 50 days late, the to-order shipment on time.
- **Credit insurance is what actually saved people.** Most "loss mostly avoided" cases were paid by Sinosure, at 70% to 90%.
- **Letters of credit fail on wording.** Buyer-signed certificates and three extra words on a bill of lading were enough for refusal.
- **Product-compliance stories are missing.** No Zhihu case was found for battery documents or destination certificates, even after the 2026-11-29 searches aimed at them. That hazard is flagged by rule only. `docs/CORRIDOR-UAE.md` records what Direct Answer said about it.
- **Debt-collection write-ups are a rich source of independent stories.** A trade-forum site (52by.com) carries dozens of chronological case write-ups by collection firms: who the buyer was, the terms, what the buyer asked for, what the seller agreed, then the default. They are ideal held-out test items because the "before" is written out. They are also advertising, so they over-represent recovered debts.
- **Experienced exporters disagree, and the disagreement is useful.** On whether to charge for samples, 48 answers split roughly 24 "it depends on value and buyer", 16 "charge", 4 "free can be right" (an AI tally from summaries). Three such questions are in `src/lib/data/debates.ts` and shown beside the matching hazard.

Country flags in `src/lib/taxonomy.ts` (release without original bill, return needs consignee consent, currency shortage, sanctions) are as stated in the posts. They are not legal advice and each needs checking with a forwarder.

## 4. Case base, development set and test set

- **Case base:** 63 cases from Zhihu-hosted posts, in `data/annotations/cases.jsonl`. Each has a hazard type, outcome, market, signals, a one-line lesson in English and Chinese, and the link. Each is also marked by kind: 42 are **stories** with a usable "before" and have hand-set cut points (`startAt`, `cutAt`); 21 are reports or explainers. Nine were added on 2026-11-29 for thin hazards (including the first four compliance-document cases).
- **Development set:** the 42 case stories, cut by hand before the loss, each matched against the other 62 cases. All tuning of the reader and matcher happens here.
- **Test set:** 71 items from other websites, in `data/annotations/tests.jsonl`, labelled with the true hazard type. None is Zhihu-hosted and none shares a link with a case. By kind:
  - **42 stories** with hand-set cut points: the clean before-the-loss test. The first 24 were used in tables A to J; the last 18 (all from 52by.com, added late on 2026-11-29) were run once with the rules reader only (table K).
  - **18 reports** (news items, police notices, case briefs that state the outcome first) and **11 explainers**: used only in the full-text test.
- **Controls:** 5 ordinary, well-protected deals written by hand (`src/lib/data/controls.ts`), to check the system stays quiet.

Changes to the test set after a run, none followed by tuning on it: on 2026-11-16, four items were added to cover hazard types without one and one label was widened after reading more of the story; on 2026-11-29, 22 items were added (18 stories, 4 reports), and later the same day 18 more stories, each time with labels and cut points written before any run. One cut in the last batch was moved earlier before the run because it kept a line giving the ending away ("who knew this was the start of the scam").

All annotations, labels and cut points were written by one AI reader and have not been checked by a person.

## 5. Results

Run `npm run backtest`. Full output is in `docs/backtest-results.json`. Thresholds are chosen on the case base and frozen (now matcher 0.3, baseline 0.08, with 63 cases; tables A to H were first run with 54 cases at 0.25 and 0.06). Tables A to H use the rules reader; I and J add DeepSeek; K is the latest state.

**A. Before the loss: 24 independent stories, cut by hand where the loss is revealed.** This is the test of the product's main claim.

| Method | True hazard flagged | Ranked first | Extra flags per story |
|---|---|---|---|
| Sea Chart | 16 of 24 (67%) | 58% | 0.33 |
| Text-similarity baseline (TF-IDF, 3 nearest posts) | 5 of 24 (21%) | 21% | 0.38 |

On the stories where they disagree, Sea Chart was right 12 times and the baseline once. Exact two-sided sign test: p = 0.003.

**B. Development set: 36 case-base stories, cut by hand, leave-one-out.**

| Method | True hazard flagged | Ranked first | Extra flags per story |
|---|---|---|---|
| Sea Chart | 81% | 75% | 0.50 |
| Text-similarity baseline | 22% | 19% | 0.42 |

**C. How the reader changes moved both sets.** The reader was improved on 2026-11-29 using development-set misses only (defining hallmarks for each hazard, two Chinese phrasings, a staged-visit signal, a fix to a pattern that matched "customer"; see `git log`). The test set was then run once.

| | Before the changes | After |
|---|---|---|
| Development set (36) | 58% | 81% |
| Held-out stories (24) | 46% (11 of 24) | 67% (16 of 24) |

**D. All 53 held-out items, full text** (the ending is stated in most).

| Method | True hazard flagged | Ranked first | Extra flags per item |
|---|---|---|---|
| Sea Chart | 85% | 68% | 1.47 |
| Text-similarity baseline | 75% | 57% | 1.19 |

**E. Leave-one-out on the case base with hand-annotated signals (n=54):** Sea Chart 93% (81% without hallmark rules), baseline 63%.

**F. Size of the case base against hit rate** (average of 30 random subsets): 14 cases 73% full text / 60% stories cut by hand; 27 cases 78% / 63%; 41 cases 83% / 66%; 54 cases 85% / 67%.

**G. Rules reader against the annotations (case base):** precision 48%, recall 84%.

**H. Controls:** 0 of 5 raised an alarm.

**I. Against a general model (DeepSeek, 2026-11-29).** `scripts/backtest-ds.ts`, outputs saved in `data/llm/`. DeepSeek was given the text and the list of hazard types, with no signals and no case base.

| 24 held-out stories, cut by hand before the loss | True hazard flagged | Ranked first | Extra flags per story |
|---|---|---|---|
| Sea Chart, rules reader | 67% | 58% | 0.33 |
| Text-similarity baseline | 21% | 21% | 0.38 |
| DeepSeek alone, V4 Pro | 83% | 83% | 0.29 |
| DeepSeek alone, Flash | 88% | 88% | 0.21 |
| Sea Chart with the DeepSeek reader (Pro) | 88% | 67% | 1.13 |
| DeepSeek + precedents, combined (Pro) | 92% | 83% | 0.58 |
| DeepSeek + precedents, combined (Flash) | 92% | 88% | 0.54 |

95% of the hazards DeepSeek found correctly are backed by at least one matching Zhihu post (Pro and Flash alike). On all 53 items with full text, DeepSeek alone finds 96% (top-1 91%). On the development set (36 case stories), DeepSeek alone finds 72% against 81% for the rules, but the rules were tuned on that set.

"Combined" means DeepSeek's hazards plus any hazard the precedents match strongly ("wreck" level); this is what the app now does when a model is configured.

**J. Are the precedents shown relevant?** `scripts/grade-grounding.ts`, grades in `data/llm/grounding-grades.json`. For the 24 cut stories in combined mode, DeepSeek graded each flagged warning's top two precedents (2 = same mechanism and similar setup, 1 = same broad hazard, different setup, 0 = not relevant). 36 warnings had posts.

| | First precedent relevant (grade 1 or 2) | First precedent a close match (grade 2) |
|---|---|---|
| DeepSeek's grades, all 36 warnings | 100% | 89% |
| DeepSeek's grades, the 23 correct warnings | 100% | 87% |
| My spot-check of 10 random grades | 9 or 10 of 10 | 6 of 10 |

The grader is generous on the strict grade, mostly for warnings that were themselves a neighbouring hazard (it called a quality-dispute precedent "same mechanism" for a buyer who simply vanished). Defensible claim: the first precedent shown is relevant for essentially every warning, and a close match in roughly 6 of 10. A person grading the 36 would settle it.

**K. State at the end of 2026-11-29: 63 cases, 71 test items.** Rules reader, one run on the enlarged test set.

| Set | Sea Chart, rules | Ranked first | Extra flags | Text baseline |
|---|---|---|---|---|
| All 42 held-out stories, cut by hand | 62% (26 of 42) | 55% | 0.36 | 14% |
| The original 24 | 67% (16) | 58% | 0.33 | 13% (3) |
| The 18 new stories, never seen before this run | 56% (10) | 50% | 0.39 | 17% (3) |
| Development set, 42 case stories, leave-one-out | 69% | 67% | 0.45 | 10% |
| All 71 held-out items, full text | 77% | 61% | 1.32 | 54% |
| Case base leave-one-out, annotated signals (63) | 86% | 73% | 0.51 | 54% |

On the 42 stories, where the two disagree Sea Chart was right 23 times and the baseline 3 times (sign test p < 0.001). Controls: 0 of 5 raised an alarm. Rules reader against the annotations: precision 46%, recall 78%. Case base size against hit rate on cut stories: 16 cases 57%, 32 cases 59%, 47 cases 60%, 63 cases 62%.

The rules reader is weaker on the fresh 18 (56%) than on the 24 it was improved with in view (67%); that gap is what you would expect from the non-blind changes in table C. Of the 8 misses, 6 flagged nothing at all: the cut stops before any payment term the patterns recognise (a fake company one comma off a real one; a buyer who cuts the price after collecting the goods).

**DeepSeek on the 18 new stories** was finished on 2026-12-06: see table L.

The 42 stories are lopsided: 34 come from one site, 52by.com (a trade debt-collection firm writing up its own cases), and hazards like sample harvesting, sanctions and customs seizure have one story or none. The baseline on the original 24 is now 13% rather than table A's 21% because its threshold moved from 0.06 to 0.08 when the case base grew.

**L. DeepSeek on all 42 cut stories (2026-12-06), the 18 new ones reported apart.** `npm run backtest:ds -- cut` for Pro and Flash; the 5 new stories Pro had read before the balance ran out were reused, everything else was a first run. Nothing was tuned between table K and this run. The split is in `data/annotations/cut-first24.json`; rerun a subset with `DS_SUBSET=first24` or `DS_SUBSET=new18`.

| Hazard found before the loss | First 24 (Pro / Flash) | **18 new (Pro / Flash)** | All 42 (Pro / Flash) |
|---|---|---|---|
| Text-similarity baseline | 13% | 17% | 14% |
| Sea Chart, rules reader | 67% | 56% | 62% |
| DeepSeek alone | 83% / 88% | **67% / 78%** | 76% / 83% |
| DeepSeek + precedents, combined (what the app does) | 92% / 92% | **83% / 89%** | 88% / 90% |
| Wrong extra flags, combined | 0.58 / 0.54 | 0.94 / 1.06 | 0.74 / 0.76 |
| Correct model hazards backed by a Zhihu post | 100% / 95% | **92% / 81%** | 97% / 89% |

The first 24 reproduce table I (the Pro grounding figure moved from 95% to 100% because the case base grew from 54 to 63 cases). On the fresh 18, DeepSeek alone is weaker than on the first 24, and the precedents add more (16 and 11 points) at the cost of about one extra wrong flag per story. The correct but unbacked model hazards on the 18 were credit terms not honoured (Pro); L/C refusal, cargo released without payment and credit terms not honoured (Flash, whose reader picked out fewer matching signals). Grounding relevance (table J) has not been regraded on the 18.

**M. Rules-reader patterns widened from hand-written probe deals (2026-12-07).** Thirteen deals of the kind a visitor might paste into the public demo were written by hand (not taken from the test set or the case base; `scripts/probe-deals.ts`, run with `npx tsx scripts/probe-deals.ts`). The rules reader missed four classic setups: an MT103/SWIFT copy offered while the bank has not received the money, with a request to release the original B/L today; RMB paid by "a friend in Yiwu" into the boss's personal card; "write USD 8,000 on the invoice instead of the real 32,000"; and the seller asked to pay the buyer's visa and hotel costs. Six signal patterns were widened (`slip_before_funds`, `third_party_payer`, `rmb_private_account`, `telex_early`, `under_invoice`, `fee_upfront`) and D/A at a stated number of days now also counts as credit terms (`open_account`). All four probes are now flagged; the protected probe deal still raises nothing.

Then everything was rerun once with the cached DeepSeek answers (the 18 full-text items never cached were attempted and failed at the network, so nothing new was read or paid for). Leave-one-out, all 71 held-out items, the development set, the reader's precision and recall, and the five control deals: unchanged. On the 42 cut stories the rules reader's hit rate is unchanged at 62%; ranked first moved from 55% to 57% and wrong extra flags from 0.36 to 0.38 per story, because the D/A change added "cargo released without payment" to one story (web-eec68318, labelled credit terms). The change was kept rather than reverted, since reverting it because of a test result would be tuning on the test set. The DeepSeek rows did not change. `docs/backtest-ds-results.json` and `docs/backtest-deepseek-flash-results.json` were regenerated so every table agrees.

Two of the probes became hand-written demo samples (Turkey, SWIFT copy; Russia, RMB from a friend), read live by the rules reader in the public demo and labelled so. A stage cue for a ship still in transit ("the ship arrives tomorrow", 在途) was added at the same time; the backtest output was byte-identical afterwards.

On 2026-12-07 at 08:15, a check of the live site with a pasted deal showed that "our partner company will pay the deposit" (active voice) was not read as a third-party payer, though the passive "will be paid by our partner company" was. The English pattern for `third_party_payer` was widened to cover a partner, friend, agent or relative who will pay, send or transfer; the backtest output was byte-identical afterwards.

What this supports:

- **A general model already spots these hazards before the loss, better than Sea Chart's matcher.** DeepSeek alone beats the rules reader by 16 to 21 points on the cut stories, with fewer wrong flags. The earlier headline, 67% against 21%, was against a weak baseline. Detection is not the product's advantage.
- **The case base can prove almost every warning.** 95% of the hazards DeepSeek gets right on the first 24 have a matching Zhihu post (81 to 92% on the fresh 18, 89 to 97% on all 42), with its loss, its lesson and the countermeasures. A model alone cannot show that something has happened to real exporters, or link to them.
- **Precedents add detection on top of the model**: 83% or 88% to 92% on the first 24, and 67% or 78% to 83% or 89% on the fresh 18, at the cost of extra flags (about one more wrong flag per story on the 18).
- **Without the ending, matching on signals beats matching on words by a wide margin** (67% against 21%), and **the matcher is sound when the signals are right** (table E).

What it does not support:

- **Not a clean model comparison.** These stories are public and could be in DeepSeek's training data; that would flatter it. The case-base stories are Zhihu posts and DeepSeek did worse on those (72%), which is consistent with some contamination, or with the debt-collection stories being easier.
- **Not independent labels.** One AI reader wrote the labels and cut points. A person should check them (`docs/PLAN.md` step 3).
- **Not blind for the rules reader.** Test misses were seen before the reader changes on 2026-11-29; see table C.
- **Small.** 24 stories; 14 are debt-collection write-ups.

An earlier figure on 2026-11-16, 53% against 29% on 17 test items cut by rule, should not be used: most of those items were reports or explainers.

## 6. Queries still worth running

The list from 2026-11-16 was run on 2026-11-29. Worth running next, by purpose:

- **More independent stories for the test set** (web-wide search, 20 per call): `Filter: host=="www.52by.com"` with queries such as 外贸 欠款 案例 客户, 电放 提货 赖账, 尾款 拖欠 老客户, 信用证 拒付 案例; `host=="12335.mofcom.gov.cn"` (Ministry of Commerce complaint-centre case briefs; one found so far, excellent quality).
- **Thin hazards on Zhihu** (Zhihu search): 骗样品 经历, 认证 被扣 退运 经历, 信用证 拒付 亲身经历, 伊朗 俄罗斯 收款 退回 经历.
- **The UAE corridor**: 迪拜 自贸区 公司 核实, 阿联酋 信用证 外贸 经历.
- **Question answers** for the questions in `leads.jsonl` with the most matching answers.
