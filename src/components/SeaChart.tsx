"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { countermeasures } from "@/lib/actions";
import { CASE_BY_ID } from "@/lib/data";
import { COUNTRY_BY_CODE, REEF_BY_ID, STAGE_LABEL } from "@/lib/taxonomy";
import { STAGES, type Analysis, type ReefHit, type ReefId } from "@/lib/types";
import { useLang } from "./Lang";

const W = 1000, H = 450;
const X0 = 118, X1 = 882;
const yAt = (x: number) => 222 + 20 * Math.sin(((x - X0) / (X1 - X0)) * (STAGES.length - 1) * 0.95);
const pt = (i: number) => { const x = X0 + (i * (X1 - X0)) / (STAGES.length - 1); return { x, y: yAt(x) }; };

const LEFT_COAST = "M0,0 L132,0 C104,66 140,124 92,190 C60,236 84,292 52,340 C34,384 62,418 36,450 L0,450 Z";
const RIGHT_COAST = "M1000,0 L878,0 C906,76 868,134 918,202 C950,258 916,302 950,360 C968,394 946,428 972,450 L1000,450 Z";

/** Smooth curve through points (Catmull-Rom as cubic Béziers). */
function smooth(p: { x: number; y: number }[]): string {
  let d = `M${p[0].x},${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c;
    d += ` C${b.x + (c.x - a.x) / 6},${b.y + (c.y - a.y) / 6} ${c.x - (e.x - b.x) / 6},${c.y - (e.y - b.y) / 6} ${c.x},${c.y}`;
  }
  return d;
}

/** Break a long hazard name into two lines so neighbouring labels do not collide. */
function lines(name: string): string[] {
  if (name.length <= 22 || !name.includes(" ")) return [name];
  const mid = name.length / 2;
  let cut = -1;
  for (let i = 0; i < name.length; i++) if (name[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  return [name.slice(0, cut), name.slice(cut + 1)];
}

/** Path length at which the path reaches a given x (the route always runs left to right). */
function lengthAtX(path: SVGPathElement, x: number): number {
  const total = path.getTotalLength();
  let lo = 0, hi = total;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (path.getPointAtLength(mid).x < x) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Fixed scatter of wave marks, so the sea looks the same on every render.
const WAVES = Array.from({ length: 26 }, (_, i) => ({ x: 170 + ((i * 263) % 660), y: 40 + ((i * 151) % 370), d: (i % 5) * 0.9 }));

type Phase = "intro" | "idle" | "sailing" | "wrecked" | "arrived";
type LogLine = { x: number; text: string; kind: "plain" | "good" | "bad" | "warn" };

export function SeaChart({ analysis, selected, onSelect, onShowFixes, glow = [], onHover }: {
  analysis: Analysis; selected: ReefId | null; onSelect: (r: ReefId) => void; onShowFixes?: () => void;
  /** Hazards to light up, e.g. while the reader points at a sentence in the papers. */
  glow?: ReefId[];
  onHover?: (r: ReefId | null) => void;
}) {
  const { t, L } = useLang();
  const uid = useId().replace(/:/g, "");
  const { deal, reefs } = analysis;
  const here = Math.max(0, STAGES.indexOf(deal.stage));
  const course = STAGES.map((_, i) => pt(i));
  const dest = deal.market ? COUNTRY_BY_CODE[deal.market]?.name : null;

  // Hazards are laid out left to right, alternating above and below the course, and
  // alternating near and far on each side, so labels at neighbouring stages stay apart.
  const placed = useMemo(() => {
    const ordered = [...reefs].sort((a, b) => STAGES.indexOf(REEF_BY_ID[a.reef].wreckStage) - STAGES.indexOf(REEF_BY_ID[b.reef].wreckStage) || b.evidence - a.evidence);
    const perStage: Record<string, number> = {};
    const out = ordered.map((r, rank) => {
      const def = REEF_BY_ID[r.reef];
      const k = (perStage[def.wreckStage] = (perStage[def.wreckStage] ?? -1) + 1);
      const base = pt(STAGES.indexOf(def.wreckStage));
      const above = rank % 2 === 0;
      const far = Math.floor(rank / 2) % 2 === 1;
      const y = base.y + (above ? -1 : 1) * (far ? 128 : 72);
      return { r, def, rank, above, x: Math.max(150, Math.min(W - 150, base.x + (k > 1 ? 40 : 0))), y, shoal: 30 + 34 * r.evidence, steer: pt(STAGES.indexOf(def.steerStage)) };
    });
    // Labels are up to ~150 wide: on each side, push a reef left until it clears the next one.
    for (const side of [true, false]) {
      const row = out.filter((p) => p.above === side).sort((a, b) => a.x - b.x);
      for (let i = row.length - 2; i >= 0; i--) row[i].x = Math.max(150, Math.min(row[i].x, row[i + 1].x - 150));
    }
    return out;
  }, [reefs]);

  const routeD = useMemo(() => smooth(course), [course]);

  // The protected route: from where the deal is now, bend away from every live hazard.
  const safeD = useMemo(() => {
    const hereX = course[here].x;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = X0 + (i * (X1 - X0)) / 60;
      let y = yAt(x);
      const ramp = Math.max(0, Math.min(1, (x - hereX) / 50));
      for (let pass = 0; pass < 3; pass++) {
        for (const p of placed) {
          if (p.r.level === "watch") continue;
          const reach = p.shoal + 46, dx = Math.abs(x - p.x);
          if (dx > reach) continue;
          const need = p.shoal + 22 - Math.abs(y - p.y);
          if (need > 0) y += Math.sign(y - p.y || 1) * need * (1 - (dx / reach) ** 2) * ramp;
        }
      }
      pts.push({ x, y: Math.max(52, Math.min(H - 76, y)) });
    }
    return smooth(pts.filter((_, i) => i % 3 === 0 || i === 60));
  }, [placed, course, here]);

  // Where the deal runs aground if nothing changes: the strongest live hazard ahead of the ship
  // (ties go to the earlier one). Weaker live hazards on the way are logged as scraped past.
  const aground = useMemo(() => {
    const ahead = placed.filter((p) => p.r.level !== "watch" && STAGES.indexOf(p.def.wreckStage) >= here)
      .sort((a, b) => b.r.evidence - a.r.evidence || STAGES.indexOf(a.def.wreckStage) - STAGES.indexOf(b.def.wreckStage));
    return ahead[0] ?? null;
  }, [placed, here]);
  const avoided = placed.filter((p) => p.r.level !== "watch").length;

  // The course as written, run on into the first live hazard ahead.
  const riskD = useMemo(() => {
    if (!aground) return routeD;
    const k = STAGES.indexOf(aground.def.wreckStage);
    const pts = course.slice(0, Math.max(here, k - 1) + 1);
    const last = pts[pts.length - 1];
    if (aground.x - last.x > 70) pts.push({ x: (last.x + aground.x) / 2 - 10, y: (last.y + aground.y) / 2 });
    pts.push({ x: aground.x, y: aground.y + (aground.above ? 10 : -10) });
    return smooth(pts);
  }, [aground, course, here, routeD]);

  const routeRef = useRef<SVGPathElement>(null);
  const safeRef = useRef<SVGPathElement>(null);
  const riskRef = useRef<SVGPathElement>(null);
  const shipRef = useRef<SVGGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const wakeRef = useRef<SVGPolylineElement>(null);
  const trail = useRef<string[]>([]);
  const raf = useRef<number | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [mode, setMode] = useState<"risk" | "safe" | null>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const [tip, setTip] = useState<ReefId | null>(null);
  const hover = (r: ReefId | null) => { setTip(r); onHover?.(r); };

  const place = useCallback((path: SVGPathElement, l: number, keepTrail = true) => {
    const p = path.getPointAtLength(l), q = path.getPointAtLength(Math.min(l + 3, path.getTotalLength()));
    const angle = Math.max(-28, Math.min(28, (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI));
    shipRef.current?.setAttribute("transform", `translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    if (!keepTrail) trail.current = [];
    trail.current.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    if (trail.current.length > 26) trail.current.shift();
    wakeRef.current?.setAttribute("points", trail.current.join(" "));
    // On a phone the chart is wider than the screen: keep the ship in view.
    const sc = scrollRef.current;
    if (sc && sc.scrollWidth > sc.clientWidth + 4) sc.scrollLeft = (p.x / W) * sc.scrollWidth - sc.clientWidth / 2;
    return p.x;
  }, []);

  const animate = useCallback((path: SVGPathElement, from: number, to: number, ms: number, done: () => void, onFrame?: (x: number) => void) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (reducedMotion() || ms <= 0) { onFrame?.(place(path, to, false)); done(); return; }
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const x = place(path, from + (to - from) * ease(k));
      onFrame?.(x);
      if (k < 1) raf.current = requestAnimationFrame(step); else { raf.current = null; done(); }
    };
    raf.current = requestAnimationFrame(step);
  }, [place]);

  // On a new chart: the ship sails from the home port to where the deal is now.
  useEffect(() => {
    const path = routeRef.current;
    if (!path) return;
    setMode(null); setPhase("intro"); setLog([]); setTip(null);
    trail.current = [];
    const to = lengthAtX(path, course[here].x);
    place(path, 0, false);
    animate(path, 0, to, 900 + 260 * here, () => setPhase("idle"));
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis]);

  // The captain's log: one line per stage the ship passes, written as it passes.
  function logbook(m: "risk" | "safe"): LogLine[] {
    const out: LogLine[] = [];
    const live = placed.filter((p) => p.r.level !== "watch");
    const at = (i: number) => stageName(STAGES[i]);
    if (m === "safe") {
      const fixes = countermeasures(analysis);
      if (fixes.length) out.push({ x: course[here].x, kind: "good", text: t(`${at(here)}: ${fixes.length} ${fixes.length === 1 ? "countermeasure" : "countermeasures"} written into the terms, starting with “${L(fixes[0].action)}”.`, `${at(here)}：把 ${fixes.length} 条应对措施写进条款，第一条是“${L(fixes[0].action)}”。`) });
    }
    const last = m === "risk" && aground ? STAGES.indexOf(aground.def.wreckStage) : STAGES.length - 1;
    for (let i = here + 1; i <= last; i++) {
      const x = course[i].x;
      const atStage = live.filter((p) => p.def.wreckStage === STAGES[i]);
      const sighted = placed.filter((p) => p.r.level === "watch" && p.def.wreckStage === STAGES[i]);
      if (m === "risk" && aground && i === last) {
        out.push({ x: aground.x - 4, kind: "bad", text: t(`${at(i)}: aground on “${L(aground.def.name)}”.${posts(aground.r) ? ` ${posts(aground.r)} Zhihu ${posts(aground.r) === 1 ? "post tells" : "posts tell"} how this ends.` : ""}`, `${at(i)}：触礁“${L(aground.def.name)}”。${posts(aground.r) ? `${posts(aground.r)} 篇知乎帖子写了结局。` : ""}`) });
      } else if (m === "risk" && atStage.length) {
        out.push({ x, kind: "warn", text: t(`${at(i)}: scraped past ${atStage.map((p) => `“${L(p.def.name)}”`).join(" and ")}.`, `${at(i)}：擦过${atStage.map((p) => `“${L(p.def.name)}”`).join("和")}。`) });
      } else if (m === "safe" && atStage.length) {
        out.push({ x, kind: "good", text: t(`${at(i)}: cleared ${atStage.map((p) => `“${L(p.def.name)}”`).join(" and ")}.`, `${at(i)}：避开${atStage.map((p) => `“${L(p.def.name)}”`).join("和")}。`) });
      } else if (sighted.length) {
        out.push({ x, kind: "warn", text: t(`${at(i)}: “${L(sighted[0].def.name)}” sighted; weak evidence, keep watch.`, `${at(i)}：望见“${L(sighted[0].def.name)}”，证据较弱，保持警惕。`) });
      } else {
        out.push({ x, kind: "plain", text: t(`${at(i)}: clear water.`, `${at(i)}：一路平稳。`) });
      }
    }
    if (m === "safe") out.push({ x: X1, kind: "good", text: t("Made port: every live hazard on the route cleared.", "安全靠港：航线上需要警惕的暗礁全部避开。") });
    return out;
  }

  function sail(m: "risk" | "safe") {
    const path = m === "risk" ? riskRef.current : safeRef.current;
    const nowPath = routeRef.current;
    if (!path || !nowPath) return;
    setMode(m); setPhase("sailing"); setLog([]);
    const from = lengthAtX(path, course[here].x);
    const to = path.getTotalLength();
    place(path, from, false);
    const book = logbook(m);
    let shown = 0;
    animate(path, from, to, Math.max(1800, (to - from) * 5), () => { setLog(book); setPhase(m === "risk" && aground ? "wrecked" : "arrived"); }, (x) => {
      let n = shown;
      while (n < book.length && x >= book[n].x - 2) n++;
      if (n !== shown) { shown = n; setLog(book.slice(0, n)); }
    });
  }

  function reset() {
    const path = routeRef.current;
    if (!path) return;
    setMode(null); setPhase("idle"); setLog([]);
    place(path, lengthAtX(path, course[here].x), false);
  }

  const stageName = (s: (typeof STAGES)[number]) => L(STAGE_LABEL[s]);
  const posts = (r: ReefHit) => r.matches.length;
  const reefCountIn = 1.0 + 0.26 * here;

  return (
    <div className="seachart">
      <p className="swipehint">{t("Swipe the chart sideways to see the whole route.", "左右滑动海图查看完整航线。")}</p>
      <div className="chartscroll" ref={scrollRef}>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t("Chart of this deal's route and hazards", "本单航线与暗礁图")}>
        <defs>
          <mask id={`reveal-${uid}`}><path d={routeD} fill="none" stroke="#fff" strokeWidth="14" pathLength={1} className="draw" /></mask>
          <radialGradient id={`port-${uid}`}><stop offset="0" stopColor="#f7d774" stopOpacity="0.9" /><stop offset="1" stopColor="#f7d774" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="var(--paper)" />

        {/* Chart furniture: graticule, waves, depth contours */}
        <g className="graticule" aria-hidden>
          {[250, 375, 500, 625, 750].map((x) => <line key={`v${x}`} x1={x} y1="0" x2={x} y2={H} />)}
          {[90, 180, 270, 360].map((y) => <line key={`h${y}`} x1="0" y1={y} x2={W} y2={y} />)}
        </g>
        <g aria-hidden>
          {WAVES.map((w, i) => <path key={i} className="wave" style={{ animationDelay: `${w.d}s` }} d={`M${w.x},${w.y} q4,-3.5 8,0 t8,0`} />)}
        </g>
        {placed.map(({ r, x, y, shoal, rank }) => (
          <g key={`s-${r.reef}`} className="pop" style={{ animationDelay: `${reefCountIn + rank * 0.16}s` }}>
            <circle cx={x} cy={y} r={shoal} fill="var(--shoal)" />
            <circle cx={x} cy={y} r={shoal * 0.56} fill="var(--shoal-deep)" opacity={r.level === "watch" ? 0.35 : 0.9} />
            {r.level === "wreck" && <circle cx={x} cy={y} r={shoal * 0.56} className="ping" style={{ animationDelay: `${reefCountIn + 0.4 + rank * 0.5}s` }} />}
          </g>
        ))}
        <g aria-hidden className="contour">
          <path d={LEFT_COAST} transform="translate(14,0)" /><path d={LEFT_COAST} transform="translate(30,0)" />
          <path d={RIGHT_COAST} transform="translate(-14,0)" /><path d={RIGHT_COAST} transform="translate(-30,0)" />
        </g>
        <path d={LEFT_COAST} fill="var(--land)" stroke="var(--land-edge)" strokeWidth="1" />
        <path d={RIGHT_COAST} fill="var(--land)" stroke="var(--land-edge)" strokeWidth="1" />
        {phase === "arrived" && <circle cx={X1 + 40} cy={yAt(X1)} r="70" fill={`url(#port-${uid})`} className="glow" />}
        <text x="18" y="30" fontSize="15" fontWeight="500">{t("Home port", "起运港")}</text>
        <text x={W - 18} y="30" fontSize="15" fontWeight="500" textAnchor="end">{dest ? L(dest) : t("Destination", "目的港")}</text>

        {/* Compass rose on the home coast */}
        <g transform="translate(58,92)" aria-hidden className="rose">
          <circle r="21" fill="none" stroke="var(--land-edge)" strokeWidth="0.8" />
          <circle r="15" fill="none" stroke="var(--land-edge)" strokeWidth="0.5" strokeDasharray="1 2" />
          <path d="M0,-24 L4,0 L0,24 L-4,0 Z" fill="var(--ink)" />
          <path d="M-24,0 L0,-4 L24,0 L0,4 Z" fill="var(--land-edge)" />
          <path d="M0,-24 L4,0 L-4,0 Z" fill="var(--magenta)" />
          <text y="-28" fontSize="10" textAnchor="middle" fontWeight="600">N</text>
        </g>

        {/* The course as written, drawn in on arrival */}
        <path ref={routeRef} d={routeD} fill="none" stroke="var(--ink)" strokeWidth="1.4" strokeDasharray="9 6" strokeLinejoin="round" mask={`url(#reveal-${uid})`} />
        {/* The protected course, shown when the voyage is played with the countermeasures */}
        <path ref={safeRef} d={safeD} fill="none" stroke="none" />
        <path ref={riskRef} d={riskD} fill="none" stroke="none" />
        <path d={riskD} fill="none" stroke="var(--magenta)" strokeWidth="1.8" strokeDasharray="5 5"
          className={mode === "risk" ? "riskroute on" : "riskroute"} aria-hidden />
        <path d={safeD} fill="none" stroke="var(--safe)" strokeWidth="2.2" strokeLinecap="round" pathLength={1}
          className={mode === "safe" ? "saferoute on" : "saferoute"} aria-hidden />

        {course.map((p, i) => (
          <g key={STAGES[i]} className="stop" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
            <circle cx={p.x} cy={p.y} r="4.5" fill={i <= here ? "var(--ink)" : "var(--paper)"} stroke="var(--ink)" strokeWidth="1.4" />
            <text x={p.x} y={p.y + 22} fontSize="12.5" textAnchor="middle" fontFamily="var(--font-cond)" fill="var(--ink)" fontWeight={i === here ? 600 : 400}>{stageName(STAGES[i])}</text>
          </g>
        ))}

        {placed.map(({ r, def, x, y, steer, above, rank }) => {
          const on = selected === r.reef;
          const lit = glow.includes(r.reef) || tip === r.reef;
          const hot = r.level !== "watch";
          const hitHere = phase === "wrecked" && aground?.r.reef === r.reef;
          const cleared = phase === "arrived" && mode === "safe" && hot;
          const col = cleared ? "var(--safe)" : hot ? "var(--magenta)" : "var(--ink-soft)";
          const rad = 12 + 9 * r.evidence;
          const name = lines(L(def.name));
          const count = posts(r) ? `${posts(r)} ${t(posts(r) === 1 ? "post" : "posts", "篇帖子")}` : r.raisedBy?.includes("model") ? t("model, no post yet", "模型提出，暂无帖子") : t("no post yet", "暂无帖子");
          return (
            <g key={r.reef} className={`reefbtn pop${hitHere ? " struck" : ""}${lit ? " lit" : ""}`}
              onMouseEnter={() => hover(r.reef)} onMouseLeave={() => hover(null)} onFocus={() => hover(r.reef)} onBlur={() => hover(null)} style={{ animationDelay: `${reefCountIn + rank * 0.16}s` }} role="button" tabIndex={0} aria-pressed={on}
              aria-label={`${L(def.name)}: ${Math.round(r.evidence * 100)}%, ${posts(r)} ${t("posts", "篇帖子")}`}
              onClick={() => onSelect(r.reef)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(r.reef); } }}>
              {on && <line x1={x} y1={y} x2={steer.x} y2={steer.y} stroke="var(--magenta)" strokeWidth="1" />}
              <circle cx={x} cy={y} r={rad + 20} fill="transparent" />
              <circle className="halo" cx={x} cy={y} r={rad + 9} fill="none" stroke={col} strokeWidth="1.2" />
              <circle className="ring" cx={x} cy={y} r={rad} fill={on || hitHere ? "var(--magenta-wash)" : "none"} stroke={col} strokeWidth={r.level === "wreck" ? 2.2 : 1.5} strokeDasharray="1.5 4.5" strokeLinecap="round" />
              <path d={`M${x - 6},${y} L${x + 6},${y} M${x},${y - 6} L${x},${y + 6}`} stroke={col} strokeWidth="1.8" />
              {r.level === "wreck" && [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r="1.2" fill={col} />)}
              <text className="sea" x={x} y={above ? y - rad - 22 - (name.length - 1) * 16 : y + rad + 18} fontSize="13.5" textAnchor="middle" fill={col} fontWeight={on ? 600 : 500}>
                {name.map((ln, i) => <tspan key={i} x={x} dy={i ? 16 : 0}>{ln}</tspan>)}
              </text>
              <text x={x} y={above ? y - rad - 7 : y + rad + 33 + (name.length - 1) * 16} fontSize="12" textAnchor="middle" fontFamily="var(--font-cond)" fill="var(--ink-soft)">{count}</text>
            </g>
          );
        })}

        {!reefs.length && <text className="sea" x={W / 2} y="90" fontSize="17" textAnchor="middle" fill="var(--safe)">{t("No hazards matched on this route", "这条航线上没有匹配到暗礁")}</text>}

        {phase === "wrecked" && <rect className="storm" width={W} height={H} fill="var(--ink)" aria-hidden />}
        {phase === "wrecked" && aground && (
          <g className="stamp bad" transform={`translate(${aground.x - aground.shoal - 66 > 150 ? aground.x - aground.shoal - 66 : aground.x + aground.shoal + 66},${Math.max(40, Math.min(H - 90, aground.y + (aground.above ? -34 : 34)))}) rotate(-9)`} aria-hidden>
            <rect x="-62" y="-20" width="124" height="38" rx="3" />
            <text y="7" textAnchor="middle" fontSize="20">{t("LOSS", "损失")}</text>
          </g>
        )}
        {phase === "arrived" && (
          <g className="stamp good" transform={`translate(${W - 62},${yAt(X1) + 64}) rotate(-8) scale(0.85)`} aria-hidden>
            <rect x="-62" y="-20" width="124" height="38" rx="3" />
            <text y="7" textAnchor="middle" fontSize="20">{t("PAID", "已收款")}</text>
          </g>
        )}

        {/* The ship and its wake */}
        <polyline ref={wakeRef} className="wake" fill="none" />
        <g ref={shipRef} aria-label={t("Where this deal is now", "本单当前位置")}>
          <Ship wrecked={phase === "wrecked"} />
        </g>

        <g fontFamily="var(--font-cond)" fontSize="12.5">
          <rect x="150" y={H - 58} width="300" height="46" fill="#fff" stroke="var(--ink)" strokeWidth="1" />
          {[
            { y: H - 40, weight: "600", fill: undefined, text: [deal.product, deal.quantity].filter(Boolean).join(" · ") || t("Product not stated", "未写明产品") },
            { y: H - 23, weight: undefined, fill: "var(--ink-soft)", text: [deal.incoterm, deal.payment, deal.depositPct !== null ? `${deal.depositPct}% ${t("deposit", "定金")}` : null].filter(Boolean).join(" · ") || t("Terms not stated", "未写明条款") },
          ].map((line) => (
            // Long model-written terms would run out of the box: clip to fit, full text on hover.
            <text key={line.y} x="160" y={line.y} fontWeight={line.weight} fill={line.fill}><title>{line.text}</title>{clip(line.text, 280, 12.5)}</text>
          ))}
        </g>
      </svg>
      </div>
      {tip && (() => {
        const p = placed.find((q) => q.r.reef === tip);
        if (!p) return null;
        const top = p.r.matches.map((mt) => CASE_BY_ID[mt.caseId]).filter(Boolean);
        const lost = top.map((c) => c!.lossUsd ?? 0).filter((v) => v > 0);
        const left = (p.x / W) * 100, topPct = (p.y / H) * 100;
        return (
          <div className={`reeftip${p.x > W * 0.6 ? " flip" : ""}${p.y > H * 0.6 ? " low" : p.y < H * 0.3 ? " high" : ""}`} style={{ left: `${left}%`, top: `${topPct}%` }} role="tooltip">
            <b>{L(p.def.name)}</b>
            <span className="tipmeta">{t("Evidence", "证据强度")} {Math.round(p.r.evidence * 100)}% · {t("loss lands at", "损失发生在")} {stageName(p.def.wreckStage)}</span>
            {top[0] ? <span className="tipcase">{L(top[0]!.title)}</span> : <span className="tipcase">{t("Raised by the model; no Zhihu post matches yet.", "由模型提出，暂无匹配的知乎帖子。")}</span>}
            {lost.length > 0 && <span className="tipmeta">{t(`Losses reported in ${lost.length === 1 ? "this post" : "these posts"}: up to $${Math.max(...lost).toLocaleString("en-US")}`, `这些帖子报告的损失：最高约 $${Math.max(...lost).toLocaleString("en-US")}`)}</span>}
            <span className="tiphint">{t("Click to read the proof", "点击查看证据")}</span>
          </div>
        );
      })()}

      <div className="voyage" aria-live="polite">
        <div className="voyage-buttons">
          <span className="voyage-label">{t("Play the voyage", "推演航程")}</span>
          <button className="sail risk" onClick={() => sail("risk")} disabled={phase === "intro" || phase === "sailing"}>▶ {t("Sail as written", "按现有条款出航")}</button>
          <button className="sail safe" onClick={() => sail("safe")} disabled={phase === "intro" || phase === "sailing" || !avoided}>▶ {t("Sail with the countermeasures", "按应对条款出航")}</button>
          {(phase === "wrecked" || phase === "arrived") && <button className="quiet" onClick={reset}>{t("Back to now", "回到当前")}</button>}
        </div>
        <p className="voyage-status">
          {phase === "wrecked" && aground ? (
            <>
              <b className="bad">{t(`Runs aground at ${stageName(aground.def.wreckStage)}: ${L(aground.def.name)}.`, `在“${stageName(aground.def.wreckStage)}”触礁：${L(aground.def.name)}。`)}</b>{" "}
              {posts(aground.r) ? t(`${posts(aground.r)} Zhihu ${posts(aground.r) === 1 ? "post describes" : "posts describe"} this happening to real exporters.`, `${posts(aground.r)} 篇知乎帖子记录了真实出口商遇到的同类情况。`) : t("The model raised it; no Zhihu post matches yet.", "模型提出了这一风险，暂无匹配的知乎帖子。")}{" "}
              <button className="quiet" onClick={() => onSelect(aground.r.reef)}>{t("See what happened to them", "看看他们的经历")}</button>
            </>
          ) : phase === "arrived" && mode === "safe" ? (
            <>
              <b className="good">{t(`With the countermeasures written into the terms, the route clears ${avoided} ${avoided === 1 ? "reef" : "reefs"} and makes port.`, `把应对措施写进条款后，航线避开了 ${avoided} 处暗礁，顺利到港。`)}</b>{" "}
              {onShowFixes && <button className="quiet" onClick={onShowFixes}>{t("See the terms to send", "查看要发出的条款")}</button>}
            </>
          ) : phase === "arrived" ? (
            <b className="good">{t("No live hazard ahead: the ship makes port on these terms.", "前方没有需要警惕的暗礁：按现有条款可以顺利到港。")}</b>
          ) : (
            t(`The ship is at ${stageName(deal.stage)}, the cheapest point to change the terms. Play the voyage to see where these terms lead.`, `小船停在“${stageName(deal.stage)}”，这是修改条款成本最低的时候。推演航程，看看现有条款会把这单带向哪里。`)
          )}
        </p>
        {log.length > 0 && (
          <ol className="logbook" aria-label={t("Captain's log", "航海日志")}>
            {log.map((l, i) => <li key={i} className={l.kind}>{l.text}</li>)}
          </ol>
        )}
        <div className="legend" aria-hidden>
          <span><i className="lg wreck" />{t("strong match", "强匹配")}</span>
          <span><i className="lg reef" />{t("match", "匹配")}</span>
          <span><i className="lg watch" />{t("weak, watch only", "较弱，仅提示")}</span>
          <span><i className="lg ship" />{t("where the deal is now", "本单当前位置")}</span>
        </div>
        <p className="voyage-note">{t("An illustration built from the hazards above and their Zhihu precedents, not a prediction.", "推演依据上方的暗礁及其知乎先例绘制，仅作示意，不是预测。")}</p>
      </div>
    </div>
  );
}

