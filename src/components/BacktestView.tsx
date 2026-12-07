"use client";
import type { BacktestResult, Score } from "@/lib/backtest";
import { REEF_BY_ID, SIGNAL_BY_ID } from "@/lib/taxonomy";
import type { ReefId } from "@/lib/types";
import { useLang } from "./Lang";

const pct = (x: number) => `${Math.round(x * 100)}%`;

type ModelRow = { n: number; hit: number; top1: number; extras: number };
type ModelSet = Record<string, ModelRow> & { grounding?: { modelFlagsBackedByPost: number; correctModelFlagsBackedByPost: number } };
type ModelResults = { pro: Record<string, ModelSet | string | number>; flash: Record<string, ModelSet | string | number> };

export function BacktestView({ r, models }: { r: BacktestResult; models?: ModelResults }) {
  const { t, L } = useLang();
  const reef = (id: string) => (REEF_BY_ID[id as ReefId] ? L(REEF_BY_ID[id as ReefId].name) : id);
  const NAMES: Record<string, [string, string]> = {
    "Sea Chart (full)": ["Sea Chart (full)", "海图（完整）"],
    "without signal weighting": ["without signal weighting", "去掉信号权重"],
    "without market context": ["without market context", "去掉市场背景"],
    "precedents only (no hallmark rules)": ["precedents only, no rules", "仅前例，不用规则"],
    "text similarity baseline": ["text-similarity baseline", "文本相似度基线"],
  };
  const sign = (() => {
    let a = 0, b = 0;
    for (const x of r.handMarkedRows) {
      const s = x.flagged.some((f) => x.truth.includes(f)), bl = x.baseline.some((f) => x.truth.includes(f));
      if (s && !bl) a++; if (bl && !s) b++;
    }
    const n = a + b, c = (k: number) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return v; };
    let tail = 0; for (let k = 0; k <= Math.min(a, b); k++) tail += c(k);
    const p = Math.min(1, (2 * tail) / 2 ** n);
    return { a, b, p: p < 0.001 ? "< 0.001" : `= ${p.toFixed(3)}` };
  })();
  const table = (rows: Record<string, Score>) => (
    <div className="tablewrap"><table>
      <thead><tr><th>{t("Method", "方法")}</th><th className="num">{t("True hazard flagged", "标出真实暗礁")}</th><th className="num">{t("Ranked first", "排在第一")}</th><th className="num">{t("Extra flags per story", "每篇多余标记")}</th><th className="num">n</th></tr></thead>
      <tbody>{Object.entries(rows).map(([k, s]) => (
        <tr key={k}><td>{t(...(NAMES[k] ?? [k, k]))}</td><td className="num">{pct(s.hit)}</td><td className="num">{pct(s.top1)}</td><td className="num">{s.extras.toFixed(2)}</td><td className="num">{s.n}</td></tr>
      ))}</tbody>
    </table></div>
  );
  return (
    <main className="page">
      <h1>{t("Backtest", "回测")}</h1>
      <p className="lede">{t(
        `The case base is ${r.caseBase.cases} Zhihu posts. The test is ${r.heldOutRows.length} stories from other websites that were never used to build it. Thresholds were chosen on the case base and then frozen.`,
        `案例库为 ${r.caseBase.cases} 篇知乎帖子；测试集为 ${r.heldOutRows.length} 篇来自其他网站、从未用于建库的文章。阈值在案例库上选定后冻结。`)}</p>
      {models && (() => {
        const cut = models.pro.cut as ModelSet, cutF = models.flash.cut as ModelSet;
        const rows: [string, string, ModelRow][] = [
          ["Sea Chart, rules reader", "海图，规则识别", cut["Sea Chart, rules reader"]],
          ["Text-similarity baseline", "文本相似度基线", { n: r.handMarked["text similarity baseline"].n, hit: r.handMarked["text similarity baseline"].hit, top1: r.handMarked["text similarity baseline"].top1, extras: r.handMarked["text similarity baseline"].extras }],
          ["DeepSeek alone (V4 Pro)", "DeepSeek 单独判断（V4 Pro）", cut["DeepSeek alone"]],
          ["DeepSeek alone (Flash)", "DeepSeek 单独判断（Flash）", cutF["DeepSeek alone"]],
          ["DeepSeek + precedents, combined (Pro)", "DeepSeek + 前例，组合（Pro）", cut["DeepSeek + precedents (combined)"]],
          ["DeepSeek + precedents, combined (Flash)", "DeepSeek + 前例，组合（Flash）", cutF["DeepSeek + precedents (combined)"]],
        ];
        const n = cut["DeepSeek alone"].n;
        const bars: { label: string; v: number; extras: number; app?: boolean }[] = [
          { label: t("Text-similarity baseline", "文本相似度基线"), v: rows[1][2].hit, extras: rows[1][2].extras },
          { label: t("Sea Chart rules reader (no AI)", "海图规则识别（不用 AI）"), v: rows[0][2].hit, extras: rows[0][2].extras },
          { label: t("DeepSeek alone (Flash)", "DeepSeek 单独判断（Flash）"), v: rows[3][2].hit, extras: rows[3][2].extras },
          { label: t("DeepSeek + Zhihu precedents (Sea Chart)", "DeepSeek + 知乎前例（海图）"), v: rows[5][2].hit, extras: rows[5][2].extras, app: true },
        ];
        return (<>
          <section className="headline" aria-label={t("Headline result", "主要结果")}>
            <div className="hl-bars">
              <h2>{t(`Did it name the hazard before the loss? ${n} real stories from other websites, cut by hand just before the loss`, `能否在损失之前指出暗礁？${n} 篇来自其他网站的真实故事，在损失揭晓前人工截断`)}</h2>
              {bars.map((b, i) => (
                <div className={b.app ? "hl-row app" : "hl-row"} key={b.label} title={t(`${b.label}: ${pct(b.v)} found, ${b.extras.toFixed(2)} wrong extra flags per story`, `${b.label}：命中 ${pct(b.v)}，每篇多余标记 ${b.extras.toFixed(2)}`)}>
                  <span className="hl-label">{b.label}</span>
                  <span className="hl-track"><i style={{ width: pct(b.v), animationDelay: `${0.15 + i * 0.18}s` }} /></span>
                  <span className="hl-val">{pct(b.v)}</span>
                </div>
              ))}
              <p className="note">{t(`Share of stories where the true hazard was flagged. The price of combining: wrong extra flags rise from ${bars[2].extras.toFixed(2)} to ${bars[3].extras.toFixed(2)} per story. Full tables, including DeepSeek Pro, are below.`, `真实暗礁被标出的故事比例。组合的代价：每篇多余标记从 ${bars[2].extras.toFixed(2)} 增加到 ${bars[3].extras.toFixed(2)}。完整表格（含 DeepSeek Pro）见下文。`)}</p>
            </div>
            <div className="hl-stat">
              <b>{pct(cut.grounding?.correctModelFlagsBackedByPost ?? 0)}</b>
              <span>{t("of the hazards DeepSeek Pro finds correctly are backed by at least one real Zhihu post, with the loss and the lesson", "DeepSeek Pro 正确找到的暗礁，至少有一篇真实知乎帖子作证，附带损失与教训")}</span>
              <p className="note">{t("A general model already spots most risks. What Sea Chart adds is proof: what happened to other exporters, and what to send instead.", "通用大模型已经能发现大多数风险。海图增加的是证据：别的出口商遇到了什么，以及应该怎么回复。")}</p>
            </div>
          </section>
          <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 8px" }}>{t("Against a general model, before the loss", "与通用大模型对比：损失发生之前")}</h2>
          <p style={{ maxWidth: "72ch", marginBottom: 10 }}>{t(`The same ${n} held-out stories, cut by hand before the loss. DeepSeek was given the list of hazard types and nothing else. It finds the hazard more often than Sea Chart's rules, with no more wrong flags. So detection is not where the case base adds value; backing each warning with real posts is.`, `同样 ${n} 篇留出故事，在损失之前人工截断。DeepSeek 只拿到暗礁类型列表。它找到暗礁的比例高于海图的规则识别，错误标记不比规则多。所以案例库的价值不在于发现风险，而在于为每条警告找到真实帖子作证。`)}</p>
          <div className="tablewrap"><table>
            <thead><tr><th>{t("Method", "方法")}</th><th className="num">{t("True hazard flagged", "标出真实暗礁")}</th><th className="num">{t("Ranked first", "排在第一")}</th><th className="num">{t("Extra flags per story", "每篇多余标记")}</th></tr></thead>
            <tbody>{rows.map(([en, zh, x]) => <tr key={en}><td>{t(en, zh)}</td><td className="num">{pct(x.hit)}</td><td className="num">{pct(x.top1)}</td><td className="num">{x.extras.toFixed(2)}</td></tr>)}</tbody>
          </table></div>
          <p className="note" style={{ margin: "8px 0 24px", maxWidth: "72ch" }}>{t(`${pct(cut.grounding?.correctModelFlagsBackedByPost ?? 0)} of the hazards DeepSeek found correctly are backed by at least one matching Zhihu post. These stories are public and could be in the model's training data.`, `DeepSeek 正确找到的暗礁中，有 ${pct(cut.grounding?.correctModelFlagsBackedByPost ?? 0)} 至少有一篇匹配的知乎帖子作证。这些故事是公开的，可能在模型的训练数据中。`)}</p>
        </>);
      })()}

      <div className="caveat">
        <strong>{t("Read these numbers with care.", "请谨慎解读这些数字。")}</strong>{" "}
        {t("The test stories are told after the event, so this measures whether the system names the right hazard, not whether it would have warned in time. Both the cases and the test labels were written by one AI reader and not checked by a person. The samples are small.",
          "测试文章都是事后叙述，所以这里衡量的是系统能否指对暗礁，而不是能否提前预警。案例和测试标签都由同一个 AI 标注，未经人工核对。样本量很小。")}
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 8px" }}>{t("Held-out stories from other websites", "来自其他网站的留出文章")}</h2>
      {table(r.heldOut)}
      <p className="note" style={{ margin: "8px 0 24px", maxWidth: "72ch" }}>{t("Raw text goes in and the rules reader extracts the signals. On full stories the text-similarity baseline does at least as well: a story that names what went wrong is easy to match by its words.", "输入原文，由规则识别信号。在完整文章上，文本相似度基线的表现不逊于海图：文章里直接写出了出了什么事，按字面就容易匹配。")}</p>

      <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 8px" }}>{t("Before the loss: the test that matters", "损失发生之前：真正要紧的检验")}</h2>
      <p style={{ maxWidth: "72ch", marginBottom: 10 }}>{t(
        `A live deal has no ending yet, so the fair test removes the ending. Only ${r.testKinds.story ?? 0} of the ${r.heldOutRows.length} held-out items are stories with a "before"; the rest are news reports (${r.testKinds.report ?? 0}) and explainers (${r.testKinds.explainer ?? 0}) that state the outcome up front.`,
        `进行中的交易还没有结局，所以公平的检验要把结局去掉。${r.heldOutRows.length} 篇留出文章中只有 ${r.testKinds.story ?? 0} 篇是有“事前”部分的故事，其余是开头就交代结局的新闻报道（${r.testKinds.report ?? 0} 篇）和科普文章（${r.testKinds.explainer ?? 0} 篇）。`)}</p>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "14px 0 6px" }}>{t("Held-out stories, cut by hand where the loss is revealed", "留出故事，人工标出损失揭晓处并截断")}</h3>
      {table(r.handMarked)}
      <p className="note" style={{ margin: "8px 0 16px", maxWidth: "72ch" }}>{t(`Each story is cut by hand at the first sentence that reveals the loss, so only what the seller knew beforehand is read. On the stories where the two methods disagree, Sea Chart was right ${sign.a} times and text similarity ${sign.b} (two-sided sign test p ${sign.p}). The labels and cut points were set by one AI reader and have not been checked by a person.`, `每篇故事都在第一句透露损失的话之前人工截断，只读取卖家事前已知的内容。在两种方法结论不同的故事中，海图对了 ${sign.a} 次，文本相似度对了 ${sign.b} 次（双侧符号检验 p ${sign.p}）。标签和截断点由同一个 AI 设定，尚未经人工核对。`)}</p>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "14px 0 6px" }}>{t("Development set: case-base stories cut by hand, each matched against the other cases", "开发集：案例库故事人工截断后，与其余案例匹配")}</h3>
      {table(r.caseCut)}
      <p className="note" style={{ margin: "8px 0 24px", maxWidth: "72ch" }}>{t("This is where the reader and matcher were tuned. The held-out stories above were checked once after the changes were frozen.", "识别器和匹配器只在这里调整。上面的留出故事在改动冻结后只检验了一次。")}</p>

      <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 8px" }}>{t("Leave-one-out on the case base", "案例库留一法")}</h2>
      {table(r.leaveOneOut)}
      <p className="note" style={{ margin: "8px 0 24px", maxWidth: "72ch" }}>{t("Each case is removed and matched against the rest, using its hand-annotated signals. This isolates the matcher from the reader.", "每次移除一个案例，用其人工标注的信号与其余案例匹配；这样把匹配器和识别器分开评估。")}</p>

      <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 8px" }}>{t("The rules reader against the annotations", "规则识别器与标注对比")}</h2>
      <p style={{ maxWidth: "72ch" }}>{t(`Precision ${pct(r.extractor.precision)}, recall ${pct(r.extractor.recall)} on the case base. The reader is the weakest part: it finds most annotated signals but adds about as many again.`, `在案例库上精确率 ${pct(r.extractor.precision)}、召回率 ${pct(r.extractor.recall)}。识别器是最弱的一环：能找到大部分标注信号，但又多报了差不多同样多。`)}</p>
      <p className="note" style={{ margin: "6px 0 24px", maxWidth: "72ch" }}>{t("Most over-reported: ", "多报最多的：")}{r.extractor.spurious.slice(0, 5).map(([k, n]) => `${L(SIGNAL_BY_ID[k].label)} ×${n}`).join(t("; ", "；"))}</p>

      <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 8px" }}>{t("Ordinary deals", "普通交易")}</h2>
      <p style={{ maxWidth: "72ch", marginBottom: 24 }}>{t(`${r.controls.alarms} of ${r.controls.n} well-protected control deals raised an alarm. The control deals were written by hand for this test; the corpus has almost no stories where nothing went wrong.`, `${r.controls.n} 笔条款稳妥的对照交易中有 ${r.controls.alarms} 笔触发了警报。对照交易是为本测试手写的；语料里几乎没有“什么都没发生”的故事。`)}</p>

      <details className="allrows"><summary><h2 style={{ fontSize: 18, fontWeight: 500, margin: 0, display: "inline" }}>{t(`Each held-out story (${r.heldOutRows.length})`, `逐篇结果（${r.heldOutRows.length} 篇）`)}</h2></summary>
      <div className="tablewrap"><table>
        <thead><tr><th></th><th>{t("Story", "文章")}</th><th>{t("True hazard", "真实暗礁")}</th><th>{t("Sea Chart flagged", "海图标出")}</th><th>{t("Baseline flagged", "基线标出")}</th></tr></thead>
        <tbody>{r.heldOutRows.map((x) => {
          const ok = x.flagged.some((f) => x.truth.includes(f));
          return (<tr key={x.id}>
            <td className={ok ? "hit" : "miss"}>{ok ? t("found", "命中") : t("missed", "未中")}</td>
            <td><a href={x.url} target="_blank" rel="noreferrer">{x.title.slice(0, 44)}</a><div className="note">{x.host}</div></td>
            <td>{x.truth.map(reef).join(t(", ", "、"))}</td>
            <td>{x.flagged.map(reef).join(t(", ", "、")) || "—"}</td>
            <td>{x.baseline.map(reef).join(t(", ", "、")) || "—"}</td>
          </tr>);
        })}</tbody>
      </table></div></details>
    </main>
  );
}
