"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BLOCKS, DAYS, KNOWLEDGE, SLOTS, VEHICLES } from "@/lib/data";
import { money, realHour, type Real } from "@/lib/engine";
import { STATUS } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { Block, PlanOption, RequestStatus, Shift, Vehicle } from "@/lib/types";

const V = {
  main: "bg-road text-asphalt hover:bg-[#ffd552] border-road", keep: "bg-keep text-white hover:bg-[#085536] border-keep", line: "bg-white text-asphalt border-asphalt hover:bg-paper",
  stop: "bg-white text-brake border-brake hover:bg-brakebg", quiet: "bg-transparent text-route border-transparent underline underline-offset-4 hover:bg-routebg",
};
export function Btn({ v = "main", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { v?: keyof typeof V }) {
  return <button type="button" {...p} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border-2 px-5 text-center font-bold leading-tight disabled:cursor-not-allowed disabled:opacity-50 ${V[v]} ${className}`} />;
}
export function LinkBtn({ v = "main", className = "", href, children }: { v?: keyof typeof V; className?: string; href: string; children: React.ReactNode }) {
  return <Link href={href} className={`inline-flex min-h-12 items-center justify-center rounded-lg border-2 px-5 text-center font-bold leading-tight ${V[v]} ${className}`}>{children}</Link>;
}
export function Err({ id, children }: { id?: string; children?: React.ReactNode }) {
  return children ? <p id={id} role="alert" className="mt-2 flex gap-2 font-semibold text-brake"><span aria-hidden="true">!</span>{children}</p> : null;
}
export const inputCls = "w-full min-h-12 rounded-lg border-2 border-mute bg-white px-3 py-2";
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string, d?: string) => React.ReactNode }) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1 block font-bold">{label}</label>{children(id, error || hint ? id + "d" : undefined)}{error ? <Err id={id + "d"}>{error}</Err> : hint && <p id={id + "d"} className="mt-1 text-base text-mute">{hint}</p>}</div>;
}
export function Tabs({ tabs, now, base }: { tabs: [string, string, number?][]; now: string; base: string }) {
  const { L } = useStore(), bar = useRef<HTMLElement>(null);
  // On a phone, bring the open tab into view. Only the tab bar moves, never the page.
  useEffect(() => { const el = bar.current, a = el?.querySelector<HTMLElement>("[aria-current]"); if (el && a) el.scrollLeft = a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2; }, [now]);
  return (
    <nav ref={bar} aria-label={L("Sections", "অংশ")} className="noscroll sticky top-14 z-30 -mx-4 overflow-x-auto border-b border-line bg-paper px-4">
      <div className="flex w-max gap-1">
        {tabs.map(([k, label, n]) => (
          <Link key={k} href={`${base}?tab=${k}`} scroll={false} aria-current={now === k ? "page" : undefined} className={`flex min-h-12 items-center gap-1.5 whitespace-nowrap border-b-4 px-3 font-bold ${now === k ? "border-asphalt text-asphalt" : "border-transparent text-mute hover:text-asphalt"}`}>
            {label}{!!n && <span className="rounded-full bg-asphalt px-2 text-sm leading-5 text-white">{n}</span>}
          </Link>
        ))}
      </div>
    </nav>
  );
}
export function Status({ s }: { s: RequestStatus }) {
  const { T } = useStore();
  const c = { draft: "bg-white text-mute border-line", sent: "bg-routebg text-route border-route", blocked: "bg-brakebg text-brake border-brake", approved: "bg-keepbg text-keep border-keep", rejected: "bg-brakebg text-brake border-brake", accepted: "bg-keep text-white border-keep", cancelled: "bg-white text-mute border-line", done: "bg-asphalt text-white border-asphalt" }[s];
  return <span className={`inline-block whitespace-nowrap rounded border px-2 py-0.5 text-sm font-bold ${c}`}>{T(STATUS[s])}</span>;
}
export function Source({ s }: { s: "rules" | "model" }) {
  return <span className={`inline-block rounded border px-2 py-0.5 text-sm font-bold ${s === "model" ? "border-route bg-routebg text-route" : "border-mute bg-white text-mute"}`}>{s === "model" ? "Live AI model" : "Backup rules (no AI model)"}</span>;
}

/** The memorable part: a fuel-station price sign that shows what an hour really leaves. */
export function Totem({ r, small, title }: { r: Real; small?: boolean; title?: string }) {
  const { L } = useStore();
  const row = (label: string, n: number, cls: string, sign = "") => (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#3a4c5c] py-1.5">
      <span className="text-base leading-tight">{label}</span><span key={n} className={`digits flip ${small ? "text-2xl" : "text-3xl"} ${cls}`}>{sign}{money(Math.abs(n), 2)}</span>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-sm" role="group" aria-label={title ?? L("What an hour really pays", "এক ঘণ্টায় আসলে কত থাকে")}>
      <div className="overflow-hidden rounded-xl border-4 border-road bg-asphalt text-white">
        <p className="bg-road px-4 py-1.5 text-center font-extrabold text-asphalt">{title ?? L("One hour of work", "এক ঘণ্টার কাজ")}</p>
        <div className="px-4 pt-1">
          {row(L("App shows", "অ্যাপ দেখায়"), r.appPerHour, "text-white")}
          {row(L("Car or bike cost", "গাড়ি বা বাইকের খরচ"), r.costPerHour, "text-[#ff9c93]", "−")}
          {row(L("Set aside for tax", "করের জন্য রাখুন"), r.taxPerHour, "text-[#ffc629]", "−")}
        </div>
        <div className="flex items-end justify-between gap-2 px-4 pb-3 pt-2">
          <span className="pb-1 text-lg font-bold leading-tight">{L("You keep", "হাতে থাকে")}</span>
          <span key={r.perHour} aria-live="polite" className={`digits flip leading-none text-[#7df0b5] ${small ? "text-5xl" : "text-7xl"}`}>{money(r.perHour, 2)}</span>
        </div>
      </div>
      {!small && <div aria-hidden="true" className="flex justify-between px-10"><i className="h-8 w-4 bg-asphalt2" /><i className="h-8 w-4 bg-asphalt2" /></div>}
    </div>
  );
}
export function Calc() {
  const { L, T } = useStore();
  const [v, setV] = useState<Vehicle>("car"), [g, setG] = useState("120"), [h, setH] = useState("5"), [m, setM] = useState("70"), [c, setC] = useState("");
  const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
  const bad = { g: !(num(g) >= 0 && num(g) <= 5000), h: !(num(h) >= 0.25 && num(h) <= 24), m: !(num(m) >= 0 && num(m) <= 1000), c: c !== "" && !(num(c) >= 0 && num(c) <= 300) };
  const r = realHour({ gross: bad.g ? 0 : num(g), hours: bad.h ? 1 : num(h), miles: bad.m ? 0 : num(m), vehicle: v, perMile: c && !bad.c ? num(c) / 100 : undefined });
  const inp = (val: string, set: (s: string) => void, error: boolean) => (id: string, d?: string) => <input id={id} aria-describedby={d} aria-invalid={error} inputMode="decimal" className={inputCls + " num text-xl font-bold"} value={val} onChange={(e) => set(e.target.value)} />;
  return (
    <div className="grid items-center gap-8 md:grid-cols-2">
      <div className="grid grid-cols-2 gap-4">
        <Field label={L("App paid you ($)", "অ্যাপ দিয়েছে ($)")} error={bad.g ? L("Use 0 to 5000", "০ থেকে ৫০০০ লিখুন") : undefined}>{inp(g, setG, bad.g)}</Field>
        <Field label={L("Hours, with waiting", "ঘণ্টা, অপেক্ষাসহ")} error={bad.h ? L("Use 0.25 to 24", "০.২৫ থেকে ২৪ লিখুন") : undefined}>{inp(h, setH, bad.h)}</Field>
        <Field label={L("Miles you drove", "কত মাইল চলেছেন")} error={bad.m ? L("Use 0 to 1000", "০ থেকে ১০০০ লিখুন") : undefined}>{inp(m, setM, bad.m)}</Field>
        <Field label={L("You use", "বাহন")}>{(id) => <select id={id} className={inputCls} value={v} onChange={(e) => setV(e.target.value as Vehicle)}>{(Object.keys(VEHICLES) as Vehicle[]).map((k) => <option key={k} value={k}>{T(VEHICLES[k])}</option>)}</select>}</Field>
        <div className="col-span-2"><Field label={L("Cents per mile, if you know it", "প্রতি মাইলে খরচ (সেন্ট), জানা থাকলে")} hint={L(`We assume ${Math.round(VEHICLES[v].perMile * 100)} cents for fuel, tyres and wear.`, `তেল, টায়ার ও ক্ষয়ের জন্য আমরা ${Math.round(VEHICLES[v].perMile * 100)} সেন্ট ধরি।`)} error={bad.c ? L("Use 0 to 300 cents", "০ থেকে ৩০০ সেন্ট লিখুন") : undefined}>{inp(c, setC, bad.c)}</Field></div>
      </div>
      <Totem r={r} />
    </div>
  );
}
const SHORT: Record<string, string> = { Uber: "Uber", Lyft: "Lyft", DoorDash: "Dash", Instacart: "Cart", "Amazon Flex": "Flex" };
/** A week at a glance. Filled cells are shifts, with the app name inside, so colour is not the only sign. */
export function Week({ shifts, free = [], pick }: { shifts: Shift[]; free?: { day: number; block: Block }[]; pick?: (s: Shift) => void }) {
  const { L, T } = useStore();
  return (
    <table className="w-full table-fixed border-separate border-spacing-1 text-center">
      <caption className="sr-only">{L("Shifts by day and time", "দিন ও সময় অনুযায়ী শিফট")}</caption>
      <thead><tr><th className="w-[4.6rem]"><span className="sr-only">{L("Time", "সময়")}</span></th>{DAYS.map((d) => <th key={d.en} scope="col" className="text-sm font-bold">{T(d)}</th>)}</tr></thead>
      <tbody>{(Object.keys(BLOCKS) as Block[]).map((b) => (
        <tr key={b}><th scope="row" className="pr-1 text-right text-sm font-semibold leading-tight">{T(BLOCKS[b])}</th>
          {DAYS.map((_, d) => {
            const s = shifts.find((x) => x.day === d && x.block === b), f = free.some((x) => x.day === d && x.block === b);
            const cell = s && <><b className="block text-[0.8rem] leading-tight">{SHORT[s.platform]}</b><span className="block text-[0.8rem] leading-tight">{s.hours}h</span></>;
            return <td key={d} className={`h-11 rounded p-0 ${s ? "bg-asphalt text-white" : f ? "bg-warnbg text-xs font-bold" : "bg-[#e3eaed]"}`}>{s ? pick ? <button type="button" onClick={() => pick(s)} className="h-11 w-full rounded hover:bg-asphalt2" aria-label={L(`Remove ${s.platform}, ${DAYS[d].en} ${b}`, `${s.platform}, ${DAYS[d].bn} ${BLOCKS[b].bn} বাদ দিন`)}>{cell}</button> : cell : f ? L("Free", "ফাঁকা") : null}</td>;
          })}</tr>
      ))}</tbody>
    </table>
  );
}
export function ShiftList({ shifts }: { shifts: Shift[] }) {
  const { L, T } = useStore();
  return (
    <ul className="divide-y divide-line">{shifts.map((s) => (
      <li key={s.day + s.block} className="flex items-baseline justify-between gap-3 py-2"><span><b>{T(DAYS[s.day])} {T(BLOCKS[s.block])}</b> <span className="text-mute">{BLOCKS[s.block].time}</span><br />{s.platform}, {s.zone}, {s.hours} {L("hours", "ঘণ্টা")}</span><span className="num text-right font-bold text-keep">{money(s.kept)}<span className="block text-sm font-normal text-mute">{L("kept", "হাতে")}</span></span></li>
    ))}</ul>
  );
}
export function Why({ o, open }: { o: PlanOption; open?: boolean }) {
  const { L, T } = useStore();
  const conf = { high: L("High", "বেশি"), medium: L("Medium", "মাঝারি"), low: L("Low", "কম") }[o.confidence];
  return (
    <details open={open} className="mt-3 border-t border-line pt-1">
      <summary className="flex min-h-11 items-center font-bold text-route underline underline-offset-4">{L("Why this?", "কেন এটি?")}</summary>
      <div className="space-y-4 pb-2">
        <dl className="space-y-2">{o.factors.map((f) => (
          <div key={f.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3"><dt>{T(f.label)}</dt><dd className="num font-bold">{Math.round(f.value * 100)}%</dd><div className="col-span-2 h-2 rounded bg-[#dde5e9]"><div className="h-2 rounded bg-route" style={{ width: `${Math.round(f.value * 100)}%` }} /></div></div>
        ))}</dl>
        <p><b>{L("How sure we are:", "কতটা নিশ্চিত:")}</b> {conf}. {L("Pay figures are made-up samples, so treat them as a guide.", "আয়ের সংখ্যা কাল্পনিক নমুনা, তাই শুধু ধারণা হিসেবে নিন।")}</p>
        <ShiftList shifts={o.shifts} />
        <Cites ids={o.cites} />
      </div>
    </details>
  );
}
export function Cites({ ids }: { ids: string[] }) {
  const { L, T } = useStore(); const [open, setOpen] = useState<string | null>(null);
  const k = KNOWLEDGE.find((x) => x.id === open), s = SLOTS.find((x) => x.id === open);
  return (
    <div><p className="font-bold">{L("Records used. Press one to read it.", "ব্যবহৃত তথ্য। পড়তে চাপুন।")}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{ids.map((i) => <button key={i} type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className={`min-h-11 min-w-12 rounded border-2 px-2 font-bold ${open === i ? "border-asphalt bg-asphalt text-white" : "border-line bg-white hover:border-asphalt"}`}>{i}</button>)}</div>
      {k && <div className="mt-2 border-l-4 border-road pl-3"><b>{T(k.title)}</b><p>{T(k.body)}</p><p className="text-base text-mute">{L("Source", "উৎস")}: {k.url ? <a className="text-route underline" href={k.url} target="_blank" rel="noreferrer">{k.source}</a> : k.source}</p></div>}
      {s && <div className="mt-2 border-l-4 border-road pl-3"><b>{s.platform}, {s.zone}, {T(BLOCKS[s.block])}</b><p>{L(`Sample: app shows ${money(s.gross)} an hour, ${s.mph} miles an hour.`, `নমুনা: অ্যাপ দেখায় ঘণ্টায় ${money(s.gross)}, ঘণ্টায় ${s.mph} মাইল।`)}</p></div>}
    </div>
  );
}
export function download(name: string, body: string, type: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
