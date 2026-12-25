"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DAYS, PATHS, PLATFORMS, VEHICLES } from "@/lib/data";
import { bi, findAlerts, mask, money, realHour } from "@/lib/engine";
import { draftWithModel } from "@/lib/agents";
import { addMoney, dayStr, importMoney, log, me, moveDraft, prefsOf, removeMoney, uid, workerMove } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { Block, Draft, DraftKind, Earning, Expense, PlanRequest, Role } from "@/lib/types";
import { BestHours } from "./besthours";
import { MonthHours, OfferCheck } from "./extras";
import { Planner } from "./planner";
import { Btn, Calc, Err, Field, LinkBtn, ShiftList, Source, Status, Tabs, Totem, Week, download, inputCls } from "./ui";

export function WorkerApp() {
  const { db, L, unread } = useStore(); const tab = useSearchParams().get("tab") ?? "plan";
  const wait = db.requests.filter((r) => r.userId === db.userId && r.status === "approved").length;
  return (
    <>
      <Tabs base="/app" now={tab} tabs={[["plan", L("Plan", "পরিকল্পনা")], ["calendar", L("Calendar", "ক্যালেন্ডার"), wait], ["best", L("Best hours", "সেরা সময়")], ["offer", L("Check an offer", "অফার যাচাই")], ["money", L("Money and tax", "টাকা ও কর")], ["step", L("Earn more", "আয় বাড়ান")], ["messages", L("Messages", "মেসেজ")], ["inbox", L("Notices", "খবর"), unread("worker")], ["memory", L("My choices", "আমার পছন্দ")]]} />
      <div className="pt-5">{tab === "calendar" ? <Calendar /> : tab === "best" ? <BestHours key={db.userId} /> : tab === "offer" ? <OfferCheck key={db.userId} /> : tab === "money" ? <Money /> : tab === "step" ? <StepUp /> : tab === "messages" ? <Messages /> : tab === "inbox" ? <Inbox role="worker" /> : tab === "memory" ? <Memory /> : <Planner />}</div>
    </>
  );
}

