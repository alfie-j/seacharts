"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CASES } from "@/lib/data";
import { REEF_BY_ID } from "@/lib/taxonomy";
import type { ReefId } from "@/lib/types";
import { useLang } from "./Lang";
import { useCountUp } from "./motion";
import { Ship } from "./SeaChart";
import flash from "../../docs/backtest-deepseek-flash-results.json";

// Headline figures come from the saved DeepSeek (Flash) run on the held-out stories cut before the loss.
const COMBINED = flash.cut["DeepSeek + precedents (combined)"];
const FOUND = Math.round(COMBINED.hit * COMBINED.n), OF = COMBINED.n;
const BACKED = Math.round(flash.cut.grounding.correctModelFlagsBackedByPost * 10);

// An illustrative voyage: the dashed course as written runs over a reef; the green course steers clear.
const AS_WRITTEN = "M112,172 C300,172 600,170 892,150";
const PROTECTED = "M112,172 C200,170 280,192 360,184 S480,132 560,136 S660,178 730,172 S840,152 892,150";
const REEFS: { id: ReefId; x: number; y: number; r: number; above: boolean }[] = [
  { id: "fake_buyer", x: 360, y: 104, r: 34, above: true },
  { id: "release_without_payment", x: 562, y: 204, r: 44, above: false },
  { id: "tainted_funds", x: 728, y: 92, r: 38, above: true },
];

function HeroChart() {
  const { t, L } = useLang();
  const [still, setStill] = useState(false);
  useEffect(() => { setStill(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false); }, []);
  return (
    <div className="herochart">
      <svg viewBox="0 0 1000 300" role="img" aria-label={t("Illustration: a ship steering around reefs from home port to payment", "示意图：一艘船绕开暗礁，从起运港驶向收款")}>
        <rect width="1000" height="300" fill="var(--paper)" />
        <g className="graticule">{[250, 500, 750].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="300" />)}{[100, 200].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}</g>
        {Array.from({ length: 16 }, (_, i) => ({ x: 170 + ((i * 263) % 660), y: 30 + ((i * 131) % 250), d: (i % 5) * 0.9 })).map((w, i) => (
          <path key={i} className="wave" style={{ animationDelay: `${w.d}s` }} d={`M${w.x},${w.y} q4,-3.5 8,0 t8,0`} />
        ))}
        {REEFS.map((r, i) => (
          <g key={r.id}>
            <circle cx={r.x} cy={r.y} r={r.r} fill="var(--shoal)" />
            <circle cx={r.x} cy={r.y} r={r.r * 0.55} fill="var(--shoal-deep)" />
            <circle cx={r.x} cy={r.y} r={r.r * 0.55} className="ping" style={{ animationDelay: `${0.6 + i * 0.9}s` }} />
            <circle cx={r.x} cy={r.y} r={12} fill="none" stroke="var(--magenta)" strokeWidth="2" strokeDasharray="1.5 4.5" strokeLinecap="round" />
            <path d={`M${r.x - 6},${r.y} L${r.x + 6},${r.y} M${r.x},${r.y - 6} L${r.x},${r.y + 6}`} stroke="var(--magenta)" strokeWidth="1.8" />
            <text className="sea" x={r.x} y={r.above ? r.y - r.r - 8 : r.y + r.r + 18} fontSize="14" textAnchor="middle" fill="var(--magenta)">{L(REEF_BY_ID[r.id].name)}</text>
          </g>
        ))}
        <path d="M0,0 L120,0 C96,60 128,110 88,170 C62,212 80,256 46,300 L0,300 Z" fill="var(--land)" stroke="var(--land-edge)" />
        <path d="M1000,0 L888,0 C914,70 876,120 920,180 C948,222 920,262 950,300 L1000,300 Z" fill="var(--land)" stroke="var(--land-edge)" />
        <text x="16" y="26" fontSize="14" fontWeight="500">{t("Home port", "起运港")}</text>
        <text x="984" y="26" fontSize="14" fontWeight="500" textAnchor="end">{t("Payment", "收款")}</text>
        <path d={AS_WRITTEN} fill="none" stroke="var(--magenta)" strokeWidth="1.2" strokeDasharray="6 6" opacity="0.55" />
        <text x="470" y="160" fontSize="11.5" fontFamily="var(--font-cond)" fill="var(--magenta)" opacity="0.8">{t("as written", "按现有条款")}</text>
        <path d={PROTECTED} fill="none" stroke="var(--safe)" strokeWidth="2.2" strokeLinecap="round" />
        <text x="600" y="128" fontSize="11.5" fontFamily="var(--font-cond)" fill="var(--safe)">{t("with the countermeasures", "按应对条款")}</text>
        <g transform={still ? "translate(560,136)" : undefined}>
          {!still && <animateMotion dur="11s" repeatCount="indefinite" rotate="auto" path={PROTECTED} keyPoints="0;1;1" keyTimes="0;0.88;1" calcMode="linear" />}
          <g transform="scale(1.25)"><Ship /></g>
        </g>
      </svg>
    </div>
  );
}

