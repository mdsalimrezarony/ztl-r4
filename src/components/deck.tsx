"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { money, realHour, recommend } from "@/lib/engine";
import { Totem, Week } from "./ui";
export interface Slide { t: string; body: React.ReactNode; dark?: boolean }
export const SignPreview = () => <Totem r={realHour({ gross: 35, miles: 28, hours: 1, vehicle: "car" })} />;
export function Deck({ name, slides }: { name: string; slides: Slide[] }) {
  const { L } = useStore(); const [n, setN] = useState(0); const last = slides.length - 1, s = slides[n];
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input,textarea,select")) return; if (e.key === "ArrowRight" || e.key === "PageDown") setN((x) => Math.min(last, x + 1)); if (e.key === "ArrowLeft" || e.key === "PageUp") setN((x) => Math.max(0, x - 1)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [last]);
  return (
    <section aria-roledescription="carousel" aria-label={name} className={`flex min-h-[calc(100dvh-3.5rem)] flex-col ${s.dark ? "on-dark bg-asphalt text-white" : "bg-white"}`}>
      <h1 className="sr-only">{name}</h1>
      <div key={n} className="rise mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-6 md:px-10" aria-live="polite"><h2 className="!text-[clamp(1.8rem,4.6vw,3.3rem)] !font-extrabold">{s.t}</h2><div className="mt-6 text-xl md:text-2xl">{s.body}</div></div>
      <div className={`sticky bottom-0 ${s.dark ? "bg-asphalt" : "bg-white"}`}><div className="roadline" /><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <button type="button" onClick={() => setN(n - 1)} disabled={n === 0} className="min-h-12 rounded-lg border-2 border-current px-5 font-bold disabled:opacity-40">{L("Back", "আগের")}</button>
        <p className="num font-bold">{n + 1} / {slides.length}<span className="hidden text-base font-normal sm:inline"> {L("(arrow keys work too)", "(তীর চিহ্নও চলে)")}</span></p>
        <button type="button" onClick={() => setN(n + 1)} disabled={n === last} className="min-h-12 rounded-lg border-2 border-road bg-road px-5 font-bold text-asphalt disabled:opacity-40">{L("Next", "পরের")}</button></div></div>
    </section>
  );
}
/** Where a $35 hour goes, drawn to scale. */
export function Split() {
  const r = realHour({ gross: 35, miles: 28, hours: 1, vehicle: "car" }), seg: [string, number, string][] = [["You keep", r.kept, "#0a6b43"], ["Car", r.cost, "#b3261e"], ["Tax", r.tax, "#8a6400"]]; let x = 0;
  return <svg viewBox="0 0 400 190" role="img" aria-label="Of a 35 dollar airport hour, 23.42 is kept, 8.96 goes to the car and 2.62 to tax" className="w-full max-w-xl">{seg.map(([t, n, c], i) => { const w = (n / 35) * 396, at = x; x += w + 2; return <g key={t}><rect x={at} y="46" width={w} height="76" fill={c} />{i === 0 && <text x={at + 14} y="95" fontSize="34" fontWeight="800" fill="#fff">{"$" + n.toFixed(2)}</text>}<path d={`M${at + w / 2} 122v${i === 1 ? 14 : 14}`} stroke="#17212b" strokeWidth="2" /><text x={i === 2 ? 398 : at + w / 2} y="156" textAnchor={i === 2 ? "end" : "middle"} fontSize="16" fontWeight="700" fill="#17212b">{t}</text>{i > 0 && <text x={i === 2 ? 398 : at + w / 2} y="177" textAnchor={i === 2 ? "end" : "middle"} fontSize="16" fill="#17212b">{"$" + n.toFixed(2)}</text>}</g>; })}<path d="M1 38V26H397V38" fill="none" stroke="#17212b" strokeWidth="2" /><text x="199" y="18" textAnchor="middle" fontSize="17" fontWeight="700" fill="#17212b">App shows $35.00 (sample)</text></svg>;
}
/** The gap: existing tools sit on the "after the shift" side. */
export function GapMap() {
  const d: [string, number, number][] = [["Gridwise", 85, 178], ["Everlance", 62, 232], ["Stride", 120, 262], ["Solo", 232, 200]];
  return <svg viewBox="0 0 400 320" role="img" aria-label="Map of tools. Gridwise, Everlance and Stride mostly look back and work alone. Solo forecasts pay. RealHour plans ahead with a person checking." className="w-full max-w-lg"><path d="M36 20V290H390" fill="none" stroke="#17212b" strokeWidth="2.5" /><text x="42" y="311" fontSize="15" fill="#17212b">Looks back</text><text x="388" y="311" textAnchor="end" fontSize="15" fill="#17212b">Plans ahead</text><text transform="translate(24 288) rotate(-90)" fontSize="15" fill="#17212b">Software alone</text><text transform="translate(24 22) rotate(-90)" textAnchor="end" fontSize="15" fill="#17212b">Person checks</text>{d.map(([t, x, y]) => <g key={t}><circle cx={x} cy={y} r="8" fill="#4a5a67" /><text x={x + 14} y={y + 5} fontSize="15" fill="#17212b">{t}</text></g>)}<rect x="232" y="42" width="136" height="50" rx="7" fill="#ffc629" stroke="#17212b" strokeWidth="2.5" /><text x="300" y="74" textAnchor="middle" fontSize="20" fontWeight="800" fill="#17212b">RealHour</text></svg>;
}
export const PlanPreview = ({ text }: { text: string }) => { const o = recommend(text, null, null).options[0]; return <div className="max-w-xl"><Week shifts={o.shifts} free={[{ day: 4, block: "midday" }]} /><p className="mt-2 text-lg"><b className="digits text-4xl text-keep">{money(o.kept)}</b> kept in {o.hours} hours (sample data)</p></div>; };
export const Big = ({ n, children, src, href }: { n: string; children: React.ReactNode; src: string; href: string }) => <div><p className="digits text-7xl leading-none text-route md:text-8xl">{n}</p><p className="mt-2 text-xl">{children}</p><a href={href} target="_blank" rel="noreferrer" className="text-base underline">{src}</a></div>;
export const Go = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} className="mt-6 inline-flex min-h-12 items-center rounded-lg border-2 border-road bg-road px-5 text-lg font-bold text-asphalt">{children}</a>;
export const Steps = ({ items }: { items: [string, string][] }) => <ol className="grid gap-5 md:grid-cols-4">{items.map(([a, b], i) => <li key={a}><div className="roadline mb-2" /><b className="text-2xl">{i + 1}. {a}</b><p className="text-lg">{b}</p></li>)}</ol>;
