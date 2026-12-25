"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BLOCKS, DAYS, KNOWLEDGE, PATHS, PLATFORMS, SLOTS, VEHICLES } from "@/lib/data";
import { money, realHour, total } from "@/lib/engine";
import { STATUS, decide, toCsv } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { PlanRequest, RequestStatus, Shift } from "@/lib/types";
import { Btn, Cites, Err, Field, Source, Status, Tabs, Week, Why, download, inputCls } from "./ui";
import { AppBars, Inbox } from "./worker";

export function CoachDesk() {
  const { db, ready, L, unread } = useStore(); const tab = useSearchParams().get("tab") ?? "queue";
  const n = db.requests.filter((r) => ["sent", "blocked"].includes(r.status)).length;
  return (
    <>
      <Tabs base="/admin" now={tab} tabs={[["queue", L("Waiting for you", "অপেক্ষমাণ"), n], ["records", L("Pay and rule records", "আয় ও নিয়মের তথ্য")], ["people", L("Workers", "কর্মী")], ["rules", L("Helper rules", "সহায়কের নিয়ম")], ["numbers", L("Numbers", "সংখ্যা")], ["inbox", L("Notices", "খবর"), unread("coach")]]} />
      <div className="pt-4">{!ready ? <p>{L("Opening the desk...", "ডেস্ক খুলছে...")}</p> : tab === "records" ? <Records /> : tab === "people" ? <People /> : tab === "rules" ? <Rules /> : tab === "numbers" ? <Numbers /> : tab === "inbox" ? <Inbox role="coach" /> : <Queue />}</div>
    </>
  );
}
function Queue() {
  const { db, L, T } = useStore(); const q = useSearchParams(), router = useRouter(); const [filter, setFilter] = useState("open"), [find, setFind] = useState("");
  const who = (r: PlanRequest) => db.users.find((u) => u.id === r.userId)?.name ?? L("Worker", "কর্মী");
  const urgent = db.requests.filter((r) => r.status === "blocked");
  const list = db.requests.filter((r) => r.status !== "draft" && (filter === "all" || (filter === "open" ? ["sent", "blocked"].includes(r.status) : r.status === filter)) && (who(r) + r.id + r.text).toLowerCase().includes(find.toLowerCase())).sort((a, b) => Number(a.status === "blocked") - Number(b.status === "blocked") || b.createdAt.localeCompare(a.createdAt));
  const asked = db.requests.find((r) => r.id === q.get("open")), open = asked ?? list.find((r) => r.status === "sent" && r.rec.options.length) ?? db.requests.find((r) => r.rec.options.length > 0 && r.status !== "draft");
  const go = (id: string) => { router.push(`/admin?open=${id}`, { scroll: false }); setTimeout(() => document.getElementById("detail")?.scrollIntoView({ block: "start" }), 60); };
  return (
    <div>
      {urgent.map((r) => r.id !== open?.id && <div key={r.id} role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 border-l-8 border-brake bg-brakebg px-4 py-1.5"><p className="min-w-0 flex-1 basis-56 leading-tight"><b>{L("Needs a person:", "মানুষের সাহায্য দরকার:")}</b> {who(r)}. {L("Safety rule stopped it.", "নিরাপত্তা নিয়মে থেমেছে।")}</p><Btn v="stop" onClick={() => go(r.id)}>{L("Look", "দেখুন")}</Btn></div>)}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="order-2 lg:order-1"><div className="grid grid-cols-2 gap-2 lg:grid-cols-1"><div><label htmlFor="qf" className="sr-only">{L("Search requests", "অনুরোধ খুঁজুন")}</label><input id="qf" value={find} onChange={(e) => setFind(e.target.value)} placeholder={L("Search name or words", "নাম বা শব্দ খুঁজুন")} className={inputCls} /></div><div><label htmlFor="qs" className="sr-only">{L("Show", "দেখান")}</label><select id="qs" value={filter} onChange={(e) => setFilter(e.target.value)} className={inputCls}><option value="open">{L("Waiting now", "এখন অপেক্ষমাণ")}</option><option value="all">{L("All", "সব")}</option>{(["approved", "accepted", "rejected", "done", "cancelled"] as RequestStatus[]).map((s) => <option key={s} value={s}>{T(STATUS[s])}</option>)}</select></div></div>
          {!list.length && <p className="mt-3 text-mute">{L("Nothing here. Good work.", "এখানে কিছু নেই। ভালো কাজ।")}</p>}
          <ul className="mt-2 divide-y divide-line">{list.map((r) => <li key={r.id}><button type="button" aria-current={r.id === open?.id} onClick={() => go(r.id)} className={`w-full px-3 py-3 text-left ${r.id === open?.id ? "border-l-4 border-road bg-white" : "border-l-4 border-transparent hover:bg-white"}`}><span className="flex justify-between gap-2"><b>{who(r)}</b><Status s={r.status} /></span><span className="line-clamp-2 text-base text-mute">{r.text}</span></button></li>)}</ul></div>
        <div id="detail" className="order-1 min-w-0 scroll-mt-32 lg:order-2">{open ? <Detail key={open.id + open.status} r={open} who={who(open)} /> : <p>{L("No requests yet.", "এখনো অনুরোধ নেই।")}</p>}</div>
      </div>
    </div>
  );
}
function Detail({ r, who }: { r: PlanRequest; who: string }) {
  const { db, L, T, run } = useStore(); const o = r.rec.options.find((x) => x.id === r.chosen);
  const [note, setNote] = useState(""), [err, setErr] = useState(""), [edit, setEdit] = useState(false), [no, setNo] = useState(false), [shifts, setShifts] = useState<Shift[]>(o?.shifts ?? []);
  const changed = edit && o && shifts.length !== o.shifts.length, t = total(shifts), stopped = r.status === "blocked", open = r.status === "sent" || stopped;
  const act = (d: "approved" | "rejected") => { const x = run((db) => decide(db, r.id, d, note, d === "approved" && changed ? shifts : undefined), d === "approved" ? { en: `Approved. ${who} was told and can add it to the calendar.`, bn: `অনুমোদিত। ${who}-কে জানানো হয়েছে।`, undo: true, href: r.userId === db.userId ? "/app?tab=calendar" : "/audit" } : { en: `Sent back to ${who} with your reason.`, bn: `কারণসহ ${who}-কে ফেরত পাঠানো হয়েছে।`, undo: true, href: "/audit" }); if (x.error) setErr(T(x.error)); };
  const ap = db.approvals.find((a) => a.requestId === r.id);
  return (
    <article className="rounded-lg bg-white">
      <div className="p-4 pb-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">{who} <span className="font-normal text-mute">{r.id}</span></h2><span className="flex flex-wrap gap-2"><Source s={r.rec.source} /><Status s={r.status} /></span></div>
        <blockquote className="mt-2 border-l-4 border-road pl-3 text-lg">{r.text}</blockquote></div>
      {r.rec.flags.length > 0 && <ul className="space-y-1 px-4">{r.rec.flags.map((f) => <li key={f.code + f.text.en} className={`px-3 py-2 text-base ${f.level === "block" ? "bg-brakebg" : f.level === "warn" ? "bg-warnbg" : "bg-routebg"}`}>{T(f.text)}</li>)}</ul>}
      {o && <div className="p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="text-xl">{L("Chosen plan:", "বাছাই করা পরিকল্পনা:")} {T(o.name)}</h3><p><b className="digits text-3xl text-keep">{money(changed ? t.kept : o.kept)}</b> {L("kept in", "থাকে,")} {changed ? t.hours : o.hours} {L("hours", "ঘণ্টায়")}</p></div>
        <ul className="my-2 list-disc pl-5">{o.reasons.map((x) => <li key={x.en}>{T(x)}</li>)}</ul>
        {edit && <p className="mb-1 font-bold">{L("Press a shift to remove it.", "বাদ দিতে শিফটে চাপুন।")}{changed && <button type="button" className="ml-3 min-h-11 text-route underline" onClick={() => setShifts(o.shifts)}>{L("Put all back", "সব ফিরিয়ে আনুন")}</button>}</p>}
        <Week shifts={edit ? shifts : o.shifts} free={r.rec.intake.free} pick={edit ? (s) => setShifts(shifts.filter((x) => x !== s)) : undefined} />
        <Why o={o} />
        <details className="border-t border-line"><summary className="min-h-11 py-2 font-bold text-route underline">{L("Compare all ranked plans", "সব পরিকল্পনা তুলনা করুন")}</summary><ol className="divide-y divide-line">{r.rec.options.map((x, n) => <li key={x.id} className="flex flex-wrap justify-between gap-2 py-2"><span><b>{n + 1}. {T(x.name)}</b>{x.id === r.chosen && ` (${L("chosen", "বাছাই")})`}<br />{T(x.reasons[0])}</span><span className="num text-right">{L("match", "মিল")} {x.score}/100<br /><b>{money(x.kept)}</b></span></li>)}</ol></details>
      </div>}
      {!o && r.rec.cites.length > 0 && <div className="px-4 pt-3"><Cites ids={r.rec.cites} /></div>}
      {open ? <div className="sticky bottom-0 z-20 border-t-4 border-road bg-white p-3">
        {(no || edit || stopped) && <div className="mb-2"><Field label={stopped ? L("Your advice to the worker", "কর্মীকে আপনার পরামর্শ") : no ? L("Why not? The worker will read this.", "কেন নয়? কর্মী এটি পড়বেন।") : L("Note to the worker (optional)", "কর্মীকে নোট (ঐচ্ছিক)")} error={err}>{(id, d) => <input id={id} aria-describedby={d} aria-invalid={!!err} className={inputCls} value={note} maxLength={300} onChange={(e) => { setNote(e.target.value); setErr(""); }} placeholder={stopped ? L("Please wait for your own account. Come and see me on Monday.", "নিজের অ্যাকাউন্টের জন্য অপেক্ষা করুন। সোমবার দেখা করুন।") : ""} />}</Field></div>}
        <div className="flex flex-wrap items-center gap-2">{stopped ? <><Btn onClick={() => act("rejected")}>{L("Send advice and close", "পরামর্শ পাঠিয়ে বন্ধ করুন")}</Btn><p className="flex-1 text-base text-mute">{L("A stopped request cannot be approved.", "থামানো অনুরোধ অনুমোদন করা যায় না।")}</p></> : no ? <><Btn v="stop" onClick={() => act("rejected")}>{L("Send the no", "না পাঠান")}</Btn><Btn v="quiet" onClick={() => { setNo(false); setErr(""); }}>{L("Go back", "ফিরে যান")}</Btn></> : <><Btn v="keep" className="flex-1 sm:flex-none" onClick={() => act("approved")}>{changed ? L("Approve with changes", "বদলসহ অনুমোদন") : L("Approve", "অনুমোদন")}</Btn><Btn v="line" aria-pressed={edit} onClick={() => { setEdit(!edit); setShifts(o?.shifts ?? []); }}>{edit ? L("Stop editing", "বদল বন্ধ") : L("Edit", "বদলান")}</Btn><Btn v="stop" onClick={() => { setNo(true); setEdit(false); }}>{L("Say no", "না বলুন")}</Btn></>}</div>
        {!no && !edit && !stopped && <Err>{err}</Err>}
      </div> : <p className="border-t border-line p-4">{ap ? <><b>{ap.by}</b> {L("decided on", "সিদ্ধান্ত দিয়েছেন")} {new Date(ap.at).toLocaleString()}. {ap.note}</> : L("No decision is needed now.", "এখন কোনো সিদ্ধান্ত লাগবে না।")}</p>}
    </article>
  );
}
function Records() {
  const { L, T } = useStore(); const [q, setQ] = useState(""), [p, setP] = useState("all"), [b, setB] = useState("all");
  const slots = SLOTS.filter((s) => (p === "all" || s.platform === p) && (b === "all" || s.block === b) && `${s.id} ${s.platform} ${s.zone} ${s.block}`.toLowerCase().includes(q.toLowerCase())).map((s) => ({ s, r: realHour({ gross: s.gross, miles: s.mph, hours: 1, vehicle: s.vehicles.includes("car") ? "car" : "ebike" }) })).sort((x, y) => y.r.perHour - x.r.perHour);
  const ks = KNOWLEDGE.filter((k) => p === "all" && b === "all" && `${k.id} ${k.title.en} ${k.title.bn} ${k.body.en} ${k.topic}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div><div className="flex flex-wrap gap-3"><div className="min-w-52 flex-1"><label className="sr-only" htmlFor="sq">{L("Search all records", "সব তথ্য খুঁজুন")}</label><input id="sq" className={inputCls} placeholder={L("Search place, app, tax, visa...", "জায়গা, অ্যাপ, কর, ভিসা খুঁজুন...")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <label><span className="sr-only">{L("App", "অ্যাপ")}</span><select className={inputCls} value={p} onChange={(e) => setP(e.target.value)}><option value="all">{L("All apps", "সব অ্যাপ")}</option>{PLATFORMS.map((x) => <option key={x}>{x}</option>)}</select></label><label><span className="sr-only">{L("Time", "সময়")}</span><select className={inputCls} value={b} onChange={(e) => setB(e.target.value)}><option value="all">{L("All times", "সব সময়")}</option>{Object.entries(BLOCKS).map(([k, x]) => <option key={k} value={k}>{T(x)}</option>)}</select></label></div>
      {!slots.length && !ks.length && <p className="mt-4">{L("No record matches. Try a shorter word.", "মিল নেই। ছোট শব্দ দিয়ে দেখুন।")}</p>}
      {slots.length > 0 && <><h2 className="mt-6 text-xl">{L("Sample pay records", "নমুনা আয়ের তথ্য")} ({slots.length})</h2><p className="text-mute">{L("Made-up figures. Best kept money first.", "কাল্পনিক সংখ্যা। যেখানে বেশি থাকে, সেটি আগে।")}</p><ul className="mt-2 grid gap-x-8 md:grid-cols-2">{slots.map(({ s, r }) => <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line py-2"><span><b>{s.id} {s.platform}</b>, {s.zone}<br /><span className="text-mute">{T(BLOCKS[s.block])}, {s.days.length === 7 ? L("every day", "প্রতিদিন") : s.days.map((d) => T(DAYS[d])).join(" ")}</span></span><span className="num text-right"><b className="text-lg text-keep">{money(r.perHour, 2)}</b><br /><span className="text-base text-mute">{L("app", "অ্যাপ")} {money(s.gross)}</span></span></li>)}</ul></>}
      {ks.length > 0 && <><h2 className="mt-8 text-xl">{L("Rules and facts", "নিয়ম ও তথ্য")} ({ks.length})</h2><dl className="mt-2 grid gap-x-8 md:grid-cols-2">{ks.map((k) => <div key={k.id} className="border-b border-line py-3"><dt className="font-bold">{k.id} {T(k.title)}</dt><dd>{T(k.body)}<br /><span className="text-base text-mute">{k.url ? <a href={k.url} target="_blank" rel="noreferrer" className="text-route underline">{k.source}</a> : k.source}</span></dd></div>)}</dl></>}
    </div>
  );
}
function People() {
  const { db, L, T } = useStore();
  return <div><p className="text-mute">{L("Made-up people. A real coach would see only workers who asked for help.", "কাল্পনিক মানুষ। আসল কোচ শুধু যারা সাহায্য চেয়েছেন তাদের দেখবেন।")}</p><ul className="mt-3 divide-y divide-line">{db.users.map((u) => { const es = db.earnings.filter((e) => e.userId === u.id), h = es.reduce((a, e) => a + e.hours, 0), r = h ? realHour({ gross: es.reduce((a, e) => a + e.gross, 0), miles: es.reduce((a, e) => a + e.miles, 0), hours: h, vehicle: u.vehicle }) : null; return <li key={u.id} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto]"><span><b>{u.name}</b> <span className="text-mute">{u.role === "coach" ? L("Coach", "কোচ") : L("Worker", "কর্মী")}</span><br />{T(u.note)}{db.goals.filter((x) => x.userId === u.id).map((x) => <b key={x.pathId} className="block text-route">{L("Wants to become:", "হতে চান:")} {T(PATHS.find((p) => p.id === x.pathId)!.name)}</b>)}{db.drafts.filter((d) => d.userId === u.id && d.kind === "coach" && d.status === "sent").map((d) => <span key={d.id} className="mt-1 block whitespace-pre-line border-l-4 border-road pl-3">{d.body}</span>)}</span>{u.role === "worker" && <span className="sm:text-right">{T(VEHICLES[u.vehicle])}, {u.hours} {L("hours", "ঘণ্টা")}, {L("goal", "লক্ষ্য")} {money(u.target)}<br /><b className="text-keep">{r ? `${money(r.perHour, 2)} ${L("kept an hour", "প্রতি ঘণ্টায় থাকে")}` : L("No earnings logged", "আয় লেখা হয়নি")}</b>, {db.requests.filter((x) => x.userId === u.id).length} {L("requests", "অনুরোধ")}</span>}</li>; })}</ul></div>;
}
function Rules() {
  const { db, L } = useStore();
  const G: [string, string, [string, string][]][] = [
    ["Listener", "শ্রোতা", [["Reads only what the person wrote. Missing details stay marked as missing.", "শুধু লেখা কথা পড়ে। যা নেই, তা নেই বলে।"], ["The live AI may help here. Its answer must fit a fixed form or it is thrown away.", "এখানে লাইভ AI সাহায্য করতে পারে। উত্তর নির্দিষ্ট ছকে না মিললে বাদ।"]]],
    ["Librarian", "তথ্যকর্মী", [["May only use records on this desk. Every plan lists the record numbers.", "শুধু এই ডেস্কের তথ্য ব্যবহার করে। প্রতিটি পরিকল্পনায় নম্বর থাকে।"]]],
    ["Planner", "পরিকল্পক", [["Normal weights: money goal 35%, kept per hour 25%, rest 15%, fits hours 15%, sure figures 10%.", "সাধারণ ওজন: টাকার লক্ষ্য ৩৫%, ঘণ্টায় হাতে থাকা ২৫%, বিশ্রাম ১৫%, সময় মেলা ১৫%, নিশ্চয়তা ১০%।"], ["If the worker says they are tired, rest counts 40%.", "কর্মী ক্লান্ত বললে বিশ্রামের ওজন ৪০%।"], ["Past choices add at most 6 points and never hide a plan.", "আগের পছন্দ সর্বোচ্চ ৬ পয়েন্ট যোগ করে, কিছু লুকায় না।"], ["Two shifts a day at most. No morning shift after a late night.", "দিনে সর্বোচ্চ দুই শিফট। গভীর রাতের পর সকালে শিফট নয়।"]]],
    ["Safety Guard", "নিরাপত্তা প্রহরী", [["Stops: rented accounts, visas that limit work, sleepy driving, signs of self-harm.", "থামায়: ভাড়া অ্যাকাউন্ট, সীমিত ভিসা, ঘুম নিয়ে চালানো, আত্মহানির ইঙ্গিত।"], ["Warns: more than 60 hours, unknown city, private numbers, orders aimed at the AI.", "সতর্ক করে: ৬০ ঘণ্টার বেশি, অজানা শহর, ব্যক্তিগত নম্বর, AI-কে আদেশ।"], ["Runs before the live AI and again after ranking. Nobody can approve a stopped request.", "লাইভ AI-এর আগে ও পরে চলে। থামানো অনুরোধ কেউ অনুমোদন করতে পারে না।"]]],
  ];
  return <div className="max-w-3xl"><p>{L("These rules are fixed in the program, so every ranking can be explained.", "এই নিয়ম প্রোগ্রামে স্থির, তাই প্রতিটি ফল ব্যাখ্যা করা যায়।")} {L("Live AI is", "লাইভ AI")} <b>{db.aiOn ? L("on", "চালু") : L("off", "বন্ধ")}</b>.</p><ol className="mt-4 border-l-4 border-road pl-5">{G.map(([e, b, rs], i) => <li key={e} className="mb-6"><h2 className="text-xl">{i + 1}. {L(e, b)}</h2><ul className="mt-1 list-disc space-y-1 pl-5">{rs.map(([x, y]) => <li key={x}>{L(x, y)}</li>)}</ul></li>)}</ol></div>;
}
function Numbers() {
  const { db, L, T } = useStore(); const rq = db.requests, yes = db.approvals.filter((a) => a.decision !== "rejected").length, all = db.approvals.length;
  const planned = rq.filter((r) => ["approved", "accepted", "done"].includes(r.status)).map((r) => r.rec.options.find((o) => o.id === r.chosen)).filter((o) => !!o), avg = planned.length ? planned.reduce((a, o) => a + o.realHour, 0) / planned.length : 0;
  const counts = (Object.keys(STATUS) as RequestStatus[]).map((s) => [s, rq.filter((r) => r.status === s).length] as const), max = Math.max(1, ...counts.map((c) => c[1]));
  const styles = ["most", "calm", "drive", "step"].map((s) => { const o = rq.flatMap((r) => r.rec.options.filter((x) => x.id === r.chosen && x.style === s)); return [o[0]?.name, o.length] as const; }).filter((x) => x[1]);
  return (
    <div className="space-y-8"><p className="max-w-3xl text-xl">{L(`Coaches said yes to ${yes} of ${all} decided plans. Those plans keep ${money(avg, 2)} an hour on average. ${rq.filter((r) => r.status === "blocked").length} request needs a person now.`, `${all}টি সিদ্ধান্তের মধ্যে ${yes}টিতে কোচ হ্যাঁ বলেছেন। গড়ে ঘণ্টায় ${money(avg, 2)} হাতে থাকে। ${rq.filter((r) => r.status === "blocked").length}টি অনুরোধে এখন মানুষ দরকার।`)}</p>
      <div className="grid gap-10 md:grid-cols-2"><section><h2 className="mb-3 text-xl">{L("What each app leaves, all workers", "কোন অ্যাপে কত থাকে, সব কর্মী")}</h2><AppBars es={db.earnings} vehicle="car" /><p className="text-base text-mute">{L("Uses gas car costs for everyone.", "সবার জন্য পেট্রল গাড়ির খরচ ধরা।")}</p></section>
        <section><h2 className="mb-3 text-xl">{L("Where requests are now", "অনুরোধ এখন কোথায়")}</h2><ul className="space-y-1.5">{counts.map(([s, n]) => <li key={s} className="grid grid-cols-[9.5rem_1fr_2rem] items-center gap-2"><span>{T(STATUS[s])}</span><span className="h-5 bg-[#dde5e9]"><span className="block h-5 bg-route" style={{ width: `${(n / max) * 100}%` }} /></span><b className="num">{n}</b></li>)}</ul><h3 className="mt-6">{L("Plans people choose", "মানুষ যে পরিকল্পনা নেন")}</h3><p>{styles.map(([n, c]) => `${T(n!)}: ${c}`).join(", ")}</p></section></div>
      <Btn v="line" onClick={() => download("realhour-requests.csv", toCsv(rq.map((r) => ({ id: r.id, status: r.status, created: r.createdAt, plan: r.rec.options.find((o) => o.id === r.chosen)?.name.en ?? "", hours: r.rec.options.find((o) => o.id === r.chosen)?.hours ?? "", kept: r.rec.options.find((o) => o.id === r.chosen)?.kept ?? "", text: r.text }))), "text/csv")}>{L("Export as CSV", "CSV এক্সপোর্ট")}</Btn></div>
  );
}