/** Shortens text to roughly fit `width` px at `size` px in the condensed face; CJK counts double. */
function clip(text: string, width: number, size: number): string {
  const budget = width / (size * 0.47);
  let used = 0;
  for (let i = 0; i < text.length; i++) {
    used += /[　-鿿＀-￯]/.test(text[i]) ? 2.1 : 1;
    if (used > budget) return text.slice(0, i - 1).trimEnd() + "…";
  }
  return text;
}

/** A small container ship, centred on its waterline, facing right. */
export function Ship({ wrecked = false }: { wrecked?: boolean }) {
  return (
    <g className={`hull${wrecked ? " wrecked" : ""}`}>
      <path d="M-19,1 L21,1 L15,10 L-15,10 Z" fill="var(--ink)" />
      <path d="M-15,7.5 L16.5,7.5" stroke="var(--paper)" strokeWidth="0.9" />
      <rect x="-14" y="-6" width="7" height="7" fill="var(--magenta)" />
      <rect x="-6.5" y="-6" width="7" height="7" fill="var(--land-edge)" />
      <rect x="1" y="-6" width="7" height="7" fill="var(--safe)" />
      <rect x="-6.5" y="-12" width="7" height="6" fill="var(--ink-soft)" />
      <rect x="10" y="-12" width="7" height="13" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.1" />
      <path d="M11.5,-9 L15.5,-9" stroke="var(--ink)" strokeWidth="1.4" />
    </g>
  );
}
