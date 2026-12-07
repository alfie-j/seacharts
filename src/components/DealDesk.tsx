"use client";
import { useMemo, useState } from "react";
import { countermeasures } from "@/lib/actions";
import { askZhihu, chartDeal, draftReplyFor, rehearseTurn, STATIC } from "@/lib/client/api";
import { CASE_BY_ID } from "@/lib/data";
import { DEBATE_BY_REEF } from "@/lib/data/debates";
import { SAMPLES } from "@/lib/data/samples";
import saved from "@/lib/data/zhida-saved.json";
import { COUNTRY_BY_CODE, REEF_BY_ID, SIGNAL_BY_ID, STAGE_LABEL } from "@/lib/taxonomy";
import { STAGES, type Analysis, type ReefHit, type ReefId } from "@/lib/types";
import { useLang } from "./Lang";
import { useCountUp, Typewriter } from "./motion";
import { SeaChart } from "./SeaChart";
import { Tour } from "./Tour";
import { Welcome } from "./Welcome";

type Tab = "hazard" | "reply" | "rehearse" | "zhihu";

/** The papers with every quoted signal marked; the active hazard's sentences are strong, the rest faint.
 *  Pointing at a sentence lights up the hazards it raised on the chart. */
function Marked({ text, items, active, onPoint }: {
  text: string; items: { id: string; evidence: string }[]; active: Set<string> | null; onPoint: (id: string | null) => void;
}) {
  const ranges: [number, number, string][] = [];
  for (const q of items) { const i = q.evidence ? text.indexOf(q.evidence) : -1; if (i >= 0) ranges.push([i, i + q.evidence.length, q.id]); }
  ranges.sort((a, b) => a[0] - b[0]);
  const out: React.ReactNode[] = [];
  let at = 0, n = 0;
  for (const [a, b, id] of ranges) {
    if (a < at) continue;
    const on = !active || active.has(id);
    out.push(text.slice(at, a), <mark key={a} className={on ? "on" : "faint"} style={{ animationDelay: `${0.25 + n++ * 0.22}s` }}
      onMouseEnter={() => onPoint(id)} onMouseLeave={() => onPoint(null)}>{text.slice(a, b)}</mark>);
    at = b;
  }
  out.push(text.slice(at));
  return <div className="read">{out}</div>;
}

/** Four numbers above the chart: what is ahead, the proof behind it, the worst reported loss, and when to act. */
function VoyageSummary({ analysis }: { analysis: Analysis }) {
  const { t, L } = useLang();
  const live = analysis.reefs.filter((r) => r.level !== "watch");
  const strong = live.filter((r) => r.level === "wreck").length;
  const caseIds = [...new Set(analysis.reefs.flatMap((r) => r.matches.map((m) => m.caseId)))];
  const losses = caseIds.map((id) => CASE_BY_ID[id]?.lossUsd ?? 0).filter((v) => v > 0);
  const worst = losses.length ? Math.max(...losses) : 0;
  const here = STAGES.indexOf(analysis.deal.stage);
  const steer = live.map((r) => STAGES.indexOf(REEF_BY_ID[r.reef].steerStage)).filter((i) => i >= here);
  const actAt = steer.length ? STAGES[Math.min(...steer)] : null;
  const a = useCountUp(live.length), b = useCountUp(caseIds.length), c = useCountUp(worst, 1200);
  return (
    <div className="summary" aria-label={t("Voyage summary", "航程摘要")}>
      <div className={live.length ? "bad" : "good"}><b>{a}</b><span>{live.length === 1 ? t("hazard on the route", "处暗礁在航线上") : t("hazards on the route", "处暗礁在航线上")}{strong ? t(`, ${strong} strong`, `，${strong} 处强匹配`) : ""}</span></div>
      <div><b>{b}</b><span>{t("Zhihu posts behind the warnings", "篇知乎帖子为预警作证")}</span></div>
      <div><b>{worst ? `$${c.toLocaleString("en-US")}` : "–"}</b><span>{worst ? t("largest loss reported in those posts", "这些帖子中报告的最大损失") : t("no loss figure in the matched posts", "匹配的帖子没有写明损失金额")}</span></div>
      <div className={live.length && !actAt ? "bad" : undefined}><b className="stage">{actAt ? L(STAGE_LABEL[actAt]) : live.length ? L(STAGE_LABEL[analysis.deal.stage]) : "–"}</b><span>{actAt ? (STAGES.indexOf(actAt) === here ? t("cheapest point to act: now", "成本最低的应对时机：现在") : t("cheapest point to act", "成本最低的应对时机")) : live.length ? t("past the cheapest point: act now to limit the loss", "已过最佳应对时机：现在行动以减少损失") : t("nothing to change before payment", "收款前无需修改条款")}</span></div>
    </div>
  );
}