export function Inbox({ role }: { role: Role }) {
  const { db, L, T, set, unread } = useStore(); const list = db.notices.filter((n) => n.role === role);
  return (
    <section className="max-w-3xl"><div className="flex flex-wrap items-center justify-between gap-2"><h2>{L("Notices", "খবর")}</h2>{unread(role) > 0 && <Btn v="line" onClick={() => set((d) => ({ ...d, notices: d.notices.map((n) => (n.role === role ? { ...n, read: true } : n)) }))}>{L("Mark all as read", "সব পড়া হয়েছে")}</Btn>}</div>
      {!list.length && <p className="mt-3 text-mute">{L("Nothing new. We will write here when a plan moves.", "নতুন কিছু নেই। পরিকল্পনা এগোলে এখানে জানাব।")}</p>}
      <ul className="mt-3 divide-y divide-line">{list.map((n) => <li key={n.id} className="flex items-center gap-3 py-3"><span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-route"}`} /><span className="flex-1">{!n.read && <span className="sr-only">{L("New:", "নতুন:")} </span>}<span className={`whitespace-pre-line ${n.read ? "" : "font-bold"}`}>{T(n.text)}</span><br /><time className="text-base text-mute">{new Date(n.at).toLocaleString()}</time></span><span onClick={() => set((d) => ({ ...d, notices: d.notices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }))}><LinkBtn v="line" href={n.href}>{L("Open", "খুলুন")}</LinkBtn></span></li>)}</ul>
    </section>
  );
}

const taxDates = () => { const y = new Date().getFullYear(); return [[y, 0, 15], [y, 3, 15], [y, 5, 15], [y, 8, 15], [y + 1, 0, 15], [y + 1, 3, 15], [y + 1, 5, 15], [y + 1, 8, 15]].map(([a, b, c]) => new Date(a, b, c, 23)).filter((d) => d.getTime() > Date.now()).slice(0, 4); };
function ics(r: PlanRequest) {
  const o = r.rec.options.find((x) => x.id === r.chosen)!, mon = new Date(); mon.setDate(mon.getDate() + ((8 - mon.getDay()) % 7 || 7));
  const f = (day: number, h: number) => { const d = new Date(mon); d.setDate(d.getDate() + day); d.setHours(h, 0, 0); return `${dayStr(d).replace(/-/g, "")}T${String(d.getHours()).padStart(2, "0")}0000`; };
  const start: Record<Block, number> = { morning: 6, midday: 10, afternoon: 14, evening: 18, night: 22 };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RealHour//EN", ...o.shifts.flatMap((s, i) => ["BEGIN:VEVENT", `UID:${r.id}-${i}@realhour`, `DTSTAMP:${f(0, 0)}Z`, `DTSTART:${f(s.day, start[s.block])}`, `DURATION:PT${Math.round(s.hours * 60)}M`, `SUMMARY:${s.platform} - ${s.zone}`, "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
}
function Calendar() {
  const { db, L, T, run } = useStore(); const [err, setErr] = useState("");
  const mine = db.requests.filter((r) => r.userId === db.userId), live = mine.find((r) => r.status === "accepted"), ok = mine.filter((r) => r.status === "approved"), o = live?.rec.options.find((x) => x.id === live.chosen);
  const act = (id: string, to: "accepted" | "cancelled" | "done", en: string, bn: string) => { const r = run((d) => workerMove(d, id, to), { en, bn, undo: true }); setErr(r.error ? T(r.error) : ""); };
  const es = db.earnings.filter((e) => e.userId === db.userId), week = es.filter((e) => e.date > dayStr(new Date(Date.now() - 7 * 864e5))), done = week.reduce((a, e) => a + e.hours, 0), made = week.reduce((a, e) => a + realHour({ ...e, vehicle: me(db).vehicle }).kept, 0);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6"><Err>{err}</Err>
        {ok.map((r) => { const p = r.rec.options.find((x) => x.id === r.chosen)!; return <section key={r.id} className="rounded-lg bg-keepbg p-4"><h2 className="text-xl">{L("Approved: ", "অনুমোদিত: ")}{T(p.name)}, {money(p.kept)}</h2>{r.coachNote && <p className="mt-1">{L("Coach:", "কোচ:")} {r.coachNote}</p>}{r.edited && <p className="font-bold">{L("Your coach changed some shifts. Look before you accept.", "কোচ কিছু শিফট বদলেছেন। নেওয়ার আগে দেখুন।")}</p>}<div className="my-3 bg-white p-2"><Week shifts={p.shifts} free={r.rec.intake.free} /></div><div className="flex flex-wrap gap-2"><Btn v="keep" onClick={() => act(r.id, "accepted", "Added to your calendar.", "ক্যালেন্ডারে যোগ হয়েছে।")}>{L("Add to my calendar", "ক্যালেন্ডারে যোগ করুন")}</Btn><Btn v="line" onClick={() => act(r.id, "cancelled", "Plan cancelled.", "পরিকল্পনা বাতিল।")}>{L("No thanks", "লাগবে না")}</Btn></div></section>; })}
        {live && o ? (
          <section><div className="flex flex-wrap items-baseline justify-between gap-2"><h2>{L("My week", "আমার সপ্তাহ")}: {T(o.name)}</h2><Status s="accepted" /></div>
            <div className="my-3"><Week shifts={o.shifts} free={live.rec.intake.free} /></div>
            <div className="rounded-lg bg-white p-4"><p className="font-bold">{L("Last 7 days against the plan", "গত ৭ দিন বনাম পরিকল্পনা")}</p>{([[L("Hours", "ঘণ্টা"), done, o.hours, (n: number) => n.toFixed(1)], [L("Money kept", "হাতে থাকা টাকা"), made, o.kept, (n: number) => money(n)]] as const).map(([lab, a, b, f]) => <div key={lab} className="mt-2"><div className="flex justify-between"><span>{lab}</span><span className="num font-bold">{f(a)} {L("of", "/")} {f(b)}</span></div><div className="h-3 rounded bg-[#dde5e9]"><div className="h-3 rounded bg-keep" style={{ width: `${Math.min(100, (a / b) * 100)}%` }} /></div></div>)}</div>
            <ShiftList shifts={o.shifts} />
            <div className="noprint mt-3 flex flex-wrap gap-2"><Btn onClick={() => download("realhour-week.ics", ics(live), "text/calendar")}>{L("Put in my phone calendar", "ফোনের ক্যালেন্ডারে নিন")}</Btn><Btn v="line" onClick={() => act(live.id, "done", "Week finished. Well done.", "সপ্তাহ শেষ। খুব ভালো।")}>{L("Week finished", "সপ্তাহ শেষ")}</Btn><Btn v="stop" onClick={() => act(live.id, "cancelled", "Plan cancelled. Your coach was told.", "পরিকল্পনা বাতিল। কোচকে জানানো হয়েছে।")}>{L("Cancel plan", "বাতিল করুন")}</Btn></div>
          </section>
        ) : !ok.length && <section><h2>{L("Your calendar is empty", "আপনার ক্যালেন্ডার খালি")}</h2><p className="my-3">{L("Make a plan, send it to your coach, then add it here.", "পরিকল্পনা বানিয়ে কোচকে পাঠান, তারপর এখানে যোগ করুন।")}</p><LinkBtn href="/app?tab=plan">{L("Make a plan", "পরিকল্পনা বানান")}</LinkBtn></section>}
      </div>
      <aside className="space-y-6">
        <section><h2 className="text-xl">{L("Tax payment dates", "কর দেওয়ার তারিখ")}</h2><ol className="mt-2 border-l-4 border-road pl-4">{taxDates().map((d) => <li key={d.toISOString()} className="py-1.5"><b>{d.toLocaleDateString(db.lang === "bn" ? "bn-BD" : "en-US", { month: "long", day: "numeric", year: "numeric" })}</b><br /><span className="text-mute">{L("in", "বাকি")} {Math.floor((d.getTime() - Date.now()) / 864e5)} {L("days", "দিন")}</span></li>)}</ol><p className="mt-2 text-base text-mute">{L("If a date falls on a weekend or holiday, the IRS moves it to the next working day.", "ছুটির দিনে পড়লে IRS পরের কর্মদিবস ধরে।")}</p></section>
        <section><h2 className="text-xl">{L("All plans", "সব পরিকল্পনা")}</h2><ul className="mt-2 divide-y divide-line">{mine.map((r) => <li key={r.id} className="flex items-center justify-between gap-2 py-2"><span>{r.id}<br /><span className="text-base text-mute">{new Date(r.createdAt).toLocaleDateString()}</span></span><span className="flex flex-col items-end gap-1"><Status s={r.status} />{r.status === "sent" && <button type="button" className="min-h-11 font-bold text-route underline" onClick={() => act(r.id, "cancelled", "Taken back. Your coach was told.", "ফিরিয়ে নেওয়া হয়েছে। কোচকে জানানো হয়েছে।")}>{L("Take back", "ফিরিয়ে নিন")}</button>}{r.status === "rejected" && <>{r.coachNote && <span className="max-w-44 text-right text-base">{r.coachNote}</span>}<LinkBtn v="quiet" className="!px-0" href={`/app?tab=plan&text=${encodeURIComponent(r.text)}`}>{L("Change it and try again", "বদলে আবার চেষ্টা করুন")}</LinkBtn></>}</span></li>)}</ul></section>
      </aside>
    </div>
  );
}

const KINDS: Record<Expense["kind"], [string, string]> = { fuel: ["Fuel or charging", "তেল বা চার্জ"], repair: ["Repair", "মেরামত"], phone: ["Phone", "ফোন"], parking: ["Parking and tolls", "পার্কিং ও টোল"], food: ["Food", "খাবার"], insurance: ["Insurance", "বীমা"], other: ["Other", "অন্যান্য"] };
export function AppBars({ es, vehicle }: { es: Earning[]; vehicle: keyof typeof VEHICLES }) {
  const { L } = useStore();
  const rows = PLATFORMS.map((p) => { const m = es.filter((e) => e.platform === p), h = m.reduce((a, e) => a + e.hours, 0); return { p, h, r: realHour({ gross: m.reduce((a, e) => a + e.gross, 0), miles: m.reduce((a, e) => a + e.miles, 0), hours: h || 1, vehicle }) }; }).filter((x) => x.h > 0).sort((a, b) => b.r.perHour - a.r.perHour);
  const max = Math.max(...rows.map((x) => x.r.appPerHour), 1);
  if (!rows.length) return <p className="text-mute">{L("Log your first shift to see this chart.", "এই চার্ট দেখতে প্রথম শিফট লিখুন।")}</p>;
  return (
    <figure><div className="mb-2 flex flex-wrap gap-x-4 text-base">{[["bg-keep", L("You keep", "হাতে থাকে")], ["bg-road", L("Tax", "কর")], ["bg-brake", L("Car or bike", "গাড়ি বা বাইক")]].map(([c, t]) => <span key={t} className="flex items-center gap-1.5"><i className={`h-3 w-3 ${c}`} />{t}</span>)}</div>
      {rows.map(({ p, r, h }) => <div key={p} className="mb-3"><div className="flex flex-wrap justify-between gap-x-3"><b>{p}</b><span className="num"><b className="text-keep">{money(r.perHour, 2)}</b> {L("kept of", "থাকে, অ্যাপ দেখায়")} {money(r.appPerHour, 2)}, {h} {L("hours", "ঘণ্টা")}</span></div><div className="flex h-6 gap-0.5" role="img" aria-label={`${p}: ${money(r.perHour, 2)}`}><div className="bg-keep" style={{ width: `${(Math.max(0, r.perHour) / max) * 100}%` }} /><div className="bg-road" style={{ width: `${(r.taxPerHour / max) * 100}%` }} /><div className="bg-brake" style={{ width: `${(r.costPerHour / max) * 100}%` }} /></div></div>)}
      <figcaption className="text-base text-mute">{L("Dollars per hour, from your own records, best first.", "প্রতি ঘণ্টায় ডলার, আপনার নিজের তথ্য থেকে, সেরা আগে।")}</figcaption></figure>
  );
}
function Money() {
  const { db, L, T, run, lang } = { ...useStore(), lang: useStore().db.lang }; const u = me(db), pf = prefsOf(db);
  const [text, setText] = useState(""), [date, setDate] = useState(() => dayStr(new Date())), [err, setErr] = useState(""), [q, setQ] = useState(""), [kind, setKind] = useState("all"), [days, setDays] = useState(30), [calc, setCalc] = useState(false), [many, setMany] = useState(false), [bulk, setBulk] = useState(""), [bulkErr, setBulkErr] = useState("");
  const bring = () => { const res = run((d) => importMoney(d, bulk, dayStr(new Date())), { en: "Statement added. Your numbers are updated.", bn: "স্টেটমেন্ট যোগ হয়েছে। হিসাব নতুন হয়েছে।", undo: true }); if (res.error) setBulkErr(T(res.error)); else { setBulkErr(""); setBulk(""); setMany(false); } };
  const es = db.earnings.filter((e) => e.userId === db.userId), xs = db.expenses.filter((e) => e.userId === db.userId);
  const since = dayStr(new Date(Date.now() - days * 864e5)), E = es.filter((e) => e.date >= since), sum = (k: "gross" | "miles" | "hours") => E.reduce((a, e) => a + e[k], 0);
  const extra = xs.filter((x) => x.deductible && x.date >= since).reduce((a, x) => a + x.amount, 0);
  const r = realHour({ gross: Math.max(0, sum("gross")), miles: sum("miles"), hours: sum("hours") || 1, vehicle: u.vehicle, reserve: pf.reserve });
  const alerts = findAlerts(es, xs, u.vehicle), mileOff = VEHICLES[u.vehicle].mileage ? E.reduce((a, e) => a + e.miles * (e.date >= "2026-07-01" ? 0.76 : 0.725), 0) : 0;
  const rows = [...es.map((e) => ({ id: e.id, date: e.date, type: "in", name: e.platform as string, amount: e.gross, more: `${e.hours} ${L("hours", "ঘণ্টা")}, ${e.miles} ${L("miles", "মাইল")}, ${money(realHour({ ...e, vehicle: u.vehicle, reserve: pf.reserve }).perHour, 2)} ${L("kept an hour", "প্রতি ঘণ্টায় থাকে")}` })), ...xs.map((x) => ({ id: x.id, date: x.date, type: "out", name: L(...KINDS[x.kind]), amount: x.amount, more: x.note }))]
    .filter((x) => (kind === "all" || x.type === kind || x.name === kind) && (x.name + x.more + x.date).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));
  const save = () => { const res = run((d) => addMoney(d, text, date), { en: "Saved. Your numbers are updated.", bn: "সংরক্ষিত। হিসাব নতুন হয়েছে।", undo: true }); if (res.error) setErr(T(res.error)); else { setErr(""); setText(""); } };
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section><h2>{L("Write today's money", "আজকের টাকা লিখুন")}</h2><p className="mb-2 text-mute">{L("One line is enough. We sort it into money in or money out.", "এক লাইনই যথেষ্ট। আয় না খরচ, আমরা আলাদা করি।")}</p>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-3 sm:grid-cols-[1fr_10rem_auto]">
            <div><label className="sr-only" htmlFor="log">{L("What came in or went out", "কী এলো বা গেল")}</label><input id="log" value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} aria-invalid={!!err} aria-describedby="log-e" className={inputCls} placeholder={L("DoorDash 4 hours $92, 38 miles", "DoorDash ৪ ঘণ্টা ৯২ ডলার ৩৮ মাইল")} /></div>
            <div><label className="sr-only" htmlFor="ld">{L("Date", "তারিখ")}</label><input id="ld" type="date" value={date} max={dayStr(new Date())} onChange={(e) => setDate(e.target.value)} className={inputCls} /></div>
            <Btn type="submit">{L("Save", "সংরক্ষণ")}</Btn></form>
          <Err id="log-e">{err}</Err>
          <div className="mt-2 flex flex-wrap gap-2">{[L("DoorDash 4 hours $92 38 miles tips $20", "DoorDash ৪ ঘণ্টা ৯২ ডলার ৩৮ মাইল"), L("Gas $40", "তেল ৪০ ডলার")].map((x) => <button key={x} type="button" onClick={() => setText(x)} className="min-h-11 rounded-full border-2 border-line bg-white px-3 hover:border-asphalt">{x}</button>)}</div>
          <button type="button" aria-expanded={many} onClick={() => setMany(!many)} className="mt-1 min-h-11 font-bold text-route underline">{L("Add a whole statement at once", "পুরো স্টেটমেন্ট একবারে যোগ করুন")}</button>
          {many && <div className="rise mt-1 border-l-4 border-road pl-4"><Field label={L("Paste lines, or choose a file", "লাইন পেস্ট করুন, বা ফাইল বাছুন")} hint={L("A CSV with columns like date, app, hours, miles, pay works too. The file stays in this browser.", "date, app, hours, miles, pay কলামের CSV-ও চলে। ফাইল এই ব্রাউজারেই থাকে।")} error={bulkErr}>{(id, d) => <textarea id={id} aria-describedby={d} aria-invalid={!!bulkErr} rows={4} className={inputCls + " num"} value={bulk} onChange={(e) => { setBulk(e.target.value); setBulkErr(""); }} placeholder={"2026-12-20 Uber 5 hours $160 70 miles\n2026-12-20 parking $12"} />}</Field>
            <div className="mt-2 flex flex-wrap items-center gap-2"><Btn onClick={bring}>{L("Add all lines", "সব লাইন যোগ করুন")}</Btn><label className="inline-flex min-h-12 cursor-pointer items-center rounded-lg border-2 border-asphalt bg-white px-4 font-bold focus-within:outline-3 focus-within:outline-route">{L("Choose a file", "ফাইল বাছুন")}<input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; if (file.size > 200000) { setBulkErr(L("This file is too large. Use one under 200 KB.", "ফাইল বেশি বড়। ২০০ KB-এর কম দিন।")); return; } file.text().then((x) => { setBulk(x); setBulkErr(""); }, () => setBulkErr(L("We could not read this file.", "ফাইল পড়া যায়নি।"))); }} /></label><Btn v="quiet" onClick={() => { setBulk("date,app,hours,miles,pay\n2026-12-20,Uber,5,70,160\n2026-12-21,DoorDash,4,26,94\n2026-12-21,parking,,,12"); setBulkErr(""); }}>{L("Use a sample", "নমুনা দিন")}</Btn></div></div>}
          <h3 className="mb-2 mt-6 text-xl">{L("Which app really pays you best?", "কোন অ্যাপে আসলে বেশি থাকে?")}</h3><AppBars es={E} vehicle={u.vehicle} />
        </section>
        <div><Totem small title={L(`Your last ${days} days, per hour`, `গত ${days} দিন, প্রতি ঘণ্টায়`)} r={E.length ? r : realHour({ gross: 0, miles: 0, hours: 1, vehicle: u.vehicle })} />
          <div className="mt-3 flex justify-center gap-2" role="group" aria-label={L("Time range", "সময়")}>{[7, 30, 90].map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`min-h-11 rounded-lg border-2 px-3 font-bold ${days === d ? "border-asphalt bg-asphalt text-white" : "border-line bg-white"}`}>{d} {L("days", "দিন")}</button>)}</div>
          <Btn v="quiet" className="w-full" onClick={() => setCalc(!calc)} aria-expanded={calc}>{L("Check one shift or offer", "একটি শিফট বা অফার যাচাই")}</Btn></div>
      </div>
      {calc && <section className="rise rounded-lg bg-[#e3eaed] p-5"><Calc /></section>}
      {alerts.length > 0 && <section><h2>{L("Look at these", "এগুলো দেখুন")}</h2><ul className="mt-2 grid gap-3 md:grid-cols-2">{alerts.map((a) => <li key={a.id} className={`border-l-8 p-3 ${a.level === "high" ? "border-brake bg-brakebg" : "border-road bg-warnbg"}`}><b>{T(a.title)}</b><p>{T(a.why)}</p>{a.level === "high" && <LinkBtn v="quiet" className="!px-0" href="/app?tab=messages&kind=pay">{L("Write to the app about it", "অ্যাপকে লিখুন")}</LinkBtn>}</li>)}</ul></section>}
      <section className="rounded-lg bg-white p-5"><h2>{L("Your tax jar", "আপনার করের জার")}</h2>
        <div className="mt-3 grid items-center gap-6 sm:grid-cols-[8rem_1fr]">
          <svg viewBox="0 0 100 120" className="mx-auto h-36" role="img" aria-label={L(`Set aside ${money(r.tax)}`, `${money(r.tax)} রাখুন`)}><rect x="22" y="4" width="56" height="12" rx="3" fill="#17212b" /><path d="M18 20h64v84a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12z" fill="#fff" stroke="#17212b" strokeWidth="4" /><path d="M21 58h58v45a10 10 0 0 1-10 10H31a10 10 0 0 1-10-10z" fill="#ffc629" /><text x="50" y="94" textAnchor="middle" fontSize="21" fontWeight="800" fill="#17212b">{money(r.tax)}</text></svg>
          <div><p className="text-lg">{L(`Put ${money(r.tax)} aside from the last ${days} days. It is not spending money.`, `গত ${days} দিনের আয় থেকে ${money(r.tax)} আলাদা রাখুন। এটি খরচের টাকা নয়।`)}</p>
            <p className="mt-2">{L(`Your ${Math.round(sum("miles"))} miles take ${money(mileOff)} off the income you pay tax on.${extra ? ` Phone, parking and tolls: another ${money(extra)}, not yet counted in the jar.` : ""}`, `আপনার ${Math.round(sum("miles"))} মাইল করযোগ্য আয় থেকে ${money(mileOff)} কমায়।${extra ? ` ফোন, পার্কিং ও টোল আরও ${money(extra)}, জারে এখনো ধরা হয়নি।` : ""}`)}</p>
            <details className="mt-2"><summary className="min-h-11 py-2 font-bold text-route underline">{L("See the sum", "হিসাব দেখুন")}</summary><p>{L(`Income ${money(r.gross)} minus the mileage deduction, times 92.35%, times 15.3% self-employment tax (K02), plus ${Math.round(pf.reserve * 100)}% for income tax. The jar uses 76 cents a mile, the July to December 2026 rate (K01). Your real income tax depends on your family and other income. Ask a tax preparer. IRS VITA sites help many people for free.`, `আয় ${money(r.gross)} থেকে মাইলের ছাড় বাদ, গুণ ৯২.৩৫%, গুণ ১৫.৩% স্বনিযুক্ত কর (K02), সাথে আয়করের জন্য ${Math.round(pf.reserve * 100)}%। জারে মাইলে ৭৬ সেন্ট ধরা, ২০২৬ জুলাই থেকে ডিসেম্বরের হার (K01)। আসল আয়কর পরিবার ও অন্য আয়ের ওপর নির্ভর করে। কর প্রস্তুতকারীকে জিজ্ঞাসা করুন।`)}</p></details></div></div></section>
      <MonthHours key={db.userId} />
      <section><h2>{L("All records", "সব তথ্য")}</h2>
        <div className="noprint mt-3 flex flex-wrap gap-3"><div className="min-w-48 flex-1"><label className="sr-only" htmlFor="rq">{L("Search", "খুঁজুন")}</label><input id="rq" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Search app, date or note", "অ্যাপ, তারিখ বা নোট খুঁজুন")} /></div><div><label className="sr-only" htmlFor="rk">{L("Show", "দেখান")}</label><select id="rk" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">{L("Everything", "সব")}</option><option value="in">{L("Money in", "আয়")}</option><option value="out">{L("Money out", "খরচ")}</option>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select></div><LinkBtn v="line" href="/data#export">{L("Export or print", "এক্সপোর্ট বা প্রিন্ট")}</LinkBtn></div>
        {!rows.length ? <p className="mt-4 text-mute">{L("Nothing found. Clear the search, or write your first line above.", "কিছু পাওয়া যায়নি। খোঁজা মুছুন, অথবা ওপরে প্রথম লাইন লিখুন।")}</p> :
          <ul className="mt-3 divide-y divide-line border-y border-line">{rows.slice(0, 40).map((x) => <li key={x.id} className="flex items-center gap-3 py-2"><span className="flex-1"><b>{x.name}</b> <span className="text-mute">{new Date(x.date + "T12:00").toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { month: "short", day: "numeric" })}</span><br />{x.more}</span><span className={`num text-lg font-bold ${x.type === "in" ? "text-keep" : "text-brake"}`}>{x.type === "in" ? "+" : "−"}{money(x.amount)}</span><button type="button" className="min-h-11 min-w-11 rounded text-mute hover:bg-brakebg hover:text-brake" aria-label={L(`Delete ${x.name} ${x.date}`, `${x.name} ${x.date} মুছুন`)} onClick={() => run((d) => removeMoney(d, x.id), { en: "Deleted.", bn: "মোছা হয়েছে।", undo: true })}>✕</button></li>)}</ul>}
      </section>
    </div>
  );
}

