"use client";
import { useMemo, useState } from "react";
import { CASES } from "@/lib/data";
import { COUNTRY_BY_CODE, REEF_BY_ID, REEFS, SIGNAL_BY_ID, STAGE_LABEL } from "@/lib/taxonomy";
import type { ReefId, TradeCase } from "@/lib/types";
import { useLang } from "./Lang";
import { useCountUp } from "./motion";

const money = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : `$${Math.round(v / 1000)}k`);

export function CaseBase() {
  const { t, L, lang } = useLang();
  const [reef, setReef] = useState<ReefId | null>(null);
  const [market, setMarket] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const losses = CASES.map((c) => c.lossUsd ?? 0).filter((v) => v > 0).sort((a, b) => a - b);
  const median = losses.length ? losses[Math.floor(losses.length / 2)] : 0;
  const markets = useMemo(() => {
    const n: Record<string, number> = {};
    for (const c of CASES) if (c.market && COUNTRY_BY_CODE[c.market]) n[c.market] = (n[c.market] ?? 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1]);
  }, []);
  const byReef = useMemo(() => REEFS.map((r) => ({ r, n: CASES.filter((c) => c.reef === r.id).length })).sort((a, b) => b.n - a.n), []);
  const maxN = Math.max(...byReef.map((x) => x.n));

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return CASES.filter((c) => (!reef || c.reef === reef) && (!market || c.market === market) && (!needle || [c.title.en, c.title.zh, c.lesson.en, c.lesson.zh, c.text, c.source.author ?? ""].some((s) => s.toLowerCase().includes(needle))))
      .sort((a, b) => (b.lossUsd ?? 0) - (a.lossUsd ?? 0) || (b.source.votes ?? 0) - (a.source.votes ?? 0));
  }, [reef, market, q]);

  const a = useCountUp(CASES.length), b = useCountUp(losses.length), c = useCountUp(median, 1200), d = useCountUp(markets.length);

  return (
    <main className="page">
      <h1>{t("Case base", "案例库")}</h1>
      <p className="lede">{t(
        `${CASES.length} cases read from Zhihu posts through the Zhihu open platform. Each links to the original post. The lesson and the signals were written by an AI reader from an excerpt of about 1,000 characters and have not been checked by a person.`,
        `共 ${CASES.length} 个案例，来自通过知乎开放平台获取的知乎帖子，每个案例都链接到原帖。经验总结和信号标注由 AI 根据约1000字的摘录撰写，尚未经人工核对。`)}</p>

      <div className="summary cb-summary">
        <div><b>{a}</b><span>{t("real Zhihu cases, each with a link", "个真实知乎案例，均附原帖链接")}</span></div>
        <div><b>{b}</b><span>{t("state a loss figure", "个写明了损失金额")}</span></div>
        <div className="bad"><b>{median ? `$${c.toLocaleString("en-US")}` : "–"}</b><span>{t(`median loss stated; the largest is ${money(losses[losses.length - 1] ?? 0)}`, `损失金额中位数；最高 ${money(losses[losses.length - 1] ?? 0)}`)}</span></div>
        <div><b>{d}</b><span>{t("named markets; many posts do not name one", "个明确的目标市场；不少帖子未写明")}</span></div>
      </div>

      <section className="cb-filters" aria-label={t("Filter cases", "筛选案例")}>
        <div className="cb-reefs" role="group" aria-label={t("Hazard", "暗礁类型")}>
          <button className="cb-reef" aria-pressed={reef === null} onClick={() => setReef(null)}>
            <span className="cb-name">{t("All hazards", "全部暗礁")}</span><span className="cb-n">{CASES.length}</span>
          </button>
          {byReef.map(({ r, n }, i) => (
            <button key={r.id} className="cb-reef" aria-pressed={reef === r.id} onClick={() => setReef(reef === r.id ? null : r.id)} title={L(r.how)}>
              <span className="cb-name">{L(r.name)}</span>
              <span className="cb-bar"><i style={{ width: `${(n / maxN) * 100}%`, animationDelay: `${0.1 + i * 0.05}s` }} /></span>
              <span className="cb-n">{n}</span>
            </button>
          ))}
        </div>
        <div className="cb-side">
          <input className="cb-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search titles, lessons and posts (中文 or English)", "搜索标题、教训或原文")} aria-label={t("Search cases", "搜索案例")} />
          <div className="samples cb-markets" role="group" aria-label={t("Market", "市场")}>
            <button className="chip" aria-pressed={market === null} onClick={() => setMarket(null)}>{t("All markets", "全部市场")}</button>
            {markets.map(([code, n]) => (
              <button key={code} className="chip" aria-pressed={market === code} onClick={() => setMarket(market === code ? null : code)}>{L(COUNTRY_BY_CODE[code].name)} <span className="note">{n}</span></button>
            ))}
          </div>
          {reef && (() => { const r = REEF_BY_ID[reef]; return (
            <div className="cb-reefnote">
              <strong>{L(r.name)}</strong>
              <p>{L(r.how)}</p>
              <p className="note">{t("Loss lands at: ", "损失发生在：")}{L(STAGE_LABEL[r.wreckStage])}{t(". Cheapest to avoid at: ", "；最容易避开的环节：")}{L(STAGE_LABEL[r.steerStage])}{t(".", "。")}</p>
              {r.mitigations[0] && <p className="note">{t("First countermeasure: ", "首要对策：")}{L(r.mitigations[0].action)}</p>}
            </div>); })()}
        </div>
      </section>

      <p className="note" aria-live="polite" style={{ margin: "0 0 10px" }}>{t(`Showing ${shown.length} of ${CASES.length}, largest stated loss first.`, `显示 ${shown.length} / ${CASES.length} 个，按写明的损失从高到低排列。`)}</p>
      <div className="cb-grid">
        {shown.map((x, i) => <CaseCard key={x.id} c={x} i={i} lang={lang} />)}
        {shown.length === 0 && <p className="note">{reef && !CASES.some((c) => c.reef === reef) ? t("No cases yet. This hazard is flagged by rule only.", "暂无案例，这类暗礁目前只能按规则标出。") : t("No case matches these filters.", "没有符合条件的案例。")}</p>}
      </div>
    </main>
  );
}

