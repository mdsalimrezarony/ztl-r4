"use client";
import { useState } from "react";
import { realHour } from "@/lib/engine";
import { me, toCsv } from "@/lib/logic";
import { useStore } from "@/lib/store";
import { Btn, download } from "./ui";
export function DataPanel() {
  const { db, L, reset, wipe } = useStore(); const [ask, setAsk] = useState(false); const u = me(db);
  const rows = [...db.earnings.filter((e) => e.userId === db.userId).map((e) => ({ date: e.date, type: "in", what: e.platform as string, amount: e.gross, hours: e.hours, miles: e.miles, kept: realHour({ ...e, vehicle: u.vehicle }).kept })), ...db.expenses.filter((e) => e.userId === db.userId).map((x) => ({ date: x.date, type: "out", what: x.kind as string, amount: x.amount, hours: 0, miles: 0, kept: 0 }))].sort((a, b) => b.date.localeCompare(a.date));
  const counts: [string, number][] = [[L("Requests and plans", "অনুরোধ ও পরিকল্পনা"), db.requests.length], [L("Money in", "আয়"), db.earnings.length], [L("Money out", "খরচ"), db.expenses.length], [L("Messages", "মেসেজ"), db.drafts.length], [L("Notices", "খবর"), db.notices.length], [L("Log entries", "লগ"), db.audit.length]];
  return (
    <div id="export" className="scroll-mt-20 rounded-lg bg-white p-5"><h2>{L("What is stored in this browser now", "এখন এই ব্রাউজারে যা আছে")}</h2>
      <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-6">{counts.map(([t, n]) => <div key={t}><dd className="digits text-4xl text-route">{n}</dd><dt className="leading-tight">{t}</dt></div>)}</dl>
      <div className="noprint flex flex-wrap gap-2"><Btn onClick={() => download("realhour-money.csv", toCsv(rows), "text/csv")} disabled={!rows.length}>{L("Money records (CSV)", "টাকার তথ্য (CSV)")}</Btn><Btn v="line" onClick={() => download("realhour-all.json", JSON.stringify(db, null, 2), "application/json")}>{L("Everything (JSON)", "সবকিছু (JSON)")}</Btn><Btn v="line" onClick={() => window.print()}>{L("Print report", "রিপোর্ট প্রিন্ট")}</Btn><Btn v="line" onClick={reset}>{L("Reset demo data", "ডেমো তথ্য রিসেট")}</Btn>
        {!ask ? <Btn v="stop" onClick={() => setAsk(true)}>{L("Delete all my data", "আমার সব তথ্য মুছুন")}</Btn> : <span role="alert" className="flex flex-wrap items-center gap-2 bg-brakebg p-2"><b>{L("Delete everything for good? This cannot be undone.", "চিরতরে মুছবেন? আর ফেরানো যাবে না।")}</b><Btn v="stop" onClick={() => { wipe(); setAsk(false); }}>{L("Yes, delete", "হ্যাঁ, মুছুন")}</Btn><Btn v="quiet" onClick={() => setAsk(false)}>{L("Keep it", "রাখুন")}</Btn></span>}</div>
      <details className="mt-4 print:block"><summary className="min-h-11 py-2 font-bold text-route underline">{L("See my money report", "আমার টাকার রিপোর্ট দেখুন")}</summary><p>{L(`In ${rows.reduce((a, r) => a + (r.type === "in" ? r.amount : 0), 0).toFixed(2)}, out ${rows.reduce((a, r) => a + (r.type === "out" ? r.amount : 0), 0).toFixed(2)}, miles ${rows.reduce((a, r) => a + r.miles, 0)}.`, `আয় ${rows.reduce((a, r) => a + (r.type === "in" ? r.amount : 0), 0).toFixed(2)}, খরচ ${rows.reduce((a, r) => a + (r.type === "out" ? r.amount : 0), 0).toFixed(2)}, মাইল ${rows.reduce((a, r) => a + r.miles, 0)}।`)}</p><ul className="num">{rows.map((r, i) => <li key={i} className="flex justify-between border-b border-line py-1"><span>{r.date} {r.what}{r.miles ? `, ${r.hours} h, ${r.miles} mi` : ""}</span><span>{r.type === "in" ? "+" : "−"}${r.amount.toFixed(2)}</span></li>)}</ul></details>
      <p className="mt-3 text-mute">{L("After you delete, this browser holds nothing. If you open the site again, the made-up demo data loads fresh.", "মোছার পর এই ব্রাউজারে কিছু থাকে না। আবার খুললে কাল্পনিক ডেমো তথ্য নতুন করে আসে।")}</p></div>
  );
}