function StepUp() {
  const { db, L, T, run } = useStore(); const u = me(db); const [wk, setWk] = useState(30);
  const es = db.earnings.filter((e) => e.userId === db.userId), s = (k: "gross" | "miles" | "hours") => es.reduce((a, e) => a + e[k], 0);
  const known = es.length > 0, now = known ? realHour({ gross: s("gross"), miles: s("miles"), hours: s("hours"), vehicle: u.vehicle }).perHour : 21;
  const goal = db.goals.find((g) => g.userId === db.userId);
  // A wage job already pays half of the payroll tax: 7.65% for the worker, plus the same 5% reserve.
  const list = PATHS.map((p) => { const kept = p.pay * (1 - 0.0765 - 0.05), gain = kept - now, back = gain > 0 ? (p.cost + p.weeks * 4 * now) / (gain * wk) : null; return { p, kept, gain, back }; }).sort((a, b) => b.gain - a.gain || 0);
  const pick = (id: string | null) => run((d) => ({ db: log({ ...d, goals: [...d.goals.filter((g) => g.userId !== d.userId), ...(id ? [{ userId: d.userId, pathId: id, at: new Date().toISOString() }] : [])] }, u.name, "worker", id ? "Chose next job goal" : "Removed next job goal", id ?? "goal", "Worker's own choice", goal?.pathId ?? "none", id ?? "none") }), id ? { en: "Goal saved. Now make a week that leaves time to train.", bn: "লক্ষ্য রাখা হয়েছে। এবার প্রশিক্ষণের সময় রেখে সপ্তাহ বানান।", undo: true } : { en: "Goal removed.", bn: "লক্ষ্য সরানো হয়েছে।", undo: true });
  return (
    <div className="space-y-6"><div className="grid items-end gap-4 md:grid-cols-[1fr_18rem]"><div><h2>{L("Work that leaves you more", "যে কাজে হাতে বেশি থাকে")}</h2><p className="mt-1 text-lg">{L(`You keep ${money(now, 2)} an hour now${known ? "" : " (our guess, log a shift to make it real)"}. Each path is compared with that.`, `এখন ঘণ্টায় ${money(now, 2)} হাতে থাকে${known ? "" : " (অনুমান, শিফট লিখলে আসল হবে)"}। প্রতিটি পথ এর সাথে তুলনা করা।`)}</p></div><Field label={`${L("Hours a week in the new job", "নতুন কাজে সপ্তাহে ঘণ্টা")}: ${wk}`}>{(id) => <input id={id} type="range" min={10} max={45} value={wk} onChange={(e) => setWk(+e.target.value)} className="h-11 w-full accent-[#17212b]" />}</Field></div>
      <ol className="space-y-0 border-l-4 border-road">{list.map(({ p, kept, gain, back }) => { const on = goal?.pathId === p.id; return (
        <li key={p.id} className="relative py-4 pl-6"><span aria-hidden="true" className={`absolute -left-[11px] top-6 h-4 w-4 rounded-full border-4 border-asphalt ${on ? "bg-keep" : "bg-white"}`} />
          <div className="grid gap-3 md:grid-cols-[1fr_15rem]"><div><h3 className="text-xl">{T(p.name)}{on && <span className="ml-2 rounded bg-keep px-2 py-0.5 text-sm text-white">{L("Your goal", "আপনার লক্ষ্য")}</span>}</h3><p>{T(p.uses)}.</p><details><summary className="min-h-11 py-2 font-bold text-route underline">{L("What you need and the first step", "কী লাগবে ও প্রথম পদক্ষেপ")}</summary><p><b>{L("You need", "লাগবে")}:</b> {T(p.needs)}. {L("English:", "ইংরেজি:")} {[L("a little", "অল্প"), L("some", "মোটামুটি"), L("good", "ভালো")][p.english - 1]}.</p><p><b>{L("First step", "প্রথম পদক্ষেপ")}:</b> {T(p.first)}.</p><p className="text-mute">{L("Sample pay, cost and time. Check the real numbers, and check your work permission, before you pay for a course.", "আয়, খরচ ও সময় নমুনা। কোর্সে টাকা দেওয়ার আগে আসল সংখ্যা ও কাজের অনুমতি যাচাই করুন।")}</p></details></div>
            <div className="md:text-right"><p className={`digits text-3xl ${gain > 0 ? "text-keep" : "text-mute"}`}>{gain > 0 ? "+" : ""}{money(gain, 2)} <span className="text-base">{L("an hour", "প্রতি ঘণ্টায়")}</span></p><p>{L("Keeps", "হাতে থাকে")} {money(kept, 2)}. {L("Course", "কোর্স")} {money(p.cost)}, {p.weeks} {L("weeks", "সপ্তাহ")}.</p><p className="font-bold">{back === null ? L("Pays less than you keep now", "এখনকার চেয়ে কম থাকে") : L(`Pays itself back in ${Math.ceil(back)} weeks`, `${Math.ceil(back)} সপ্তাহে খরচ উঠে আসে`)}</p>
              <div className="mt-2 flex flex-wrap gap-2 md:justify-end">{on ? <><LinkBtn href={`/app?tab=plan&text=${encodeURIComponent(L(`${u.hours} hours a week in Queens. I want training for a better job. I need ${money(u.target)}.`, `কুইন্সে সপ্তাহে ${u.hours} ঘণ্টা। ভালো চাকরির জন্য প্রশিক্ষণ চাই। ${u.target} ডলার দরকার।`))}`}>{L("Plan a week with training", "প্রশিক্ষণসহ সপ্তাহ বানান")}</LinkBtn><Btn v="quiet" onClick={() => pick(null)}>{L("Remove", "সরান")}</Btn></> : <Btn v="line" onClick={() => pick(p.id)}>{L("Make this my goal", "এটি আমার লক্ষ্য")}</Btn>}</div></div></div></li>); })}</ol>
    </div>
  );
}

