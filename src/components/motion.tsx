"use client";
import { useEffect, useState } from "react";

const still = () => typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

/** Counts from 0 up to `target` with an ease-out; jumps straight there under reduced motion. */
export function useCountUp(target: number, ms = 900): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (still()) { setV(target); return; }
    let raf = 0; const t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); setV(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/** Types text out over about two seconds, whatever its length. Screen readers get the full text at once. */
export function Typewriter({ text, className }: { text: string; className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still()) { setN(text.length); return; }
    setN(0);
    const per = Math.max(1, Math.ceil(text.length / 120));
    const id = setInterval(() => setN((k) => { if (k + per >= text.length) { clearInterval(id); return text.length; } return k + per; }), 16);
    return () => clearInterval(id);
  }, [text]);
  return (
    <div className={className}>
      <span aria-hidden>{text.slice(0, n)}{n < text.length && <i className="caret" />}</span>
      <span className="sr-only">{text}</span>
    </div>
  );
}
