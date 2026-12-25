"use client";
import { useState } from "react";
import { VEHICLES } from "@/lib/data";
import { bi, money, realHour } from "@/lib/engine";
import { log, me, prefsOf } from "@/lib/logic";
import { useStore } from "@/lib/store";
import { Btn, Err, Field, LinkBtn, Totem, inputCls } from "./ui";

export function useUsual() {
  const { db } = useStore(), u = me(db), es = db.earnings.filter((e) => e.userId === db.userId), s = (k: "gross" | "miles" | "hours") => es.reduce((a, e) => a + e[k], 0);
  return { known: es.length > 0, usual: es.length ? realHour({ gross: s("gross"), miles: s("miles"), hours: s("hours"), vehicle: u.vehicle, reserve: prefsOf(db).reserve }).perHour : 18 };
}
/** Smallest pay that still leaves the usual hourly amount. Solved by halving, so it always agrees with the main sum. */
export function fairPay(miles: number, hours: number, vehicle: keyof typeof VEHICLES, reserve: number, want: number) {
  let lo = 0, hi = 2000; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (realHour({ gross: mid, miles, hours, vehicle, reserve }).kept / hours >= want) hi = mid; else lo = mid; }
  return Math.ceil(hi * 100) / 100;
}
export function OfferCheck() {
  const { db, L, T } = useStore(), u = me(db), { known, usual } = useUsual(), reserve = prefsOf(db).reserve;
  const [p, setP] = useState("9.50"), [mi, setMi] = useState("7"), [mn, setMn] = useState("30"), [back, setBack] = useState(true);
  const n = (s: string) => (s.trim() ? Number(s) : NaN), bad = [!(n(p) > 0 && n(p) <= 1000), !(n(mi) >= 0 && n(mi) <= 300), !(n(mn) >= 5 && n(mn) <= 720)], ok = !bad.some(Boolean);
  const miles = ok ? n(mi) * (back ? 1.5 : 1) : 0, hours = ok ? (n(mn) * (back ? 1.25 : 1)) / 60 : 1, r = realHour({ gross: ok ? n(p) : 0, miles, hours, vehicle: u.vehicle, reserve }), perHour = r.kept / hours;
  const v = perHour >= usual ? "yes" : perHour >= usual * 0.8 ? "maybe" : "no", fair = ok ? fairPay(miles, hours, u.vehicle, reserve, usual) : 0;
  const look = { yes: ["bg-keep text-white", L("Good offer", "ভালো অফার")], maybe: ["bg-road text-asphalt", L("Close. Your choice", "কাছাকাছি। আপনি ঠিক করুন")], no: ["bg-brake text-white", L("Low offer", "কম অফার")] }[v];
  const box = (val: string, set: (s: string) => void, b: boolean) => (id: string, d?: string) => <input id={id} aria-describedby={d} aria-invalid={b} inputMode="decimal" className={inputCls + " num !text-3xl font-bold"} value={val} onChange={(e) => set(e.target.value)} />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-2">
      <section><h2>{L("Should I take this offer?", "এই অফার নেব কি?")}</h2><p className="mb-4 text-mute">{L("Copy three numbers from the offer. Stop the car first.", "অফার থেকে তিনটি সংখ্যা লিখুন। আগে গাড়ি থামান।")}</p>
        <div className="grid grid-cols-3 gap-3"><Field label={L("Pay ($)", "টাকা ($)")} error={bad[0] ? L("1 to 1000", "১ থেকে ১০০০") : undefined}>{box(p, setP, bad[0])}</Field><Field label={L("Miles", "মাইল")} error={bad[1] ? L("0 to 300", "০ থেকে ৩০০") : undefined}>{box(mi, setMi, bad[1])}</Field><Field label={L("Minutes", "মিনিট")} error={bad[2] ? L("5 to 720", "৫ থেকে ৭২০") : undefined}>{box(mn, setMn, bad[2])}</Field></div>
        <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" className="h-6 w-6 shrink-0 accent-[#17212b]" checked={back} onChange={(e) => setBack(e.target.checked)} />{L("Count the empty drive back (half the miles, a quarter more time)", "খালি ফেরার পথ ধরুন (অর্ধেক মাইল, এক-চতুর্থাংশ বেশি সময়)")}</label>
        {ok && <div aria-live="polite" className={`mt-4 rounded-lg p-5 ${look[0]}`}><p className="text-3xl font-extrabold">{look[1]}</p><p className="mt-1 text-lg">{L(`You keep ${money(perHour, 2)} an hour. Your usual is ${money(usual, 2)}${known ? "" : " (our guess)"}.`, `ঘণ্টায় ${money(perHour, 2)} হাতে থাকে। আপনার সাধারণ ${money(usual, 2)}${known ? "" : " (অনুমান)"}।`)}</p><p className="text-lg font-bold">{L(`This trip matches your usual from ${money(fair, 2)}.`, `${money(fair, 2)} হলে আপনার সাধারণ আয়ের সমান হয়।`)}</p></div>}
        <p className="mt-3 text-base text-mute">{L(`Uses your ${T(VEHICLES[u.vehicle]).toLowerCase()} and your own records. Some apps lower your rating if you skip many offers, so check your app's rules.`, `আপনার ${T(VEHICLES[u.vehicle])} ও নিজের তথ্য দিয়ে হিসাব। বেশি অফার বাদ দিলে কিছু অ্যাপে রেটিং কমে, নিয়ম দেখে নিন।`)}</p></section>
      <Totem title={L("This offer, per hour", "এই অফার, প্রতি ঘণ্টায়")} r={{ ...r, perHour: Math.round(perHour * 100) / 100, appPerHour: Math.round((r.gross / hours) * 100) / 100, costPerHour: Math.round((r.cost / hours) * 100) / 100, taxPerHour: Math.round((r.tax / hours) * 100) / 100 }} />
    </div>
  );
}
/** Turns bills and money sent home into hours of real work. */
export function MonthHours() {
  const { db, L, run } = useStore(), { usual } = useUsual(), u = me(db), saved = db.bills?.[db.userId] ?? { rent: 1100, home: 300, other: 450 };
  const [f, setF] = useState({ rent: String(saved.rent), home: String(saved.home), other: String(saved.other) }), [err, setErr] = useState("");
  const val = (k: keyof typeof f) => Number(f[k] || 0), ok = (Object.keys(f) as (keyof typeof f)[]).every((k) => val(k) >= 0 && val(k) <= 20000);
  const parts = ([["rent", L("Rent", "ভাড়া"), "bg-asphalt"], ["home", L("Money sent home", "দেশে পাঠানো টাকা"), "bg-road"], ["other", L("Food and bills", "খাবার ও বিল"), "bg-route"]] as const).map(([k, t, c]) => ({ k, t, c, h: ok ? val(k) / Math.max(1, usual) : 0 }));
  const tot = parts.reduce((a, x) => a + x.h, 0), wk = tot / 4.33;
  const save = () => { if (!ok) { setErr(L("Use amounts from 0 to 20000.", "০ থেকে ২০০০০-এর মধ্যে লিখুন।")); return; } setErr(""); run((d) => ({ db: log({ ...d, bills: { ...d.bills, [d.userId]: { rent: val("rent"), home: val("home"), other: val("other") } } }, u.name, "worker", "Saved monthly needs", "bills", "Worker's own choice", "old", "new") }), { ...bi("Saved.", "সংরক্ষিত।"), undo: true }); };
  return (
    <section><h2>{L("Your month, counted in hours", "আপনার মাস, ঘণ্টার হিসাবে")}</h2><p className="mt-1 text-lg">{L(`At ${money(usual, 2)} kept an hour, this is how long you work for each need.`, `ঘণ্টায় ${money(usual, 2)} হাতে থাকলে প্রতিটি দরকারের জন্য এতক্ষণ কাজ।`)}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">{parts.map((x) => <Field key={x.k} label={`${x.t} ($)`} hint={`${Math.round(x.h)} ${L("hours a month", "ঘণ্টা মাসে")}`}>{(id, d) => <input id={id} aria-describedby={d} inputMode="numeric" className={inputCls + " num text-xl font-bold"} value={f[x.k]} onChange={(e) => setF({ ...f, [x.k]: e.target.value })} />}</Field>)}</div><Err>{err}</Err>
      <div className="mt-4 flex h-9 overflow-hidden rounded" role="img" aria-label={parts.map((x) => `${x.t} ${Math.round(x.h)}`).join(", ")}>{parts.map((x) => <div key={x.k} className={`${x.c} border-r-2 border-white`} style={{ width: `${tot ? (x.h / tot) * 100 : 0}%` }} />)}</div>
      <p className="mt-3 text-xl"><b>{L(`About ${Math.ceil(wk)} hours a week covers it.`, `সপ্তাহে প্রায় ${Math.ceil(wk)} ঘণ্টায় হয়ে যায়।`)}</b> {wk > 60 ? L("That is too long to be safe. A better-paid path may help more than more hours.", "এটি নিরাপদ নয়। বেশি ঘণ্টার চেয়ে ভালো আয়ের কাজ বেশি কাজে লাগতে পারে।") : ""}</p>
      <div className="mt-3 flex flex-wrap gap-2"><LinkBtn href={wk > 60 ? "/app?tab=step" : `/app?tab=plan&text=${encodeURIComponent(L(`I can work ${Math.max(4, Math.ceil(wk))} hours a week in Queens. I need to keep $${Math.round((val("rent") + val("home") + val("other")) / 4.33)} a week.`, `কুইন্সে সপ্তাহে ${Math.max(4, Math.ceil(wk))} ঘণ্টা কাজ করতে পারি। সপ্তাহে ${Math.round((val("rent") + val("home") + val("other")) / 4.33)} ডলার দরকার।`))}`}>{wk > 60 ? L("See better-paid work", "ভালো আয়ের কাজ দেখুন") : L("Plan a week for this", "এর জন্য সপ্তাহ সাজান")}</LinkBtn><Btn v="line" onClick={save}>{L("Save these amounts", "সংরক্ষণ করুন")}</Btn></div></section>
  );
}
export function ReadAloud({ text }: { text: string }) {
  const { db, L } = useStore(); const [on, setOn] = useState(false), [err, setErr] = useState("");
  const go = () => {
    const s = window.speechSynthesis; if (!s) { setErr(L("This browser cannot read aloud.", "এই ব্রাউজার পড়ে শোনাতে পারে না।")); return; }
    if (on) { s.cancel(); setOn(false); return; }
    if (db.lang === "bn" && !s.getVoices().some((v) => v.lang.startsWith("bn"))) { setErr(L("", "এই ফোনে বাংলা কণ্ঠ নেই। ফোনের সেটিংসে বাংলা কণ্ঠ যোগ করুন।")); return; }
    const m = new SpeechSynthesisUtterance(text); m.lang = db.lang === "bn" ? "bn-BD" : "en-US"; m.rate = 0.92; m.onend = m.onerror = () => setOn(false); setErr(""); setOn(true); s.speak(m);
  };
  return <span><Btn v="line" onClick={go} aria-pressed={on}><svg width="20" height="18" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M2 7h4l6-5v16l-6-5H2zM16 6a6 6 0 0 1 0 8M19 3a10 10 0 0 1 0 14" /></svg>{on ? L("Stop", "থামান") : L("Read it to me", "পড়ে শোনান")}</Btn>{err && <span role="alert" className="ml-2 text-brake">{err}</span>}</span>;
}
