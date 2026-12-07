"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Bi, Lang } from "@/lib/types";

const Ctx = createContext<{ lang: Lang; set: (l: Lang) => void }>({ lang: "en", set: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    // A choice made with the toggle wins; otherwise a Chinese browser gets Chinese.
    try {
      const saved = localStorage.getItem("haitu-lang");
      if (saved === "zh" || saved === "en") setLang(saved);
      else if ((navigator.languages ?? [navigator.language]).some((l) => /^zh/i.test(l))) setLang("zh");
    } catch {}
  }, []);
  useEffect(() => { document.documentElement.lang = lang === "zh" ? "zh-CN" : "en"; }, [lang]);
  const set = (l: Lang) => { setLang(l); try { localStorage.setItem("haitu-lang", l); } catch {} };
  return <Ctx.Provider value={{ lang, set }}>{children}</Ctx.Provider>;
}

export function useLang() {
  const { lang, set } = useContext(Ctx);
  const t = (en: string, zh: string) => (lang === "zh" ? zh : en);
  const L = (b: Bi) => b[lang];
  return { lang, set, t, L };
}

export function TopBar() {
  const { lang, set, t } = useLang();
  const path = usePathname();
  const item = (href: string, label: string) => <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
  return (
    <header className="top">
      <Link href="/" className="brand">海图<span>Sea Chart</span></Link>
      <nav>
        {item("/", t("Deal desk", "交易台"))}
        {item("/cases", t("Case base", "案例库"))}
        {item("/backtest", t("Backtest", "回测"))}
      </nav>
      <button className="lang" onClick={() => set(lang === "en" ? "zh" : "en")} aria-label={t("Switch to Chinese", "切换为英文")}>{lang === "en" ? "中文" : "English"}</button>
    </header>
  );
}