export function Welcome({ onTry, onTour }: { onTry: () => void; onTour?: () => void }) {
  const { t } = useLang();
  const cases = useCountUp(CASES.length, 1200), found = useCountUp(FOUND, 1200), backed = useCountUp(BACKED, 1200);
  return (
    <div className="welcome">
      <p className="eyebrow">{t("Zhihu Hackathon S3 · AI × 出海", "知乎黑客松 S3 · AI × 出海")}</p>
      <h1>{t("Before you sail, see where others ran aground.", "出海之前，先看清别人触过的礁。")}</h1>
      <p className="lede">{t("Sea Chart reads your deal papers, marks each hazard on the route from inquiry to payment, and backs it with Zhihu posts from the exporters it happened to.", "海图读取你的交易材料，在询盘到收款的航线上标出每一处暗礁，并附上亲历者在知乎上写下的真实经历。")}</p>
      <HeroChart />
      <div className="cta">
        <button className="primary big" onClick={onTry}>{t("Chart a Dubai deal now →", "用一单迪拜询盘试试 →")}</button>
        {onTour && <button className="tourbtn" onClick={onTour}>▶ {t("Watch the 40-second tour", "观看 40 秒导览")}</button>}
        <span className="note">{t("Or pick another sample deal, or paste your own papers.", "也可以选择其他示例交易，或粘贴你自己的材料。")}</span>
      </div>
      <ol className="steps">
        <li><b>{t("Paste the papers", "粘贴材料")}</b>{t("Inquiry, chat, proforma invoice, in Chinese or English.", "询盘、聊天记录、形式发票，中英文皆可。")}</li>
        <li><b>{t("See the reefs", "看见暗礁")}</b>{t("Each placed where the loss lands, with the sentences that raised it.", "每处暗礁标在损失发生的位置，并高亮触发它的原句。")}</li>
        <li><b>{t("Read the proof", "查看证据")}</b>{t("Real Zhihu posts: what was lost, the lesson, what protects you.", "真实的知乎帖子：损失了什么、教训是什么、怎样才能避免。")}</li>
        <li><b>{t("Send the reply", "发出回复")}</b>{t("Terms that steer clear, drafted in the buyer's language.", "用客户的语言起草回复，把保护条款写进去。")}</li>
      </ol>
      <div className="stats">
        <div><b>{cases}</b><span>{t("cases drawn from Zhihu posts, each linked to the original", "个来自知乎帖子的案例，均附原帖链接")}</span></div>
        <div><b>{found} / {OF}</b><span>{t("held-out stories where the hazard was found before the loss (model + Zhihu precedents)", "篇未参与建库的故事中，在损失发生前找出了暗礁（模型＋知乎先例）")}</span></div>
        <div><b>{t(`~${backed} in 10`, `约${"零一二三四五六七八九"[backed]}成`)}</b><span>{t("of the model's correct warnings are backed by a Zhihu post", "模型判断正确的预警有知乎帖子作证")}</span></div>
      </div>
      <p className="note"><Link href="/backtest">{t("How we tested, and the limits →", "测试方法与局限 →")}</Link></p>
    </div>
  );
}
