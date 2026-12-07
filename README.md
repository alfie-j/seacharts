# 海图 Sea Chart

**Paste an export deal. See the hazards on its route from inquiry to payment, each backed by real Zhihu posts from exporters who lost money that way.**

**粘贴一单外贸交易的往来文件，海图会在“询盘到收款”的航线上标出暗礁，每一处都附上知乎上真实踩过坑的外贸人的帖子。**

Zhihu Hackathon S3 · 湾区共创季 · Track: AI × 出海 · Team ACE

| | |
|---|---|
| Live demo (no sign-in, no keys) | https://seacharts.netlify.app/ |
| Repository | https://github.com/alfie-j/seacharts |
| Product plan book | [English](docs/planbook/planbook-en.pdf) · [中文](docs/planbook/planbook-zh.pdf) |
| Demo video plan (Chinese voiceover, bilingual subtitles) | [docs/video/PLAN.md](docs/video/PLAN.md) |

![The deal desk with a Dubai sample deal charted](docs/deal-desk.png)

## Try it in one minute

0. Short on time? Press **Watch the 40-second tour**: it plays the whole story below with captions, and can be stopped at any time. The site opens in Chinese on a Chinese browser; switch with 中文 / English at the top right.
1. Open the live demo and press **Chart a Dubai deal now**. The ship sails from the home port to where the deal stands, and the hazards appear on the route. Four numbers above the chart give the hazard count, the Zhihu posts behind the warnings, the largest loss they report, and the cheapest point to act.
2. Point at a highlighted sentence in the papers: its reef lights up on the chart. Point at a reef: a card shows the top Zhihu precedent. Click it for the full proof: the posts, what was lost, the lesson, the countermeasures and a link to each original post.
3. Press **Sail as written**: the captain's log follows the voyage until it runs aground and stamps the LOSS. Press **Sail with the countermeasures**: the route bends round every live reef and is stamped PAID.
4. Open **What to send** and press **Draft reply**, or **Rehearse** to practise holding your terms. **Print or save the report** gives a one-page memo of every hazard, its quotes, the clauses to send and the Zhihu links.
5. Open **Case base** to filter the 63 cases by hazard or market, or search them; open **Backtest** for the evidence and its limits. Switch to 中文 at the top right at any time, or paste a deal of your own.

## What problem it solves

China's small exporters already have translation, templates and ad tools. What sinks them is missing experience: a first-time buyer in Dubai names his own forwarder, asks for a telex release, and offers to pay the deposit from "a partner company in Hong Kong". An experienced trader sees three hazards in that email. A two-person factory sees a good order.

That experience exists. It is spread across thousands of first-hand Zhihu answers where exporters describe exactly how they lost the money. Sea Chart turns those posts into a case base of precedents and holds each new deal up against it.

## Two versions

| | Public demo (Netlify, static) | Full version (server) |
|---|---|---|
| Sample deals | Four with DeepSeek results saved on 2026-12-06, labelled as saved; two more (Turkey, Russia) read by the rules reader in your browser | Live DeepSeek reading every time |
| Your own deals | Read in your browser by the rules reader | DeepSeek + rules + precedents, combined |
| Reply draft | Saved model draft for samples; template for your own deals | Live DeepSeek draft in the buyer's language |
| Negotiation rehearsal | Scripted drill from the precedents | Live: the model plays the buyer, a "captain" explains each answer |
| Ask Zhihu (直答) | Four saved Direct Answer replies | Live call to Zhihu Direct Answer |
| Keys, costs | None | DeepSeek key; Zhihu key optional |

The public demo makes no live AI or Zhihu calls, so it cannot run out of balance or quota while being judged, and every saved result says when and by which model it was made.

## How it works

1. **Signals.** A fixed vocabulary of about 60 observable facts, such as "buyer names the freight forwarder" or "bank account changed by email" (`src/lib/taxonomy.ts`).
2. **Reading.** Rules find signals in the pasted papers and quote the sentence they came from. In the full version DeepSeek also reads the papers and names the hazards it sees; a model signal is kept only if its quote appears word for word in the papers (`src/lib/extract/rules.ts`, `src/lib/llm/deepseek.ts`).
3. **Precedents.** 63 cases drawn from Zhihu posts, each a set of signals plus what happened, the loss and the lesson (`src/lib/data/cases.json`).
4. **Matching.** A deal matches a case by shared signals, weighted by how rare and specific each signal is. Matches group into 13 hazard types (暗礁), each with countermeasures (`src/lib/match.ts`).
5. **The chart.** Each hazard is drawn at the stage where the loss lands, linked to the stage where it is cheapest to avoid.

## What the evidence shows

The test that matters is a deal whose ending is not yet known. So stories from other websites, never used to build the case base, were cut by hand just before the loss is revealed, and each method read only what the seller knew at that point.

| Before the loss (24 stories) | Hazard found | Wrong extra flags per story |
|---|---|---|
| Text-similarity baseline | 21% | 0.38 |
| Sea Chart, rules reader | 67% | 0.33 |
| DeepSeek alone (Pro / Flash) | 83% / 88% | 0.29 / 0.21 |
| **DeepSeek + Zhihu precedents (what the app does)** | **92%** | 0.54 to 0.58 |

The test set then grew to 42 cut stories. On the 18 newest, run once on 2026-12-06 with nothing tuned in between:

