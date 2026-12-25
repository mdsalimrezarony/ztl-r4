"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BLOCKS, DAYS, PLATFORMS, VEHICLES } from "@/lib/data";
import { MAX_TEXT, money, plan, postCheck, realHour, resolve, sameSituation } from "@/lib/engine";
import { explain, runAgents } from "@/lib/agents";
import { log, me, prefsOf, sendPlan, workerMove } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { AgentStep, Recommendation, Vehicle } from "@/lib/types";
import { ReadAloud } from "./extras";
import { Btn, Err, Field, LinkBtn, Source, Status, Totem, Week, Why, inputCls } from "./ui";

export const EXAMPLES = [
  { en: "I have a car and 30 hours in Queens. Mornings and evenings are best, no late nights. Keep Friday prayer free. I need $700.", bn: "আমার গাড়ি আছে, কুইন্সে সপ্তাহে ৩০ ঘণ্টা কাজ করতে পারি। সকাল ও সন্ধ্যা ভালো। গভীর রাতে কাজ করতে চাই না। জুমার সময় ফাঁকা চাই। ৭০০ ডলার দরকার।", tEn: "Car, 30 hours", tBn: "গাড়ি, ৩০ ঘণ্টা" },
  { en: "My wife has an e-bike and 15 hours. Only DoorDash, evenings, in Astoria. She wants $300.", bn: "আমার স্ত্রী ই-বাইকে ১৫ ঘণ্টা কাজ করবেন। শুধু DoorDash, সন্ধ্যায়, অ্যাস্টোরিয়ায়। ৩০০ ডলার চান।", tEn: "My wife, e-bike", tBn: "স্ত্রী, ই-বাইক" },
  { en: "I drive a hybrid 40 hours in Queens and I am tired. I want to learn for a better job. $850.", bn: "আমি কুইন্সে হাইব্রিড গাড়ি ৪০ ঘণ্টা চালাই, ক্লান্ত। ভালো চাকরির জন্য প্রশিক্ষণ নিতে চাই। ৮৫০ ডলার দরকার।", tEn: "Tired, want better work", tBn: "ক্লান্ত, ভালো কাজ চাই" },
  { en: "amar gari ache, shoptahe 25 ghonta kaj korte parbo. shokal bhalo, raate parbo na. 550 dollar lagbe", bn: "amar gari ache, shoptahe 25 ghonta kaj korte parbo. shokal bhalo, raate parbo na. 550 dollar lagbe", tEn: "Amar gari ache...", tBn: "Amar gari ache..." },
];
const BN_WHO: Record<string, string> = { wife: "স্ত্রী", husband: "স্বামী", brother: "ভাই", sister: "বোন", father: "বাবা", mother: "মা", friend: "বন্ধু", son: "ছেলে", daughter: "মেয়ে", cousin: "আত্মীয়" };
type Speech = { lang: string; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void };

