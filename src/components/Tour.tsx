"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "./Lang";

/**
 * A guided, self-playing tour of the deal desk, about 40 seconds. It drives the page the way a
 * visitor would (clicks the real buttons), shows a caption for each step, and can be stopped at any time.
 */

type Step = { en: string; zh: string; run: (ctx: Ctx) => Promise<void> };
type Ctx = { wait: (ms: number) => Promise<void>; find: (sel: string, ms?: number) => Promise<HTMLElement | null>; focus: (el: Element | null) => void };

const $ = (sel: string) => document.querySelector<HTMLElement>(sel);
const press = (el: HTMLElement | null) => el?.click();
const hover = (el: Element | null, on: boolean) => el?.dispatchEvent(new MouseEvent(on ? "mouseover" : "mouseout", { bubbles: true, relatedTarget: document.body }));

const STEPS: Step[] = [
  {
    en: "A Shenzhen factory gets this order: 5,000 speakers from a new buyer in Dubai. It looks like a good day.",
    zh: "一家深圳工厂收到这封询盘：迪拜新客户要 5,000 台蓝牙音箱。看起来是个好日子。",
    run: async ({ wait, find, focus }) => {
      const chip = $(".samples .chip");
      if (chip && chip.getAttribute("aria-pressed") !== "true") press(chip);
      focus($(".papers textarea") ?? $(".papers"));
      await wait(2600);
      press($(".papers button.primary"));
      await find(".seachart");
      await wait(1600);
    },
  },
  {
    en: "Sea Chart marks each hazard on the route from inquiry to payment, and counts the Zhihu posts behind the warnings.",
    zh: "海图在“询盘到收款”的航线上标出每一处暗礁，并统计为预警作证的知乎帖子。",
    run: async ({ wait, focus }) => { focus($(".summary")); await wait(4200); },
  },
  {
    en: "Every warning comes from a sentence in the papers. Point at one, and its reef lights up on the chart.",
    zh: "每条预警都来自材料里的一句话。指向它，海图上对应的暗礁就会亮起。",
    run: async ({ wait, focus }) => {
      const marks = [...document.querySelectorAll<HTMLElement>(".read mark")];
      const m = marks.find((x) => /telex|电放/i.test(x.textContent ?? "")) ?? marks[marks.length - 1] ?? null;
      focus(m); hover(m, true);
      await wait(4200);
      hover(m, false);
    },
  },
  {
    en: "Sail as written: the voyage runs on to where the strongest hazard lands, and the captain's log says how it ends.",
    zh: "按现有条款出航：船驶向最强的那处暗礁，航海日志写下结局。",
    run: async ({ wait, find, focus }) => {
      focus($(".chartwrap"));
      await wait(700);
      press($("button.sail.risk"));
      await find(".voyage-status b.bad", 12000);
      await wait(3200);
    },
  },
  {
    en: "The proof: real Zhihu posts from exporters it happened to, with what they lost, the lesson, and a link to each post.",
    zh: "证据：亲历者的真实知乎帖子，写明损失了什么、教训是什么，并附原帖链接。",
    run: async ({ wait, focus }) => {
      press($(".voyage-status button.quiet"));
      await wait(400);
      focus($(".panel .case") ?? $(".panel"));
      await wait(5600);
    },
  },
  {
    en: "Write the countermeasures into the terms, and the same route clears every reef and gets paid.",
    zh: "把应对措施写进条款，同一条航线就能避开所有暗礁，顺利收款。",
    run: async ({ wait, find, focus }) => {
      focus($(".chartwrap"));
      await wait(700);
      press($(".voyage-buttons button.quiet"));
      await wait(500);
      press($("button.sail.safe"));
      await find(".voyage-status b.good", 15000);
      await wait(3000);
    },
  },
  {
    en: "And here they are as an ordinary reply to the buyer, ready to check and send.",
    zh: "这些条款会写成一封正常的商务回复，核对后即可发给客户。",
    run: async ({ wait, find, focus }) => {
      press(document.querySelectorAll<HTMLElement>(".tabs [role=tab]")[1] ?? null);
      await wait(500);
      press($(".main button.primary"));
      focus(await find(".main .reply", 8000));
      await wait(5200);
    },
  },
];

export function Tour({ onDone }: { onDone: () => void }) {
  const { t, lang } = useLang();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const stopped = useRef(false);
  const last = useRef<Element | null>(null);

  useEffect(() => {
    stopped.current = false;
    const wait = (ms: number) => new Promise<void>((res, rej) => setTimeout(() => (stopped.current ? rej(new Error("stopped")) : res()), ms));
    const find = async (sel: string, ms = 6000) => {
      for (let waited = 0; waited < ms; waited += 150) { const el = $(sel); if (el) return el; await wait(150); }
      return null;
    };
    const focus = (el: Element | null) => {
      last.current?.classList.remove("tour-focus");
      if (!el) return;
      el.classList.add("tour-focus");
      last.current = el;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    (async () => {
      try {
        for (let i = 0; i < STEPS.length; i++) { setStep(i); await STEPS[i].run({ wait, find, focus }); }
        last.current?.classList.remove("tour-focus");
        setDone(true);
      } catch { /* stopped */ }
    })();
    return () => { stopped.current = true; last.current?.classList.remove("tour-focus"); };
  }, []);

  const s = STEPS[step];
  return (
    <div className="tourbar" role="status" aria-live="polite">
      {done ? (
        <p>{t("That is Sea Chart. Paste a deal of your own on the left, or open the Case base and the Backtest to see the evidence and its limits.", "这就是海图。可以在左侧粘贴你自己的交易材料，或打开案例库和回测，查看证据与局限。")}</p>
      ) : (
        <p key={step}><span className="tourstep">{step + 1} / {STEPS.length}</span>{lang === "zh" ? s.zh : s.en}</p>
      )}
      <button className="quiet" onClick={() => { stopped.current = true; onDone(); }}>{done ? t("Close", "关闭") : t("Stop the tour", "停止导览")}</button>
    </div>
  );
}