| Before the loss (18 new stories) | Hazard found | Wrong extra flags per story |
|---|---|---|
| Text-similarity baseline | 17% | |
| Sea Chart, rules reader | 56% | 0.39 |
| DeepSeek alone (Pro / Flash) | 67% / 78% | 0.44 / 0.56 |
| **DeepSeek + Zhihu precedents** | **83% / 89%** | 0.94 / 1.06 |

All 42 together, as shown on the Backtest page:

| Before the loss (all 42 stories) | Hazard found | Wrong extra flags per story |
|---|---|---|
| Text-similarity baseline | 14% | 0.10 |
| Sea Chart, rules reader | 62% | 0.38 |
| DeepSeek alone (Pro / Flash) | 76% / 83% | 0.36 / 0.36 |
| **DeepSeek + Zhihu precedents** | **88% / 90%** | 0.74 / 0.76 |

Combining raises recall and roughly doubles the wrong extra flags. Where the rules reader and the text-similarity baseline disagree, the rules reader is right 23 times and the baseline 3 (two-sided sign test p < 0.001).

A general model already finds most of these risks. What it cannot do is show they are real. **95% of the hazards DeepSeek finds correctly on the first 24 are backed by at least one matching Zhihu post (81 to 92% on the new 18)**, with the loss, the lesson and what to do. That is the product: the model raises the risk; the Zhihu case base proves it and shows the way out.

**Limits, stated plainly.** One AI reader wrote the labels and cut points and no person has checked them yet; the rules were written knowing the test stories' themes; the test stories are public, so a model may have seen them in training; and n is small. Details in `docs/RESEARCH.md` section 5 (tables I to L).

## How Zhihu content is used

- Only through the official Zhihu open platform API (search, Direct Answer). Nothing is scraped.
- Every case links to the original post. Raw API responses are kept in `data/zhihu/raw/` exactly as returned, and each post's text is pinned to the day it was first fetched.
- The six sample deals and the control deals are written by hand and labelled so; they are never presented as Zhihu content.
- Content-farm fiction (named characters, dialogue, recycled headlines) is excluded from cases and tests.

## Run it yourself

Requires Node 22.

```bash
npm install
npm run dev            # http://localhost:3000, rules reader only without keys
```

With a DeepSeek key the app runs the full combined mode. Copy `.env.example` to `.env.local` and set:

```bash
DEEPSEEK_API_KEY=...          # required for live model reading, replies and rehearsal
DEEPSEEK_MODEL=deepseek-flash # or deepseek-v4-pro
ZHIHU_ACCESS_SECRET=...       # optional, for live Ask Zhihu
```

Checks and evaluation:

```bash
npm test               # 9 checks on the data and engine
npm run typecheck
npm run backtest       # the evaluation; writes docs/backtest-results.json
npm run backtest:ds -- cut   # DeepSeek on the hand-cut stories (answers cached in data/llm/)
```

### Deploy the public demo (Netlify or GitHub Pages)

The public demo is a static site: `npm run build:static` writes it to `out/`. It needs no keys or environment variables.

- **Netlify** (the live demo): drag the `out/` folder onto Netlify's manual deploy, or import the repository; `netlify.toml` sets the build command and the publish folder.
- **GitHub Pages**: `.github/workflows/pages.yml` builds and publishes on every push to the default branch of a public repository. Turn it on under **Settings → Pages → Source: GitHub Actions**; the site appears at `https://<owner>.github.io/<repository>/`.

To refresh the saved sample results: `npm run save-samples` with a DeepSeek key set.

### Deploy the full version (Vercel or any Node host)

1. Import the repository at vercel.com (framework: Next.js; defaults are fine).
2. Add the environment variables `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL=deepseek-flash`, and optionally `ZHIHU_ACCESS_SECRET`.
3. Deploy. Keys stay on the server; the browser never sees them.

Any host that runs `npm run build && npm start` works the same way. Note that `*.vercel.app` can be slow or blocked from mainland China; a host in Hong Kong or a custom domain avoids that.

## Where things are

| Path | What |
|---|---|
| `src/app`, `src/components` | The app: deal desk, case base, backtest page |
| `src/lib` | Engine: taxonomy, readers, matcher, backtest, DeepSeek and Zhihu clients |
| `src/lib/client/api.ts` | Switches between the server (full version) and the in-browser static demo |
| `data/zhihu` | Raw Zhihu open platform responses and the merged corpus (1,404 items) |
| `data/annotations` | Annotations that produce the case base and the test set |
| `data/llm` | Cached DeepSeek answers for every evaluation run |
| `scripts` | Evaluation, sample saving, static build; `scripts/research` pulled and processed the corpus |
| `docs/RESEARCH.md` | API findings, what the posts showed, every result and its limits |
| `docs/planbook` | The product plan book, LaTeX sources and PDFs |
| `docs/PLAN.md`, `PITCH.md`, `DESIGN.md`, `CORRIDOR-UAE.md` | Next steps, demo claims, design reasoning, the Shenzhen-to-UAE corridor |

## Team and originality

Team ACE: Alfie John, Chou Jui-ting. Contact: alfiejessonj@gmail.com.

Built for this competition. Uses Next.js, React, zod, Vitest, the DeepSeek API and the Zhihu open platform. Developed with the help of an AI coding assistant; the commit history and evaluation records are kept in this repository.