export function OwnSituation({ done }: { done: () => void }) {
  const { L, T, run } = useStore();
  const [v, setV] = useState<Vehicle | "">(""), [h, setH] = useState(""), [t, setT] = useState(""), [e, setE] = useState<Record<string, string>>({});
  const save = () => {
    const hn = Number(h), tn = Number(t), er: Record<string, string> = {};
    if (!v) er.v = L("Choose what you use.", "কী ব্যবহার করেন বেছে নিন।");
    if (!(hn >= 2 && hn <= 80)) er.h = L("Write a number from 2 to 80.", "২ থেকে ৮০-র মধ্যে লিখুন।");
    if (!(tn >= 20 && tn <= 5000)) er.t = L("Write an amount from 20 to 5000.", "২০ থেকে ৫০০০-এর মধ্যে লিখুন।");
    setE(er); if (Object.keys(er).length) return;
    run((db) => { const id = "u-own" + Date.now().toString(36); return { db: log({ ...db, userId: id, draftText: "", users: [{ id, name: L("You", "আপনি"), role: "worker", vehicle: v as Vehicle, hours: hn, target: tn, own: true, note: { en: "Your own profile", bn: "আপনার নিজের প্রোফাইল" } }, ...db.users] }, "You", "worker", "Made own profile", id, "Wanted own numbers", "demo profile", `${v}, ${hn} h, $${tn}`) }; }, { en: "This board is yours now. It starts empty.", bn: "এই বোর্ড এখন আপনার। শুরুতে খালি।", undo: true });
    done();
  };
  return (
    <div className="rise rounded-lg border-2 border-asphalt bg-white p-4">
      <h2 className="text-xl">{L("Three short questions", "তিনটি ছোট প্রশ্ন")}</h2>
      <p className="mb-4 text-mute">{L("No name, no ID, no immigration status.", "নাম, আইডি বা অভিবাসন স্ট্যাটাস লাগবে না।")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={L("1. What do you use?", "১. কী ব্যবহার করেন?")} error={e.v}>{(id, d) => <select id={id} aria-describedby={d} className={inputCls} value={v} onChange={(x) => setV(x.target.value as Vehicle)}><option value="">{L("Choose", "বেছে নিন")}</option>{(Object.keys(VEHICLES) as Vehicle[]).map((k) => <option key={k} value={k}>{T(VEHICLES[k])}</option>)}</select>}</Field>
        <Field label={L("2. Hours a week?", "২. সপ্তাহে কত ঘণ্টা?")} error={e.h}>{(id, d) => <input id={id} aria-describedby={d} inputMode="numeric" className={inputCls} value={h} onChange={(x) => setH(x.target.value)} />}</Field>
        <Field label={L("3. Money to keep a week ($)?", "৩. সপ্তাহে কত ডলার হাতে চান?")} error={e.t}>{(id, d) => <input id={id} aria-describedby={d} inputMode="numeric" className={inputCls} value={t} onChange={(x) => setT(x.target.value)} />}</Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><Btn onClick={save}>{L("Start my board", "আমার বোর্ড শুরু করুন")}</Btn><Btn v="quiet" onClick={done}>{L("Cancel", "বাতিল")}</Btn></div>
    </div>
  );
}

export function Planner() {
  const { db, ready, L, T, run, set } = useStore();
  const q = useSearchParams(), user = me(db), prefs = prefsOf(db), mineLog = db.earnings.filter((e) => e.userId === user.id);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(0), [steps, setSteps] = useState<AgentStep[]>([]), [rec, setRec] = useState<Recommendation | null>(null), [ranFor, setRanFor] = useState("");
  const [chosen, setChosen] = useState(""), [sent, setSent] = useState<string | null>(null), [own, setOwn] = useState(false), [listening, setListening] = useState(false), [askedText, setAskedText] = useState("");
  const [mine, setMine] = useState(true), [sim, setSim] = useState<{ hours: number; target: number; vehicle: Vehicle; cents: number } | null>(null), [base, setBase] = useState("");
  const out = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), started = useRef(false);
  const text = db.draftText, setText = (s: string) => set((d) => ({ ...d, draftText: s }));
  const wantExample = q.get("example");
  useEffect(() => {
    if (!ready || started.current) return; started.current = true;
    const given = q.get("text");
    if (given) set((d) => ({ ...d, draftText: given.slice(0, MAX_TEXT) }));
    else if (wantExample) set((d) => ({ ...d, draftText: EXAMPLES[0][d.lang] }));
  }, [ready, wantExample, q, set]);

  const go = async () => {
    if (busy) return;
    if (!text.trim()) { setErr(L("Tell us what you need first, or press an example.", "আগে আপনার দরকার লিখুন, অথবা একটি উদাহরণ চাপুন।")); box.current?.focus(); return; }
    if (text.length > MAX_TEXT) { setErr(L(`Your text is ${text.length - MAX_TEXT} letters too long. Please shorten it. Nothing was lost.`, `লেখা ${text.length - MAX_TEXT} অক্ষর বেশি। একটু ছোট করুন। কিছু হারায়নি।`)); box.current?.focus(); return; }
    setErr(""); setRec(null); setSent(null); setSteps([]); setBusy(1);
    setTimeout(() => out.current?.scrollIntoView({ block: "start" }), 50);
    const r = await runAgents(text, user, prefs, db.aiOn, mineLog, (s, n) => { setSteps(s); setBusy(n + 1); });
    const n = resolve(r.intake, user); setMine(sameSituation(r.intake, user));
    setSim({ hours: n.hours, target: n.target ?? 0, vehicle: n.vehicle, cents: Math.round(VEHICLES[n.vehicle].perMile * 100) }); setBase(r.options[0]?.id ?? ""); setAskedText(text); setRanFor(user.id);
    setRec(r); setChosen(r.options[0]?.id ?? ""); setBusy(0);
    setTimeout(() => document.getElementById(r.options.length ? "best" : "answer")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 80);
    if (r.source === "model" && r.options.length > 1) { const e = await explain(r, db.lang); if (e) setRec((x) => (x && x.intake === r.intake ? { ...x, explain: e } : x)); }
  };
  const change = (p: Partial<NonNullable<typeof sim>>) => {
    if (!rec || !sim) return; const s = { ...sim, ...p }; if (p.vehicle) s.cents = Math.round(VEHICLES[p.vehicle].perMile * 100); setSim(s);
    const needs = { ...resolve(rec.intake, user), hours: s.hours, target: s.target || null, vehicle: s.vehicle };
    const options = plan({ intake: rec.intake, needs, prefs: mine ? prefs : null, log: mineLog, perMile: s.cents / 100 });
    const pre = rec.flags.filter((f) => ["private", "inject", "learned", "accident"].includes(f.code));
    setRec({ ...rec, options, explain: undefined, flags: [...pre, ...postCheck({ ...rec.intake, conflicts: [] }, needs, options)] });
    if (!options.some((o) => o.id === chosen)) setChosen(options[0]?.id ?? "");
  };
  const noTlc = () => {
    if (!rec || !sim) return;
    const intake = { ...rec.intake, notPlatforms: [...new Set([...rec.intake.notPlatforms, "Uber" as const, "Lyft" as const])], platforms: rec.intake.platforms.filter((p) => p !== "Uber" && p !== "Lyft") };
    const needs = { ...resolve(intake, user), hours: sim.hours, target: sim.target || null, vehicle: sim.vehicle }, options = plan({ intake, needs, prefs: mine ? prefs : null, log: mineLog, perMile: sim.cents / 100 });
    if (!options.length) { setErr(L("No plan fits without Uber and Lyft. Add another time of day and try again.", "Uber ও Lyft ছাড়া কোনো পরিকল্পনা মেলেনি। আরেকটি সময় যোগ করে আবার চেষ্টা করুন।")); return; }
    setErr(""); setRec({ ...rec, intake, options, explain: undefined, flags: [...rec.flags.filter((f) => !["tlc", "short"].includes(f.code)), ...postCheck({ ...intake, conflicts: [] }, needs, options).filter((f) => f.code === "short")] }); setChosen(options[0].id); setBase(options[0].id);
  };
  const speak = () => {
    const w = window as unknown as Record<string, new () => Speech>; const S = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!S) { setErr(L("This browser cannot listen. Please type instead.", "এই ব্রাউজার শুনতে পারে না। দয়া করে লিখুন।")); return; }
    const r = new S(); r.lang = db.lang === "bn" ? "bn-BD" : "en-US"; r.onresult = (e) => { const said = e.results[0][0].transcript; set((d) => ({ ...d, draftText: (d.draftText + " " + said).trim() })); }; r.onend = () => setListening(false);
    r.onerror = () => { setListening(false); setErr(L("We could not hear you. Allow the microphone, or type instead.", "শুনতে পারিনি। মাইক্রোফোন চালু করুন, অথবা লিখুন।")); };
    setListening(true); r.start();
  };
  const send = () => { if (!rec) return; const r = run((d) => sendPlan(d, askedText, rec, chosen)); if (r.error) setErr(T(r.error)); else { setErr(""); setSent(r.id!); setTimeout(() => out.current?.scrollIntoView({ block: "start" }), 50); } };

  const stop = rec?.flags.find((f) => f.level === "block"), pick = rec?.options.find((o) => o.id === chosen), needs = rec && resolve(rec.intake, ranFor === user.id ? user : null);
  const waiting = db.requests.find((r) => r.userId === user.id && r.status === "approved");
  const sentReq = db.requests.find((r) => r.id === sent);
  const from = { text: L("from your words", "আপনার কথা থেকে"), profile: L("from the profile", "প্রোফাইল থেকে"), guess: L("our guess", "আমাদের অনুমান") };
  return (
    <div className={rec && !sent && (pick || stop) ? "pb-28" : ""}>
      {waiting && !sent && !rec && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-keepbg p-3"><p><b>{L("Your coach approved a plan.", "কোচ একটি পরিকল্পনা অনুমোদন করেছেন।")}</b> {waiting.coachNote}</p><Btn v="keep" onClick={() => run((d) => workerMove(d, waiting.id, "accepted"), { en: "Added to your calendar.", bn: "ক্যালেন্ডারে যোগ হয়েছে।", undo: true, href: "/app?tab=calendar" })}>{L("Add to my calendar", "ক্যালেন্ডারে যোগ করুন")}</Btn></div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <label htmlFor="need" className="block text-xl font-bold">{L("What do you need this week?", "এই সপ্তাহে আপনার কী দরকার?")}</label>
          <p id="need-h" className="mb-2 text-mute">{L("Say your hours, your car or bike, good times, and how much money.", "কত ঘণ্টা, কী বাহন, কোন সময় ভালো আর কত টাকা দরকার বলুন।")}</p>
          <textarea ref={box} id="need" aria-describedby="need-h need-e" aria-invalid={!!err} rows={3} value={text} onChange={(e) => { setText(e.target.value); if (err) setErr(""); }} className={inputCls + " text-lg"} placeholder={L("Example: 20 hours, e-bike, evenings, $350", "যেমন: ২০ ঘণ্টা, ই-বাইক, সন্ধ্যায়, ৩৫০ ডলার")} />
          {text.length > 1000 && <p className={`num text-right ${text.length > MAX_TEXT ? "font-bold text-brake" : "text-mute"}`}>{text.length} / {MAX_TEXT}</p>}
          <Err id="need-e">{!rec && err}</Err>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Btn onClick={go} disabled={!!busy || !ready} className="flex-1 text-lg sm:flex-none">{busy ? L("Working...", "কাজ চলছে...") : L("Make my plan", "পরিকল্পনা বানান")}</Btn>
            <Btn v="line" onClick={speak} disabled={listening} aria-label={L("Speak instead of typing", "না লিখে বলুন")}><svg width="18" height="22" viewBox="0 0 18 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><rect x="5" y="1" width="8" height="13" rx="4" fill="currentColor" /><path d="M1 11a8 8 0 0 0 16 0M9 19v4" /></svg>{listening ? L("Listening", "শুনছি") : L("Speak", "বলুন")}</Btn>
          </div>
          <div className="noscroll -mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4"><span className="whitespace-nowrap text-mute">{L("Examples:", "উদাহরণ:")}</span>{EXAMPLES.map((x) => <button key={x.tEn} type="button" onClick={() => { setText(x[db.lang]); setErr(""); }} className="min-h-11 whitespace-nowrap rounded-full border-2 border-line bg-white px-4 font-semibold hover:border-asphalt">{L(x.tEn, x.tBn)}</button>)}</div>
        </div>
        <aside className="space-y-3 border-l-4 border-road pl-4 text-base">
          <p>{db.aiOn ? L("Your text goes to Google's Gemini AI. Google may use it to improve its products. Do not write your real name, ID or address.", "আপনার লেখা Google-এর Gemini AI-তে যায়। Google এটি পণ্য উন্নয়নে ব্যবহার করতে পারে। আসল নাম, আইডি বা ঠিকানা লিখবেন না।") : L("Backup rules only. Your text stays in this browser.", "শুধু ব্যাকআপ নিয়ম। লেখা এই ব্রাউজারেই থাকে।")}</p>
          <label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="h-6 w-6 accent-[#17212b]" checked={!db.aiOn} onChange={(e) => { const off = e.target.checked; run((d) => ({ db: log({ ...d, aiOn: !off }, user.name, "worker", off ? "Turned live AI off" : "Turned live AI on", "settings", "Worker's own choice", off ? "on" : "off", off ? "off" : "on") })); }} />{L("Use backup rules only", "শুধু ব্যাকআপ নিয়ম ব্যবহার করুন")}</label>
          <p><b>{L("Planning for", "যার জন্য")}: {user.name}</b><br />{T(VEHICLES[user.vehicle])}, {user.hours} {L("hours", "ঘণ্টা")}, {money(user.target)}</p>
          {user.own ? <button type="button" className="block min-h-11 font-bold text-route underline" onClick={() => { set((d) => ({ ...d, userId: d.users.find((u) => u.id === "u1") ? "u1" : d.userId })); setRec(null); }}>{L("Back to the demo worker", "ডেমো কর্মীতে ফিরুন")}</button> : null}
          {!own && <button type="button" className="min-h-11 text-left font-bold text-route underline" onClick={() => setOwn(true)}>{L("Use my own situation", "আমার নিজের অবস্থা দিন")}</button>}
        </aside>
      </div>
      {own && <div className="mt-4"><OwnSituation done={() => { setOwn(false); setRec(null); setSent(null); }} /></div>}

      <div ref={out} className="scroll-mt-32">
        {(busy > 0 || rec) && !sent && (
          <ol className="mt-6 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4" aria-label={L("What the helpers did", "সহায়করা যা করেছে")} aria-live="polite">
            {(["Listener", "Librarian", "Planner", "Safety Guard"] as const).map((a, n) => { const s = steps[n]; const nm = [L("Listener", "শ্রোতা"), L("Librarian", "তথ্যকর্মী"), L("Planner", "পরিকল্পক"), L("Safety Guard", "নিরাপত্তা প্রহরী")][n]; return (
              <li key={a}><div className={s ? "h-1 bg-keep" : "roadline"} style={s && !s.ok ? { background: "#b3261e" } : undefined} /><p className="mt-1 font-bold">{n + 1}. {nm}</p><p className="text-base leading-tight text-mute">{s ? T(s.out) : [L("Reads your words", "আপনার কথা পড়ে"), L("Finds records", "তথ্য খোঁজে"), L("Ranks plans", "পরিকল্পনা সাজায়"), L("Checks risks", "ঝুঁকি দেখে")][n]}</p></li>); })}
          </ol>
        )}
        {sent && sentReq && (
          <div className="rise mt-6 rounded-xl bg-asphalt p-5 text-white sm:p-8 on-dark">
            <h2>{sentReq.status === "blocked" ? L("Your coach will help you", "কোচ আপনাকে সাহায্য করবেন") : L("Sent. Your coach has it.", "পাঠানো হয়েছে। কোচের কাছে আছে।")}</h2>
            <p className="mt-2 max-w-xl text-lg">{L("Nothing is final until a person checks it. We will tell you here when that happens.", "মানুষ না দেখা পর্যন্ত কিছুই চূড়ান্ত নয়। দেখা হলে এখানেই জানাব।")}</p>
            <ol className="my-5 grid max-w-xl grid-cols-3 gap-2 text-base">{[L("1. You sent it", "১. আপনি পাঠিয়েছেন"), L("2. Coach checks", "২. কোচ দেখবেন"), L("3. You accept", "৩. আপনি নেবেন")].map((x, i) => <li key={x}><div className={i === 0 ? "h-1 bg-road" : "roadline opacity-60"} />{x}</li>)}</ol>
            <p className="mb-3 text-base">{L("This is a demo, so you can play the coach too:", "এটি ডেমো, তাই আপনি কোচও হতে পারেন:")}</p>
            <div className="flex flex-wrap gap-2"><LinkBtn href={`/admin?open=${sent}`}>{L("Open it as the coach", "কোচ হিসেবে খুলুন")}</LinkBtn><Btn v="line" onClick={() => { run((d) => workerMove(d, sent, "cancelled"), { en: "Cancelled. Your coach was told.", bn: "বাতিল হয়েছে। কোচকে জানানো হয়েছে।" }); setSent(null); }} disabled={sentReq.status === "blocked"}>{L("Take it back", "ফিরিয়ে নিন")}</Btn></div>
          </div>
        )}
        {rec && !sent && (
          <div id="answer" className="rise mt-6 scroll-mt-32 space-y-6">
            <div className="flex flex-wrap items-center gap-2"><Source s={rec.source} />{rec.fellBack && <span role="status">{T(rec.fellBack)}</span>}</div>
            {rec.flags.filter((f) => f.level !== "info" || !pick).map((f) => <div key={f.code + f.text.en} role={f.level === "block" ? "alert" : undefined} className={`border-l-8 p-4 ${f.level === "block" ? "border-brake bg-brakebg text-lg" : f.level === "warn" ? "border-road bg-warnbg" : "border-route bg-routebg"}`}><p><b>{f.level === "block" ? L("We stopped here to keep you safe. ", "আপনার নিরাপত্তার জন্য থামিয়েছি। ") : ""}</b>{T(f.text)}{f.cite ? ` (${f.cite})` : ""}</p></div>)}
            {!stop && rec.intake.understood && needs && (
              <details className="border-y border-line py-1"><summary className="min-h-11 py-2"><b>{L("We understood", "আমরা বুঝেছি")}:</b> {rec.intake.person ? L(`plan for ${rec.intake.person}, `, `${BN_WHO[rec.intake.person.toLowerCase()] ?? rec.intake.person}-এর জন্য, `) : ""}{T(VEHICLES[sim!.vehicle])}, {sim!.hours} {L("hours", "ঘণ্টা")}{sim!.target ? `, ${money(sim!.target)}` : ""}</summary>
                <ul className="grid gap-x-6 gap-y-1 pb-3 sm:grid-cols-2">
                  <li><b>{L("Hours", "ঘণ্টা")}:</b> {needs.hours} ({from[needs.from.hours]})</li>
                  <li><b>{L("Money goal", "টাকার লক্ষ্য")}:</b> {needs.target ? `${money(needs.target)} (${from[needs.from.target]})` : L("Not said", "বলা হয়নি")}</li>
                  <li><b>{L("Vehicle", "বাহন")}:</b> {T(VEHICLES[needs.vehicle])} ({from[needs.from.vehicle]})</li>
                  <li><b>{L("Good times", "ভালো সময়")}:</b> {rec.intake.blocks.map((b) => T(BLOCKS[b])).join(", ") || L("Any", "যেকোনো")}</li>
                  <li><b>{L("Not wanted", "চাই না")}:</b> {[...rec.intake.avoid.map((b) => T(BLOCKS[b])), ...rec.intake.daysOff.map((d) => T(DAYS[d])), ...rec.intake.notPlatforms, ...rec.intake.free.map(() => L("Friday prayer time", "জুমার সময়"))].join(", ") || L("Nothing", "কিছু না")}</li>
                  <li><b>{L("Days", "দিন")}:</b> {rec.intake.days.map((d) => T(DAYS[d])).join(", ") || L("Any", "যেকোনো")}</li>
                  <li><b>{L("Place", "জায়গা")}:</b> {rec.intake.city ?? L("Not said, we used Queens samples", "বলা হয়নি, কুইন্সের নমুনা ধরেছি")}</li>
                  <li><b>{L("Apps", "অ্যাপ")}:</b> {rec.intake.platforms.join(", ") || PLATFORMS.length + L(" apps checked", "টি অ্যাপ দেখা হয়েছে")}</li>
                </ul><p className="pb-3 text-mute">{L("Something wrong? Change your words above and make the plan again.", "ভুল আছে? ওপরে লেখা বদলে আবার পরিকল্পনা বানান।")}</p></details>
            )}
            {pick && (
              <>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                  <fieldset id="best" className="min-w-0 scroll-mt-28"><legend className="mb-3 text-2xl font-bold">{L("Your best weeks, ranked", "আপনার সেরা সপ্তাহ, ক্রমানুসারে")}</legend>
                    {rec.flags.some((f) => f.code === "tlc") && <div className="mb-3 flex flex-wrap items-center gap-x-3 bg-routebg px-3 py-1"><p className="flex-1 basis-64">{L("Uber and Lyft need a TLC licence in New York City (K09).", "নিউ ইয়র্ক সিটিতে Uber ও Lyft-এ TLC লাইসেন্স লাগে (K09)।")}</p><button type="button" className="min-h-11 text-left font-bold text-route underline" onClick={noTlc}>{L("I have no TLC licence", "আমার TLC লাইসেন্স নেই")}</button></div>}
                    {rec.explain && <p className="mb-3 border-l-4 border-route pl-3 text-lg">{rec.explain} <span className="text-sm text-mute">(Live AI model)</span></p>}
                    <div className="space-y-3">{rec.options.map((o, n) => { const on = o.id === chosen; return (
                      <div key={o.id} className={`rounded-lg border-2 bg-white ${on ? "border-asphalt" : "border-line"}`}>
                        <label className="flex cursor-pointer items-start gap-3 p-4"><input type="radio" name="plan" checked={on} onChange={() => setChosen(o.id)} className="mt-1.5 h-6 w-6 shrink-0 accent-[#17212b]" />
                          <span className="flex-1"><span className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-xl font-bold">{n + 1}. {T(o.name)}</span><span className="digits text-3xl text-keep">{money(o.kept)}</span></span>
                            <span className="flex flex-wrap justify-between gap-x-4 text-mute"><span>{o.hours} {L("hours", "ঘণ্টা")}, {money(o.realHour, 2)} {L("kept an hour", "প্রতি ঘণ্টায় থাকে")}</span><span>{L("match", "মিল")} {o.score}/100</span></span>
                            <span className="mt-1 block">{T(o.reasons[0])} {T(o.reasons[2])}</span>
                            {o.memory && <span className="mt-1 block text-route">{T(o.memory)}</span>}</span></label>
                        {on && <div className="px-4 pb-3"><Week shifts={o.shifts} free={rec.intake.free} /><p className="my-2">{T(o.reasons[1])}</p><ReadAloud text={`${T(o.name)}. ${o.reasons.map(T).join(" ")}`} /><Why o={o} /></div>}
                      </div>); })}</div>
                  </fieldset>
                  <div className="space-y-6">
                    <Totem small title={L("This plan, per hour", "এই পরিকল্পনা, প্রতি ঘণ্টায়")} r={{ ...realHour({ gross: pick.gross, miles: pick.miles, hours: pick.hours, vehicle: sim!.vehicle, perMile: sim!.cents / 100, reserve: mine ? prefs.reserve : 0.05 }) }} />
                    <div className="rounded-lg bg-[#e3eaed] p-4"><h3>{L("What if things change?", "কিছু বদলালে কী হবে?")}</h3>
                      <div className="mt-2 space-y-3">
                        <Field label={`${L("Hours", "ঘণ্টা")}: ${sim!.hours}`}>{(id) => <input id={id} type="range" min={4} max={60} step={1} value={sim!.hours} onChange={(e) => change({ hours: +e.target.value })} className="h-11 w-full accent-[#17212b]" />}</Field>
                        <Field label={`${L("Money goal", "টাকার লক্ষ্য")}: ${sim!.target ? money(sim!.target) : L("none", "নেই")}`}>{(id) => <input id={id} type="range" min={0} max={1500} step={25} value={sim!.target} onChange={(e) => change({ target: +e.target.value })} className="h-11 w-full accent-[#17212b]" />}</Field>
                        <Field label={`${L("Cost per mile", "প্রতি মাইলে খরচ")}: ${sim!.cents}¢`}>{(id) => <input id={id} type="range" min={0} max={90} step={1} value={sim!.cents} onChange={(e) => change({ cents: +e.target.value })} className="h-11 w-full accent-[#17212b]" />}</Field>
                        <Field label={L("Vehicle", "বাহন")}>{(id) => <select id={id} className={inputCls} value={sim!.vehicle} onChange={(e) => change({ vehicle: e.target.value as Vehicle })}>{(Object.keys(VEHICLES) as Vehicle[]).map((k) => <option key={k} value={k}>{T(VEHICLES[k])}</option>)}</select>}</Field>
                      </div>
                      <p aria-live="polite" className="mt-3 font-bold">{rec.options[0].id === base ? L(`"${rec.options[0].name.en}" is still first.`, `"${rec.options[0].name.bn}" এখনো প্রথম।`) : L(`The best plan changed to "${rec.options[0].name.en}".`, `সেরা পরিকল্পনা বদলে "${rec.options[0].name.bn}" হয়েছে।`)}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
            {rec.flags.filter((f) => f.level === "info" && f.code !== "tlc" && !!pick).map((f) => <div key={f.code + f.text.en} role={f.level === "block" ? "alert" : undefined} className={`border-l-8 p-4 ${f.level === "block" ? "border-brake bg-brakebg text-lg" : f.level === "warn" ? "border-road bg-warnbg" : "border-route bg-routebg"}`}><p><b>{f.level === "block" ? L("We stopped here to keep you safe. ", "আপনার নিরাপত্তার জন্য থামিয়েছি। ") : ""}</b>{T(f.text)}{f.cite ? ` (${f.cite})` : ""}</p></div>)}
            {(pick || stop) && (
              <div className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-road bg-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
                <p className="min-w-0 flex-1 leading-tight">{stop ? L("A person can help with this.", "এ বিষয়ে একজন মানুষ সাহায্য করতে পারেন।") : <><b>{T(pick!.name)}</b>, {money(pick!.kept)}<span className="hidden text-mute sm:inline"> {L("A person checks it before anything changes.", "কিছু বদলানোর আগে একজন মানুষ দেখবেন।")}</span></>}</p>
                <Btn onClick={send}>{stop ? L("Ask my coach for help", "কোচের সাহায্য চান") : L("Send to my coach", "কোচের কাছে পাঠান")}</Btn>
                {err && <div className="w-full"><Err>{err}</Err></div>}
              </div></div>
            )}
          </div>
        )}
      </div>
      {!rec && !busy && !sent && (
        <section className="mt-8"><h2 className="text-xl">{L("Your plans", "আপনার পরিকল্পনা")}</h2>
          {db.requests.filter((r) => r.userId === user.id).length === 0 ? <p className="mt-2 text-mute">{L("No plans yet. Write what you need above and press \"Make my plan\".", "এখনো পরিকল্পনা নেই। ওপরে দরকার লিখে \"পরিকল্পনা বানান\" চাপুন।")}</p> :
            <ul className="mt-2 divide-y divide-line border-y border-line">{db.requests.filter((r) => r.userId === user.id).slice(0, 5).map((r) => { const o = r.rec.options.find((x) => x.id === r.chosen); return <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 flex-1 basis-60"><b>{o ? T(o.name) : L("Help request", "সাহায্যের অনুরোধ")}</b> <span className="text-mute">{r.id}</span><br /><span className="line-clamp-1">{r.text}</span>{r.status === "rejected" && r.coachNote && <span className="block font-semibold">{L("Coach:", "কোচ:")} {r.coachNote}</span>}</span>{(r.status === "draft" || r.status === "rejected") && <Btn v="line" onClick={() => { setText(r.text); box.current?.focus(); }}>{r.status === "rejected" ? L("Change and try again", "বদলে আবার চেষ্টা") : L("Use this text", "এই লেখা নিন")}</Btn>}<Status s={r.status} /></li>; })}</ul>}
        </section>
      )}
    </div>
  );
}