const MK: Record<DraftKind, { t: [string, string]; f: [string, string]; ph: [string, string]; en: (x: string) => string; bn: (x: string) => string }> = {
  deactivation: { t: ["My account was stopped", "আমার অ্যাকাউন্ট বন্ধ"], f: ["What happened? App, date, what they told you.", "কী হয়েছে? অ্যাপ, তারিখ, কী বলেছে।"], ph: ["Uber stopped my account on Monday. They said a customer complained.", "সোমবার Uber অ্যাকাউন্ট বন্ধ করেছে। বলেছে গ্রাহক অভিযোগ করেছেন।"], en: (x) => `Hello,\n\nI am asking you to review the decision to stop my account.\n\n${x}\n\nPlease tell me the exact reason, the date and the trip, and let me give my side. I can send my trip records and photos.\n\nThis work is my income. Please reply with the next step.\n\nThank you,\n[your name]`, bn: (x) => `হ্যালো,\n\nআমার অ্যাকাউন্ট বন্ধ করার সিদ্ধান্তটি আবার দেখার অনুরোধ করছি।\n\n${x}\n\nসঠিক কারণ, তারিখ ও ট্রিপটি জানান এবং আমাকে কথা বলার সুযোগ দিন। আমি ট্রিপের তথ্য ও ছবি পাঠাতে পারি।\n\nএই কাজই আমার আয়। পরের ধাপ জানাবেন।\n\nধন্যবাদ,\n[আপনার নাম]` },
  pay: { t: ["My pay looks wrong", "আয় ভুল মনে হচ্ছে"], f: ["Which shift? App, hours, miles, amount.", "কোন শিফট? অ্যাপ, ঘণ্টা, মাইল, টাকা।"], ph: ["DoorDash, 4 hours, 30 miles, only $47.", "DoorDash, ৪ ঘণ্টা, ৩০ মাইল, মাত্র ৪৭ ডলার।"], en: (x) => `Hello,\n\nMy pay for one shift looks too low.\n\n${x}\n\nPlease check for missing trips, waiting time and tips, and send me the details.\n\nThank you,\n[your name]`, bn: (x) => `হ্যালো,\n\nএকটি শিফটের আয় কম মনে হচ্ছে।\n\n${x}\n\nবাদ যাওয়া ট্রিপ, অপেক্ষার সময় ও টিপ দেখে বিস্তারিত জানান।\n\nধন্যবাদ,\n[আপনার নাম]` },
  coach: { t: ["Ask my coach", "কোচকে জিজ্ঞাসা"], f: ["What do you want to ask?", "কী জানতে চান?"], ph: ["I want more morning shifts next week.", "আগামী সপ্তাহে সকালে বেশি শিফট চাই।"], en: (x) => `Hello Coach Salma,\n\n${x}\n\nWhen can we talk?\n\nThank you`, bn: (x) => `হ্যালো কোচ সালমা,\n\n${x}\n\nকখন কথা বলতে পারি?\n\nধন্যবাদ` },
  customer: { t: ["Tell a customer", "গ্রাহককে জানান"], f: ["What should they know?", "কী জানাতে চান?"], ph: ["I am 10 minutes late because of traffic.", "যানজটে ১০ মিনিট দেরি হচ্ছে।"], en: (x) => `Hello, this is your driver. ${x} Thank you for waiting.`, bn: (x) => `হ্যালো, আমি আপনার ড্রাইভার। ${x} অপেক্ষার জন্য ধন্যবাদ।` },
};
function Messages() {
  const { db, L, T, run, set } = useStore(); const q = useSearchParams();
  const [kind, setKind] = useState<DraftKind>(q.get("kind") === "pay" ? "pay" : "deactivation"), [facts, setFacts] = useState(""), [lang, setLang] = useState<"en" | "bn">("en"), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [errs, setErrs] = useState<Record<string, string>>({}), [note, setNote] = useState("");
  const make = async () => {
    if (facts.trim().length < 5) { setErr(L("Write one line about what happened.", "কী হয়েছে এক লাইনে লিখুন।")); return; } if (facts.length > 600) { setErr(L("Please keep it under 600 letters.", "৬০০ অক্ষরের মধ্যে রাখুন।")); return; }
    setErr(""); setNote(""); setBusy(true); const safe = mask(facts.trim());
    const ai = db.aiOn ? await draftWithModel(MK[kind].t[0], {}, safe, lang) : null; setBusy(false);
    if (db.aiOn && !ai) setNote(L("The live AI did not answer, so we used our own letter. It is ready to read.", "লাইভ AI উত্তর দেয়নি, তাই আমাদের নিজস্ব চিঠি ব্যবহার করেছি।"));
    const d: Draft = { id: uid("d"), userId: db.userId, kind, body: ai ?? MK[kind][lang](safe), status: "draft", at: new Date().toISOString(), by: ai ? "model" : "rules" };
    run((x) => ({ id: d.id, db: log({ ...x, drafts: [d, ...x.drafts] }, me(x).name, "worker", "Made message draft", d.id, MK[kind].t[0], "none", "draft") }), bi("Draft ready. Read it before you approve.", "খসড়া তৈরি। অনুমোদনের আগে পড়ুন।")); setFacts("");
  };
  const move = (id: string, to: "approved" | "sent", ok: [string, string]) => { const r = run((d) => moveDraft(d, id, to), { ...bi(...ok), undo: true }); setErrs({ ...errs, [id]: r.error ? T(r.error) : "" }); };
  const mine = db.drafts.filter((d) => d.userId === db.userId);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
      <section><h2>{L("Write a message", "মেসেজ লিখুন")}</h2><p className="mb-3 text-mute">{L("Tell us in your language. You get a polite letter. You read it before it goes.", "নিজের ভাষায় বলুন। ভদ্র একটি চিঠি পাবেন। যাওয়ার আগে আপনি পড়বেন।")}</p>
        <fieldset><legend className="mb-1 font-bold">{L("What is it about?", "কী নিয়ে?")}</legend><div className="grid grid-cols-2 gap-2">{(Object.keys(MK) as DraftKind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-12 rounded-lg border-2 px-3 text-left font-bold ${kind === k ? "border-asphalt bg-asphalt text-white" : "border-line bg-white hover:border-asphalt"}`}>{L(...MK[k].t)}</button>)}</div></fieldset>
        <div className="mt-4"><Field label={L(...MK[kind].f)} error={err}>{(id, d) => <textarea id={id} aria-describedby={d} rows={3} className={inputCls} value={facts} onChange={(e) => { setFacts(e.target.value); setErr(""); }} placeholder={L(...MK[kind].ph)} />}</Field></div>
        <div className="mt-3 flex flex-wrap items-end gap-3"><Field label={L("Letter language", "চিঠির ভাষা")}>{(id) => <select id={id} className={inputCls} value={lang} onChange={(e) => setLang(e.target.value as "en" | "bn")}><option value="en">English</option><option value="bn">বাংলা</option></select>}</Field><Btn onClick={make} disabled={busy}>{busy ? L("Writing...", "লেখা হচ্ছে...") : L("Write it for me", "লিখে দিন")}</Btn></div>
        <p className="mt-2 text-base text-mute">{db.aiOn ? L("Your line goes to Google's Gemini AI. Leave out names and ID numbers.", "আপনার লাইন Google-এর Gemini AI-তে যায়। নাম ও আইডি নম্বর দেবেন না।") : L("Live AI is off. Nothing leaves this browser.", "লাইভ AI বন্ধ। কিছু ব্রাউজার ছাড়ে না।")}</p>{note && <p role="status">{note}</p>}</section>
      <section><h2>{L("Your messages", "আপনার মেসেজ")}</h2>{!mine.length && <p className="mt-2 text-mute">{L("No messages yet.", "এখনো মেসেজ নেই।")}</p>}
        <ul className="mt-3 space-y-5">{mine.map((d) => <li key={d.id} className="border-t-4 border-asphalt bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><b>{L(...MK[d.kind].t)}</b><span className="flex gap-2"><Source s={d.by} /><span className="rounded border border-line px-2 text-sm font-bold">{d.status === "draft" ? L("Read and check", "পড়ে দেখুন") : d.status === "approved" ? L("Approved", "অনুমোদিত") : d.kind === "coach" ? L("With your coach", "কোচের কাছে আছে") : L("Sent (pretend)", "পাঠানো (ডেমো)")}</span></span></div>
          <label className="sr-only" htmlFor={d.id}>{L("Message text", "মেসেজ")}</label><textarea id={d.id} rows={Math.min(12, d.body.split("\n").length + 3)} readOnly={d.status !== "draft"} className={inputCls + " mt-2 read-only:border-line read-only:bg-paper"} value={d.body} onChange={(e) => set((x) => ({ ...x, drafts: x.drafts.map((y) => (y.id === d.id ? { ...y, body: e.target.value.slice(0, 3000) } : y)) }))} /><Err>{errs[d.id]}</Err>
          <div className="mt-2 flex flex-wrap gap-2">{d.status === "draft" && <Btn v="keep" onClick={() => move(d.id, "approved", ["Approved. You can send it now.", "অনুমোদিত। এখন পাঠাতে পারেন।"])}>{L("Approve", "অনুমোদন")}</Btn>}{d.status === "approved" && <Btn onClick={() => move(d.id, "sent", d.kind === "coach" ? ["Sent. It is in your coach's notices.", "পাঠানো হয়েছে। কোচের খবরে আছে।"] : ["Marked as sent. This demo does not send real messages. Copy it into the app.", "পাঠানো হিসেবে রাখা হলো। ডেমো আসল মেসেজ পাঠায় না। কপি করে অ্যাপে দিন।"])}>{d.kind === "coach" ? L("Send to coach", "কোচকে পাঠান") : L("Send (pretend)", "পাঠান (ডেমো)")}</Btn>}<Btn v="line" onClick={() => navigator.clipboard?.writeText(d.body).then(() => setErrs({ ...errs, [d.id]: "" }), () => setErrs({ ...errs, [d.id]: L("Copy did not work. Select the text by hand.", "কপি হয়নি। হাতে বেছে নিন।") }))}>{L("Copy", "কপি")}</Btn></div></li>)}</ul></section>
    </div>
  );
}

function Memory() {
  const { db, L, T, run } = useStore(); const p = prefsOf(db), u = me(db);
  const save = (n: Partial<typeof p>, what: string) => run((d) => ({ db: log({ ...d, prefs: { ...d.prefs, [d.userId]: { ...prefsOf(d), ...n } } }, u.name, "worker", what, "choices", "Worker's own choice", "old", "new") }), { ...bi("Saved. Your next plan uses it.", "সংরক্ষিত। পরের পরিকল্পনায় কাজে লাগবে।"), undo: true });
  const flip = <X,>(a: X[], x: X) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  const chip = (on: boolean, label: string, click: () => void) => <button key={label} type="button" aria-pressed={on} onClick={click} className={`min-h-11 rounded-full border-2 px-4 font-bold ${on ? "border-asphalt bg-asphalt text-white" : "border-line bg-white"}`}>{on ? "✓ " : ""}{label}</button>;
  const styles = Object.entries(p.pastStyles), nm: Record<string, [string, string]> = { most: ["Keep the most", "সবচেয়ে বেশি হাতে থাকে"], calm: ["Calmer week", "আরামের সপ্তাহ"], drive: ["Drive less", "কম চালানো"], step: ["Work and train", "কাজ ও প্রশিক্ষণ"] };
  return (
    <div className="max-w-3xl space-y-6"><div><h2>{L("What RealHour remembers", "RealHour কী মনে রাখে")}</h2><p className="mt-1">{L("This moves plans up or down a little. It never hides a plan.", "এতে পরিকল্পনা একটু ওপরে বা নিচে যায়। কখনো কোনোটি লুকায় না।")}</p></div>
      <label className="flex min-h-12 items-center gap-3 text-lg font-bold"><input type="checkbox" className="h-6 w-6 accent-[#17212b]" checked={p.on} onChange={(e) => save({ on: e.target.checked }, e.target.checked ? "Turned memory on" : "Turned memory off")} />{L("Use my choices", "আমার পছন্দ ব্যবহার করুন")}</label>
      <fieldset disabled={!p.on} className="space-y-5 disabled:opacity-50">
        <div><p className="mb-2 font-bold">{L("Apps I like", "যে অ্যাপ পছন্দ")}</p><div className="flex flex-wrap gap-2">{PLATFORMS.map((x) => chip(p.likes.includes(x), x, () => save({ likes: flip(p.likes, x) }, "Changed liked apps")))}</div></div>
        <div><p className="mb-2 font-bold">{L("Times I avoid", "যে সময় এড়াই")}</p><div className="flex flex-wrap gap-2">{([["morning", "Morning", "সকাল"], ["evening", "Evening", "সন্ধ্যা"], ["night", "Late night", "গভীর রাত"]] as [Block, string, string][]).map(([b, e, n]) => chip(p.avoid.includes(b), L(e, n), () => save({ avoid: flip(p.avoid, b) }, "Changed avoided times")))}</div></div>
        <div><p className="font-bold">{L("Plans you took before", "আগে যে পরিকল্পনা নিয়েছেন")}</p>{styles.length ? <ul>{styles.map(([k, n]) => <li key={k} className="flex min-h-11 items-center gap-3">{L(...nm[k])}: {n}<button type="button" className="min-h-11 px-2 font-bold text-brake underline" onClick={() => save({ pastStyles: Object.fromEntries(styles.filter(([x]) => x !== k)) }, "Forgot a past plan type")}>{L("Forget", "ভুলে যান")}</button></li>)}</ul> : <p className="text-mute">{L("None yet.", "এখনো নেই।")}</p>}</div>
        <Field label={`${L("Extra to save for income tax", "আয়করের জন্য বাড়তি")}: ${Math.round(p.reserve * 100)}%`} hint={L("Used in every \"You keep\" number.", "প্রতিটি \"হাতে থাকে\" হিসাবে ব্যবহার হয়।")}>{(id, d) => <input id={id} aria-describedby={d} type="range" min={0} max={25} value={Math.round(p.reserve * 100)} onChange={(e) => save({ reserve: +e.target.value / 100 }, "Changed tax saving")} className="h-11 w-full accent-[#17212b]" />}</Field>
      </fieldset>
      <div className="flex flex-wrap gap-2"><Btn v="stop" onClick={() => run((d) => { const { [d.userId]: _gone, ...rest } = d.prefs; void _gone; return { db: log({ ...d, prefs: { ...rest, [d.userId]: { on: false, likes: [], avoid: [], pastStyles: {}, reserve: 0.05 } } }, u.name, "worker", "Deleted memory", "choices", "Worker's own choice", "saved", "deleted") }; }, { ...bi("All choices forgotten, and memory is off.", "সব পছন্দ মোছা, মনে রাখা বন্ধ।"), undo: true })}>{L("Forget everything", "সব ভুলে যান")}</Btn><LinkBtn v="line" href="/data">{L("See all my data", "আমার সব তথ্য দেখুন")}</LinkBtn></div>
      <p className="text-mute">{T(u.note)}</p></div>
  );
}
