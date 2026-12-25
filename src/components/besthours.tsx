"use client";
import { useState } from "react";
import { BLOCKS, DAYS, VEHICLES } from "@/lib/data";
import { bestHours, money } from "@/lib/engine";
import { me, prefsOf } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { Block, Vehicle } from "@/lib/types";
import { LinkBtn, inputCls } from "./ui";
const SHADE = ["bg-[#e8f1ec] text-asphalt", "bg-[#bfe0cd] text-asphalt", "bg-[#86c5a3] text-asphalt", "bg-[#1f7d53] text-white", "bg-[#07482d] text-white"];
export function BestHours() {
  const { db, L, T } = useStore(), u = me(db); const [v, setV] = useState<Vehicle>(u.vehicle), [sel, setSel] = useState<string | null>(null);
  const { cells, learned } = bestHours(v, prefsOf(db).on ? db.earnings.filter((e) => e.userId === db.userId) : [], u.vehicle, prefsOf(db).reserve);
  const vals = cells.map((c) => c.kept), lo = Math.min(...vals), hi = Math.max(...vals), shade = (x: number) => SHADE[Math.min(4, Math.floor(((x - lo) / Math.max(0.01, hi - lo)) * 5))];
  const top = [...cells].sort((a, b) => b.kept - a.kept), pick = cells.find((c) => c.day + c.block === sel) ?? top[0];
  const avg = (Object.keys(BLOCKS) as Block[]).map((b) => { const x = cells.filter((c) => c.block === b); return { b, a: x.length ? x.reduce((q, c) => q + c.kept, 0) / x.length : 0 }; }).sort((a, b) => b.a - a.a).slice(0, 2).map((x) => x.b);
  const veh = { car: ["car", "গাড়ি"], hybrid: ["hybrid car", "হাইব্রিড গাড়ি"], ebike: ["e-bike", "ই-বাইক"], bike: ["bicycle", "সাইকেল"], foot: ["walk on foot", "হেঁটে"] }[v];
  const text = L(`${u.hours} hours a week in Queens, ${veh[0]}. I want ${avg.map((b) => (b === "night" ? "late nights" : BLOCKS[b].en.toLowerCase() + "s")).join(" and ")}. I need $${u.target}.`, `কুইন্সে সপ্তাহে ${u.hours} ঘণ্টা, ${veh[1]}। ${avg.map((b) => BLOCKS[b].bn).join(" ও ")} ভালো। ${u.target} ডলার দরকার।`);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <section><div className="flex flex-wrap items-end justify-between gap-3"><div><h2>{L("Your best hours", "আপনার সেরা সময়")}</h2><p className="text-mute">{L("Dollars you would keep in one hour. Darker is better. Press a box to see why.", "এক ঘণ্টায় কত ডলার হাতে থাকবে। গাঢ় মানে ভালো। কারণ দেখতে চাপুন।")}</p></div><label><span className="sr-only">{L("Vehicle", "বাহন")}</span><select className={inputCls} value={v} onChange={(e) => { setV(e.target.value as Vehicle); setSel(null); }}>{(Object.keys(VEHICLES) as Vehicle[]).map((k) => <option key={k} value={k}>{T(VEHICLES[k])}</option>)}</select></label></div>
        <table className="mt-4 w-full table-fixed border-separate border-spacing-1 text-center"><caption className="sr-only">{L("Forecast of money kept per hour by day and time", "দিন ও সময়ে প্রতি ঘণ্টায় হাতে থাকার অনুমান")}</caption><thead><tr><th className="w-[4.6rem]"><span className="sr-only">{L("Time", "সময়")}</span></th>{DAYS.map((d) => <th key={d.en} scope="col" className="text-sm">{T(d)}</th>)}</tr></thead>
          <tbody>{(Object.keys(BLOCKS) as Block[]).map((b) => <tr key={b}><th scope="row" className="pr-1 text-right text-sm leading-tight">{T(BLOCKS[b])}</th>{DAYS.map((d, i) => { const c = cells.find((x) => x.day === i && x.block === b), on = c && pick === c; return <td key={i} className="p-0">{c ? <button type="button" aria-pressed={on} aria-label={`${T(d)} ${T(BLOCKS[b])}, ${money(c.kept, 2)}`} onClick={() => setSel(i + b)} className={`digits h-12 w-full rounded text-xl md:h-14 md:text-2xl ${shade(c.kept)} ${on ? "outline-3 outline-offset-1 outline-route" : ""}`}>{Math.round(c.kept)}</button> : <span className="block h-12 rounded bg-[#e3eaed] leading-[3rem] text-mute md:h-14">–</span>}</td>; })}</tr>)}</tbody></table></section>
      <aside className="space-y-5">{pick && <div aria-live="polite" className="border-l-4 border-road pl-4"><h3 className="text-xl">{T(DAYS[pick.day])} {T(BLOCKS[pick.block])}</h3><p className="digits text-5xl text-keep">{money(pick.kept, 2)}</p><p>{L("kept in one hour with", "এক ঘণ্টায় থাকে,")} <b>{pick.platform}</b>, {pick.zone}. {L(`The app would show about ${money(pick.app, 2)}.`, `অ্যাপ দেখাবে প্রায় ${money(pick.app, 2)}।`)}</p><p className="mt-1">{L("How sure:", "কতটা নিশ্চিত:")} {pick.sure >= 0.8 ? L("high", "বেশি") : pick.sure >= 0.65 ? L("medium", "মাঝারি") : L("low", "কম")} ({pick.slotId})</p>{pick.factor !== 1 && <p className="mt-1 text-route">{pick.factor > 1 ? L(`Raised ${Math.round((pick.factor - 1) * 100)}% because your own ${pick.platform} shifts paid more than our samples.`, `আপনার ${pick.platform} শিফটে আয় নমুনার চেয়ে বেশি, তাই ${Math.round((pick.factor - 1) * 100)}% বাড়ানো।`) : L(`Lowered ${Math.round((1 - pick.factor) * 100)}% because your own ${pick.platform} shifts paid less than our samples.`, `আপনার ${pick.platform} শিফটে আয় নমুনার চেয়ে কম, তাই ${Math.round((1 - pick.factor) * 100)}% কমানো।`)}</p>}</div>}
        <LinkBtn className="w-full" href={`/app?tab=plan&text=${encodeURIComponent(text)}`}>{L("Plan a week around these", "এই সময় ধরে সপ্তাহ সাজান")}</LinkBtn>
        <p className="text-base text-mute">{learned ? L(`This forecast starts from made-up samples and leans towards your own log: ${learned} shifts so far. Each new shift makes it more yours.`, `অনুমানটি কাল্পনিক নমুনা থেকে শুরু, তারপর আপনার ${learned}টি শিফট দেখে বদলায়। যত লিখবেন তত আপনার হবে।`) : L("Based on made-up samples only. Log a few shifts and the forecast starts to learn from you.", "শুধু কাল্পনিক নমুনা থেকে। কয়েকটি শিফট লিখুন, অনুমান আপনার থেকে শিখবে।")}</p></aside>
    </div>
  );
}