function CaseCard({ c, i, lang }: { c: TradeCase; i: number; lang: "en" | "zh" }) {
  const { t, L } = useLang();
  const where = c.market ? COUNTRY_BY_CODE[c.market] : null;
  return (
    <article className={`case cb-card ${c.outcome}`} style={{ animationDelay: `${Math.min(i, 12) * 0.04}s` }}>
      <div className="cb-tags">
        {c.reef && <span className="cb-tag">{L(REEF_BY_ID[c.reef].name)}</span>}
        <span className={`cb-out ${c.outcome}`}>{c.outcome === "near_miss" ? t("loss mostly avoided", "损失基本避免") : c.outcome === "dispute" ? t("dispute", "纠纷") : t("loss", "损失")}</span>
        {c.lossUsd ? <span className="cb-loss">{t("about", "约")} ${c.lossUsd.toLocaleString("en-US")}</span> : null}
      </div>
      <h4>{L(c.title)}</h4>
      <p>{L(c.lesson)}</p>
      <div className="meta">
        <span>{c.source.author}</span>
        {c.source.votes ? <span>{c.source.votes} {t("upvotes", "赞同")}</span> : null}
        {where && <span>{L(where.name)}</span>}
        <a href={c.source.url} target="_blank" rel="noreferrer">{t("Read on Zhihu", "在知乎阅读")}</a>
      </div>
      <details>
        <summary>{t("Warning signs before the loss, and the excerpt", "损失前的预警信号与摘录")}</summary>
        <ul className="cb-signals">{c.signals.map((s) => SIGNAL_BY_ID[s] && <li key={s}>{L(SIGNAL_BY_ID[s].label)}</li>)}</ul>
        <p lang={lang === "zh" ? undefined : "zh"} className="cb-excerpt">{c.text}</p>
      </details>
    </article>
  );
}