export function DealDesk() {
  const { t, L, lang } = useLang();
  const [text, setText] = useState(SAMPLES[0].text);
  const [sample, setSample] = useState<string | null>(SAMPLES[0].id);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [selected, setSelected] = useState<ReefId | null>(null);
  const [tab, setTab] = useState<Tab>("hazard");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<{ llm: boolean; note: string | null; provider?: string | null; combined?: boolean; savedAt?: string }>({ llm: false, note: null });
  const [editing, setEditing] = useState(true);
  const [hoverReef, setHoverReef] = useState<ReefId | null>(null);
  const [pointSignal, setPointSignal] = useState<string | null>(null);
  const [touring, setTouring] = useState(false);

  async function chart(override?: string) {
    setBusy(true); setError(null);
    try {
      const json = await chartDeal(override ?? text);
      const a = json.analysis;
      setAnalysis(a); setMode({ llm: json.llm, note: json.note, provider: json.provider, combined: json.combined, savedAt: json.savedAt });
      setSelected(a.reefs[0]?.reef ?? null); setTab("hazard"); setEditing(false);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  const hit = analysis?.reefs.find((r) => r.reef === selected) ?? null;
  const focus = analysis?.reefs.find((r) => r.reef === (hoverReef ?? selected)) ?? null;
  const items = useMemo(() => analysis ? analysis.deal.signals.filter((s) => s.quoted).map((s) => ({ id: s.id, evidence: s.evidence })) : [], [analysis]);
  const active = useMemo(() => focus ? new Set(focus.signals) : null, [focus]);
  const glow = useMemo(() => analysis && pointSignal ? analysis.reefs.filter((r) => r.signals.includes(pointSignal)).map((r) => r.reef) : [], [analysis, pointSignal]);

  return (
    <div className={analysis ? "desk" : "desk fresh"}>
      <section className="papers" aria-label={t("Deal papers", "交易材料")}>
        <h2>{t("Deal papers", "交易材料")}</h2>
        <p className="note">{t("Paste the inquiry, chat, invoice or credit draft. Chinese and English can be mixed.", "粘贴询盘、聊天记录、发票或信用证草稿，中英文可以混用。")}</p>
        <div className="samples">
          {SAMPLES.map((s) => (
            <button key={s.id} className="chip" aria-pressed={sample === s.id} onClick={() => { setText(s.text); setSample(s.id); setEditing(true); }}>{L(s.label)}</button>
          ))}
        </div>
        {editing || !analysis
          ? <textarea value={text} onChange={(e) => { setText(e.target.value); setSample(null); }} aria-label={t("Deal papers", "交易材料")} />
          : <Marked key={JSON.stringify(analysis.reefs.map((r) => r.reef))} text={text} items={items} active={active} onPoint={setPointSignal} />}
        {analysis && !editing && items.length > 0 && <p className="note">{t("Marked: the sentences that raised a hazard. Point at one to find its reef on the chart.", "标记处是触发预警的原句；指向任意一句，海图上对应的暗礁会亮起。")}</p>}
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button className="primary" onClick={() => chart()} disabled={busy}>{busy ? t("Charting…", "绘制中…") : t("Chart this deal", "绘制本单海图")}</button>
          {analysis && !editing && <button className="quiet" onClick={() => setEditing(true)}>{t("Edit papers", "编辑材料")}</button>}
          {analysis && <button className="quiet" onClick={() => window.print()}>{t("Print or save the report", "打印或保存报告")}</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {analysis && <p className="note">{mode.savedAt
          ? t(`Saved result from DeepSeek (${mode.provider}), run on this sample on ${mode.savedAt}: hazards raised by the model, each backed by matching Zhihu posts where there are any. This public demo makes no live AI calls; deals you paste are read in your browser by the rules reader.`, `这是 DeepSeek（${mode.provider}）于 ${mode.savedAt} 对该示例的保存结果：暗礁由模型提出，并尽可能附上匹配的知乎帖子。本公开演示不实时调用 AI；你粘贴的交易由浏览器中的规则识别器读取。`)
          : mode.combined ? t(`Hazards raised by the model (${mode.provider}) reading the papers, each backed by matching Zhihu posts where there are any.`, `暗礁由模型（${mode.provider}）读取材料后提出，并尽可能附上匹配的知乎帖子。`)
          : mode.llm ? t("Read by the model and the rules together.", "由模型和规则共同识别。")
          : STATIC ? t("Read in your browser by the rules reader. This public demo makes no live AI calls; the first four samples show saved DeepSeek results, and the full version reads every deal with DeepSeek.", "由浏览器中的规则识别器读取。本公开演示不实时调用 AI；前四个示例展示的是保存的 DeepSeek 结果，完整版会用 DeepSeek 读取每一单。")
          : t("Read by rules only. Add a DeepSeek key for the model reader.", "仅由规则识别；配置 DeepSeek 密钥后可启用模型识别。")}{mode.note ? ` ${mode.note}` : ""}</p>}
        {analysis && analysis.deal.missing.length > 0 && <p className="note">{t("Not found in the papers: ", "材料中未找到：")}{analysis.deal.missing.map(L).join(t(", ", "、"))}</p>}
      </section>

      <section className="main">
        {!analysis ? (
          <Welcome onTry={() => { setText(SAMPLES[0].text); setSample(SAMPLES[0].id); chart(SAMPLES[0].text); }} onTour={() => { setText(SAMPLES[0].text); setSample(SAMPLES[0].id); setEditing(true); setTouring(true); }} />
        ) : (
          <>
            <VoyageSummary key={JSON.stringify(analysis.reefs.map((r) => r.reef))} analysis={analysis} />
            <div className="chartwrap"><SeaChart analysis={analysis} selected={selected} glow={glow} onHover={setHoverReef} onSelect={(r) => { setSelected(r); setTab("hazard"); }} onShowFixes={() => setTab("reply")} /></div>
            <div className="tabs" role="tablist">
              {(["hazard", "reply", "rehearse", "zhihu"] as Tab[]).map((k) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                  {k === "hazard" ? t("Hazard and precedents", "暗礁与前例") : k === "reply" ? t("What to send", "怎么回复") : k === "rehearse" ? t("Rehearse", "谈判演练") : t("Ask Zhihu", "问知乎直答")}
                </button>
              ))}
            </div>
            {tab === "hazard" && (hit ? <HazardPanel hit={hit} analysis={analysis} /> : <p>{t("Nothing was flagged. That means no matching posts, not that the deal is safe.", "没有标出暗礁。这只表示没有匹配到帖子，不代表这单没有风险。")}</p>)}
            {tab === "reply" && <ReplyPanel text={text} analysis={analysis} />}
            {tab === "rehearse" && <RehearsePanel analysis={analysis} lang={lang} />}
            {tab === "zhihu" && <ZhihuPanel />}
          </>
        )}
      </section>
      {analysis && <Report analysis={analysis} text={text} />}
      {touring && <Tour onDone={() => setTouring(false)} />}
    </div>
  );
}

function HazardPanel({ hit, analysis }: { hit: ReefHit; analysis: Analysis }) {
  const { t, L, lang } = useLang();
  const def = REEF_BY_ID[hit.reef];
  const seen = analysis.deal.signals.filter((s) => hit.signals.includes(s.id));
  return (
    <div className="panel">
      <div>
        <div className="reefhead">
          <h2>{L(def.name)}</h2>
          <p>{L(def.how)}</p>
          <div className="meter"><i><b style={{ width: `${Math.round(hit.evidence * 100)}%` }} /></i>
            <span>{t("Evidence", "证据强度")} {Math.round(hit.evidence * 100)}% · {hit.level === "wreck" ? t("strong match", "强匹配") : hit.level === "reef" ? t("match", "匹配") : t("weak, watch only", "较弱，仅提示")}</span></div>
          <p className="note" style={{ marginTop: 8 }}>
            {t("Loss lands at: ", "损失发生在：")}{L(STAGE_LABEL[def.wreckStage])}{t(". Cheapest to avoid at: ", "；最容易避开的环节：")}{L(STAGE_LABEL[def.steerStage])}{t(".", "。")}
            {hit.pastSteerPoint && <strong> {t("This deal is already past that point.", "本单已经过了这个环节。")}</strong>}
          </p>
          {hit.raisedBy && <p className="note">{t("Raised by: ", "提出者：")}{hit.raisedBy.map((b) => b === "model" ? t("the model reading your papers", "读取你材料的模型") : t(`${hit.matches.length} matching Zhihu ${hit.matches.length === 1 ? "post" : "posts"}`, `${hit.matches.length} 篇匹配的知乎帖子`)).join(t(" and ", "和"))}</p>}
          {hit.defusers.length > 0 && <p className="note">{t("Weakened by: ", "已被以下因素削弱：")}{hit.defusers.map((d) => L(SIGNAL_BY_ID[d].label)).join(t(", ", "、"))}</p>}
        </div>
        <h3>{t("In your papers", "你的材料中")}</h3>
        <ul className="evidence">
          {seen.map((s) => (
            <li key={s.id}>{L(SIGNAL_BY_ID[s.id].label)}<q>{s.quoted ? `“${s.evidence}”` : s.evidence}</q></li>
          ))}
        </ul>
        <h3>{t("What to do", "应对办法")}</h3>
        {def.mitigations.map((m) => (
          <div className="fix" key={m.id}>
            <h4>{L(m.action)}</h4>
            <div className="clause">{m.clause}</div>
            <div className="push"><span className="buyer">{t("If the buyer says: ", "如果客户说：")}“{m.pushback}”</span><br />{L(m.captain)}</div>
          </div>
        ))}
      </div>
      <div>
        <h3 style={{ marginTop: 0 }}>{t("What happened to others", "别人的经历")}</h3>
        {hit.matches.length === 0 && <p className="note">{t("No matching post in the case base yet. This hazard was flagged by rule from the signals on the left.", "案例库里暂无匹配帖子；这处暗礁是根据左侧信号按规则标出的。")}</p>}
        {hit.matches.map((mt) => {
          const c = CASE_BY_ID[mt.caseId];
          if (!c) return null;
          const where = c.market ? COUNTRY_BY_CODE[c.market]?.name : null;
          return (
            <article className="case" key={c.id}>
              <h4>{L(c.title)}</h4>
              <p>{L(c.lesson)}</p>
              <div className="meta">
                <span>{c.source.author}{c.source.badge ? ` · ${c.source.badge.slice(0, 14)}` : ""}</span>
                <span>{c.source.votes} {t("upvotes", "赞同")}</span>
                {where && <span>{L(where)}</span>}
                {c.lossUsd ? <span>{t("about", "约")} ${c.lossUsd.toLocaleString("en-US")}</span> : null}
                <span>{c.outcome === "near_miss" ? t("loss mostly avoided", "损失基本避免") : c.outcome === "dispute" ? t("dispute", "纠纷") : t("loss", "损失")}</span>
                <a href={c.source.url} target="_blank" rel="noreferrer">{t("Read on Zhihu", "在知乎阅读")}</a>
              </div>
              <div className="meta"><span>{t("Shared with your deal: ", "与本单相同：")}{mt.shared.map((s) => L(SIGNAL_BY_ID[s].label)).join(t("; ", "；"))}</span></div>
              <details><summary>{t("Excerpt from the post", "帖子摘录")}</summary><p lang={lang === "zh" ? undefined : "zh"}>{c.text}</p></details>
            </article>
          );
        })}
        {DEBATE_BY_REEF[hit.reef] && (() => { const d = DEBATE_BY_REEF[hit.reef]!; return (
          <>
            <h3>{t("Where experienced exporters disagree", "老外贸们的分歧")}</h3>
            <article className="case">
              <h4>{d.url ? <a href={d.url} target="_blank" rel="noreferrer">{L(d.question)}</a> : L(d.question)}</h4>
              <p className="note">{L(d.basis)}</p>
              {d.positions.map((p) => (
                <div key={p.stance.en} style={{ marginTop: 10 }}>
                  <strong>{L(p.stance)}{p.count ? ` · ${p.count}` : ""}</strong>
                  <p>{L(p.argument)}</p>
                  <div className="meta">{p.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}</div>
                </div>
              ))}
            </article>
          </>); })()}
        {analysis.safePassages.length > 0 && (
          <>
            <h3>{t("Sellers who got through with the same signals", "有相同信号但最终脱险的卖家")}</h3>
            {analysis.safePassages.slice(0, 2).map((mt) => { const c = CASE_BY_ID[mt.caseId]; return c ? (
              <article className="case" key={`s-${c.id}`}><h4>{L(c.title)}</h4><p>{L(c.lesson)}</p>
                <div className="meta"><span>{t("What protected them: ", "保护他们的是：")}{c.safe.map((s) => L(SIGNAL_BY_ID[s].label)).join(t("; ", "；"))}</span><a href={c.source.url} target="_blank" rel="noreferrer">{t("Read on Zhihu", "在知乎阅读")}</a></div>
              </article>) : null; })}
          </>
        )}
      </div>
    </div>
  );
}

function ReplyPanel({ text, analysis }: { text: string; analysis: Analysis }) {
  const { t, L } = useLang();
  const [reply, setReply] = useState<{ reply: string; by: "model" | "saved" | "template" } | null>(null);
  const [busy, setBusy] = useState(false);
  const steps = countermeasures(analysis);
  async function draft() {
    setBusy(true);
    try {
      setReply(await draftReplyFor(text, analysis));
    } finally { setBusy(false); }
  }
  return (
    <div>
      <p style={{ maxWidth: "64ch" }}>{steps.length ? t("These terms answer the hazards on the chart. The draft works them in as ordinary commercial terms.", "下面这些条款对应海图上的暗礁；草稿会把它们写成正常的商务条款。") : t("No hazards were flagged, so the draft only asks for what is missing.", "没有标出暗礁，草稿只会询问缺少的信息。")}</p>
      <ol>{steps.map((s) => <li key={s.id} style={{ marginBottom: 4 }}>{L(s.action)} <span className="note">({L(REEF_BY_ID[s.reef].name)})</span></li>)}</ol>
      <button className="primary" onClick={draft} disabled={busy}>{busy ? t("Drafting…", "起草中…") : t("Draft reply", "起草回复")}</button>
      {reply && (<>
        <p className="note" style={{ margin: "12px 0 6px" }}>{reply.by === "model" ? t("Drafted by DeepSeek in the buyer's language. Check it before sending.", "由 DeepSeek 用客户的语言起草，发送前请核对。") : reply.by === "saved" ? t("Saved draft written by DeepSeek for this sample, in the buyer's language. Check it before sending.", "DeepSeek 为该示例保存的草稿，使用客户的语言。发送前请核对。") : STATIC ? t("Template draft in English. In the full version DeepSeek writes it in the buyer's language.", "英文模板草稿；完整版会由 DeepSeek 用客户的语言起草。") : t("Template draft in English. With a DeepSeek key it is written in the buyer's language.", "英文模板草稿；配置 DeepSeek 密钥后会用客户的语言起草。")}</p>
        <Typewriter className="reply" text={reply.reply} />
      </>)}
    </div>
  );
}

function RehearsePanel({ analysis, lang }: { analysis: Analysis; lang: "en" | "zh" }) {
  const { t, L } = useLang();
  const steps = countermeasures(analysis);
  const [history, setHistory] = useState<{ role: "seller" | "buyer"; text: string; captain?: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    if (!msg.trim()) return;
    const next = [...history, { role: "seller" as const, text: msg.trim() }];
    setHistory(next); setMsg(""); setBusy(true); setErr(null);
    try {
      const r = await rehearseTurn(analysis, next.map(({ role, text }) => ({ role, text })), lang);
      if (r.status === "no_model") { setLive(false); setHistory(history); return; }
      if (r.status === "error") throw new Error(r.error);
      setLive(true); setHistory([...next, { role: "buyer", text: r.buyer, captain: r.captain }]);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  if (!steps.length) return <p>{t("Nothing to rehearse: no hazards were flagged.", "没有标出暗礁，无需演练。")}</p>;
  return (
    <div>
      <p style={{ maxWidth: "64ch" }}>{t("Practise holding your terms. Type what you would send; the buyer answers and the captain tells you what the answer means.", "练习守住条款：输入你要发的话，客户会回应，船长告诉你这句回应的真实含义。")}</p>
      {live === false && <p className="note" style={{ margin: "8px 0" }}>{STATIC ? t("Live rehearsal needs DeepSeek, which this public demo does not call. Below is the scripted drill: each line is how buyers in the precedents pushed back.", "实时演练需要 DeepSeek，本公开演示不实时调用。下面是脚本演练：每一句都是前例中客户的典型说法。") : t("Live rehearsal needs a DeepSeek key. Below is the scripted drill: each line is how buyers in the precedents pushed back.", "实时演练需要 DeepSeek 密钥。下面是脚本演练：每一句都是前例中客户的典型说法。")}</p>}
      {live !== false && (<>
        <div className="chat" aria-live="polite">
          {history.map((h, i) => h.role === "seller"
            ? <div key={i} className="seller">{h.text}</div>
            : <div key={i}><div className="buyerline">{h.text}</div>{h.captain && <p className="captain" style={{ marginTop: 6 }}>{t("Captain: ", "船长：")}{h.captain}</p>}</div>)}
          {busy && <div className="buyerline typing" aria-label={t("The buyer is typing", "客户正在输入")}><i /><i /><i /></div>}
        </div>
        <form className="chatform" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("Your message to the buyer", "你要发给客户的话")} aria-label={t("Your message to the buyer", "你要发给客户的话")} />
          <button className="primary" disabled={busy}>{busy ? "…" : t("Send", "发送")}</button>
        </form>
        {err && <p className="error" role="alert">{err}</p>}
      </>)}
      {live === false && steps.map((s) => (
        <div className="fix" key={s.id}>
          <h4>{L(s.action)}</h4>
          <div className="push"><span className="buyer">{t("Buyer: ", "客户：")}“{s.pushback}”</span></div>
          <p className="captain" style={{ margin: "6px 0" }}>{t("Captain: ", "船长：")}{L(s.captain)}</p>
          <div className="clause">{t("Hold the line: ", "守住这句：")}{s.clause}</div>
        </div>
      ))}
    </div>
  );
}

function ZhihuPanel() {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [live, setLive] = useState<{ question: string; answer: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function ask() {
    if (!q.trim()) return;
    setBusy(true); setMsg(null);
    try {
      const r = await askZhihu(q.trim());
      if ("answer" in r) setLive({ question: q.trim(), answer: r.answer });
      else setMsg(r.error === "static" ? t("This public demo does not call Zhihu live. The saved Direct Answer replies below show what it returns; the full version asks live.", "本公开演示不实时调用知乎。下方是已保存的直答回复；完整版会实时提问。") : r.error === "no_secret" ? t("Set ZHIHU_ACCESS_SECRET to ask live questions.", "配置 ZHIHU_ACCESS_SECRET 后才能实时提问。") : r.error === "quota" ? t("The Zhihu quota for today is used up. The saved replies are below.", "今日知乎额度已用完，下方是已保存的回复。") : r.error === "unreachable" ? t("Could not reach the server.", "无法连接服务器。") : t("Zhihu did not answer. Try again later.", "知乎没有返回结果，请稍后再试。"));
    } finally { setBusy(false); }
  }
  const items = [...(live ? [{ ...live, fetchedAt: 0, model: "" }] : []), ...saved];
  return (
    <div style={{ maxWidth: "78ch" }}>
      <p>{t("Zhihu Direct Answer (直答) writes a short briefing from Zhihu and the wider web. It names its sources in the text and gives no links, so treat it as background and check what matters.", "知乎直答会根据知乎和全网内容写一份简报。它在正文里注明来源但不给链接，请当作背景参考，重要内容自行核实。")}</p>
      <form className="chatform" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Ask about a market, a term or a document", "就某个市场、条款或单证提问")} aria-label={t("Question for Zhihu Direct Answer", "向知乎直答提问")} />
        <button className="primary" disabled={busy}>{busy ? "…" : t("Ask", "提问")}</button>
      </form>
      {msg && <p className="error" role="alert">{msg}</p>}
      {items.map((it) => (
        <details className="case" key={it.question} open={it.fetchedAt === 0}>
          <summary><strong lang="zh">{it.question}</strong></summary>
          <p className="note" style={{ margin: "6px 0" }}>{it.fetchedAt ? t(`Saved answer, fetched ${new Date(it.fetchedAt * 1000).toISOString().slice(0, 10)}`, `已保存的回答，获取于 ${new Date(it.fetchedAt * 1000).toISOString().slice(0, 10)}`) : t("Live answer", "实时回答")}</p>
          <div className="reply" lang="zh" style={{ maxHeight: 420, overflow: "auto" }}>{it.answer}</div>
        </details>
      ))}
    </div>
  );
}

/** Print-only memo: every hazard with the quotes that raised it, the terms to send and the Zhihu posts behind it. */
function Report({ analysis, text }: { analysis: Analysis; text: string }) {
  const { t, L } = useLang();
  const { deal } = analysis;
  const dest = deal.market ? COUNTRY_BY_CODE[deal.market]?.name : null;
  const live = analysis.reefs.filter((r) => r.level !== "watch");
  const watch = analysis.reefs.filter((r) => r.level === "watch");
  const steps = countermeasures(analysis);
  return (
    <section className="printreport" aria-hidden>
      <header>
        <h1>{t("Sea Chart deal report", "海图交易风险报告")}</h1>
        <p>{new Date().toISOString().slice(0, 10)} · {[deal.product, deal.quantity].filter(Boolean).join(" · ") || t("Product not stated", "未写明产品")}{dest ? ` · ${L(dest)}` : ""} · {[deal.incoterm, deal.payment, deal.depositPct !== null && !(deal.payment ?? "").includes("%") ? `${deal.depositPct}% ${t("deposit", "定金")}` : null].filter(Boolean).join(" · ")}</p>
        <p>{t("The deal is at: ", "本单当前环节：")}<b>{L(STAGE_LABEL[deal.stage])}</b>{t(". ", "。")}{t(`${live.length} ${live.length === 1 ? "hazard" : "hazards"} on the route${watch.length ? `, ${watch.length} to watch` : ""}.`, `航线上有 ${live.length} 处暗礁${watch.length ? `，另有 ${watch.length} 处需留意` : ""}。`)}</p>
      </header>
      {steps.length > 0 && (<>
        <h2>{t("Terms to send", "建议发出的条款")}</h2>
        <ol>{steps.map((s) => <li key={s.id}><b>{L(s.action)}</b> <span className="muted">({L(REEF_BY_ID[s.reef].name)})</span><div className="clause">{s.clause}</div></li>)}</ol>
      </>)}
      {analysis.reefs.map((r) => {
        const def = REEF_BY_ID[r.reef];
        const seen = deal.signals.filter((s) => r.signals.includes(s.id));
        return (
          <article key={r.reef}>
            <h2>{L(def.name)} <span className="muted">· {t("evidence", "证据强度")} {Math.round(r.evidence * 100)}% · {r.level === "wreck" ? t("strong match", "强匹配") : r.level === "reef" ? t("match", "匹配") : t("watch only", "仅提示")}</span></h2>
            <p>{L(def.how)} {t("Loss lands at: ", "损失发生在：")}{L(STAGE_LABEL[def.wreckStage])}{t("; cheapest to avoid at: ", "；最容易避开的环节：")}{L(STAGE_LABEL[def.steerStage])}{t(".", "。")}{r.pastSteerPoint ? t(" This deal is already past that point.", " 本单已经过了这个环节。") : ""}</p>
            {seen.length > 0 && <ul>{seen.map((s) => <li key={s.id}>{L(SIGNAL_BY_ID[s.id].label)}{t(": ", "：")}<q>{s.evidence}</q></li>)}</ul>}
            {r.matches.slice(0, 3).map((mt) => { const c = CASE_BY_ID[mt.caseId]; return c ? (
              <div className="prec" key={c.id}><b>{L(c.title)}</b>{c.lossUsd ? ` (${t("about", "约")} $${c.lossUsd.toLocaleString("en-US")})` : ""}<br />{L(c.lesson)}<br /><span className="muted">{[c.source.author, c.source.url].filter(Boolean).join(" · ")}</span></div>) : null; })}
            {r.matches.length === 0 && <p className="muted">{t("No matching Zhihu post yet.", "暂无匹配的知乎帖子。")}</p>}
          </article>
        );
      })}
      <h2>{t("Papers read", "读取的材料")}</h2>
      <pre>{text}</pre>
      <p className="muted">{t("Made with Sea Chart (海图), https://seacharts.netlify.app/. Hazards are raised from the papers and backed by Zhihu posts read through the Zhihu open platform. This is a checklist for a person, not legal or financial advice.", "由海图生成（https://seacharts.netlify.app/）。暗礁从材料中识别，并由通过知乎开放平台获取的知乎帖子作证。本报告供人工核对，不构成法律或财务建议。")}</p>
    </section>
  );
}
