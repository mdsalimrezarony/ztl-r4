"use client";
import { useState } from "react";
import { toCsv } from "@/lib/logic";
import { useStore } from "@/lib/store";
import { Btn, LinkBtn, download, inputCls } from "./ui";
export function AuditLog() {
  const { db, L } = useStore(); const [q, setQ] = useState(""), [r, setR] = useState("all");
  const role = { worker: L("Worker", "কর্মী"), coach: L("Coach", "কোচ"), system: L("System", "সিস্টেম") };
  const rows = db.audit.filter((a) => (r === "all" || a.role === r) && `${a.who} ${a.what} ${a.target} ${a.why} ${a.after}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div><p className="mt-2 max-w-3xl text-lg">{L("Everything people do in this app is written here. Approve a plan and it appears at the top.", "এই অ্যাপে মানুষ যা করে সব এখানে লেখা হয়। পরিকল্পনা অনুমোদন করলে ওপরে দেখা যাবে।")}</p>
      <div className="noprint my-4 flex flex-wrap gap-3"><div className="min-w-52 flex-1"><label htmlFor="aq" className="sr-only">{L("Search the log", "লগ খুঁজুন")}</label><input id="aq" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Search person, action or number", "নাম, কাজ বা নম্বর খুঁজুন")} /></div><label><span className="sr-only">{L("Who", "কে")}</span><select className={inputCls} value={r} onChange={(e) => setR(e.target.value)}><option value="all">{L("Everyone", "সবাই")}</option><option value="worker">{role.worker}</option><option value="coach">{role.coach}</option><option value="system">{role.system}</option></select></label>
        <Btn v="line" onClick={() => download("realhour-log.csv", toCsv(rows.map((a) => ({ ...a }))), "text/csv")}>CSV</Btn><Btn v="line" onClick={() => download("realhour-log.json", JSON.stringify(rows, null, 2), "application/json")}>JSON</Btn></div>
      {!rows.length && <p>{L("Nothing in the log matches.", "লগে মিল নেই।")} <LinkBtn v="quiet" href="/app">{L("Make a plan to start", "শুরু করতে পরিকল্পনা বানান")}</LinkBtn></p>}
      <ol className="border-l-4 border-road">{rows.slice(0, 100).map((a) => <li key={a.id} className="grid gap-x-6 border-b border-line py-3 pl-4 md:grid-cols-[13rem_1fr_16rem]"><span><time className="num font-bold">{new Date(a.at).toLocaleString()}</time><br /><span className="text-mute">{a.who} ({role[a.role]})</span></span><span><b>{a.what}</b> {a.target}<br />{L("Why:", "কেন:")} {a.why}</span><span className="md:text-right"><span className="text-mute">{a.before}</span> <span aria-label={L("to", "থেকে")}>→</span> <b>{a.after}</b></span></li>)}</ol></div>
  );
}
