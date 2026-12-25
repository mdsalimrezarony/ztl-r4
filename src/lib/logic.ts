import { bi, mask, money, readEarning, recommend, statementLines, total } from "./engine";
import type { Bi, Db, Draft, Earning, Expense, Notice, Platform, PlanRequest, Preferences, Recommendation, RequestStatus, Role, Shift, UserProfile } from "./types";
import { TRANSITIONS } from "./types";

export const DB_VERSION = 3, KEY = "realhour-db";
let n = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;
export const dayStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const now = () => new Date().toISOString();
export const DEFAULT_PREFS: Preferences = { on: true, likes: [], avoid: [], pastStyles: {}, reserve: 0.05 };
export const STATUS: Record<RequestStatus, Bi> = {
  draft: bi("Not sent yet", "এখনো পাঠানো হয়নি"), sent: bi("With your coach", "কোচের কাছে আছে"), blocked: bi("Stopped for safety", "নিরাপত্তার জন্য থামানো"), approved: bi("Approved", "অনুমোদিত"),
  rejected: bi("Not approved", "অনুমোদন হয়নি"), accepted: bi("In your calendar", "আপনার ক্যালেন্ডারে"), cancelled: bi("Cancelled", "বাতিল"), done: bi("Finished", "শেষ"),
};
export type Result = { db: Db; error?: Bi; id?: string };
export const me = (db: Db): UserProfile => db.users.find((u) => u.id === db.userId) ?? db.users[0];
export const prefsOf = (db: Db, id = db.userId): Preferences => db.prefs[id] ?? DEFAULT_PREFS;
const nameOf = (db: Db, id: string) => db.users.find((u) => u.id === id)?.name ?? "Worker";
const COACH = "Coach Salma";

export function log(db: Db, who: string, role: Role | "system", what: string, target: string, why: string, before: string, after: string): Db {
  return { ...db, audit: [{ id: uid("a"), at: now(), who, role, what, target, why, before, after }, ...db.audit].slice(0, 500) };
}
const tell = (db: Db, role: Role, text: Bi, href: string): Db => ({ ...db, notices: [{ id: uid("n"), role, text, at: now(), read: false, href } as Notice, ...db.notices].slice(0, 100) });
const setReq = (db: Db, id: string, p: Partial<PlanRequest>): Db => ({ ...db, requests: db.requests.map((r) => (r.id === id ? { ...r, ...p, updatedAt: now() } : r)) });

export function sendPlan(db: Db, text: string, rec: Recommendation, chosen: string): Result {
  const clean = mask(text.trim()), blocked = rec.flags.some((f) => f.level === "block");
  if (!clean) return { db, error: bi("Write what you need first.", "আগে আপনার কী দরকার লিখুন।") };
  if (!blocked && !rec.options.some((o) => o.id === chosen)) return { db, error: bi("Choose one of the plans first.", "আগে একটি পরিকল্পনা বেছে নিন।") };
  if (db.requests.some((r) => r.userId === db.userId && ["sent", "blocked"].includes(r.status) && r.text === clean && (blocked || r.chosen === chosen)))
    return { db, error: bi("You already sent this plan. Your coach has it, so there is no need to send it again.", "এই পরিকল্পনা আগেই পাঠিয়েছেন। কোচের কাছে আছে, আবার পাঠাতে হবে না।") };
  const id = uid("R").toUpperCase(), status: RequestStatus = blocked ? "blocked" : "sent", who = nameOf(db, db.userId);
  let d: Db = { ...db, draftText: "", requests: [{ id, userId: db.userId, text: clean, status, rec, chosen, createdAt: now(), updatedAt: now() }, ...db.requests] };
  const opt = rec.options.find((o) => o.id === chosen);
  d = tell(d, "coach", blocked ? bi(`${who} needs help. A safety rule stopped the request.`, `${who}-এর সাহায্য দরকার। নিরাপত্তা নিয়মে অনুরোধ থেমেছে।`) : bi(`${who} sent a plan: "${opt!.name.en}", ${opt!.hours} hours.`, `${who} পরিকল্পনা পাঠিয়েছেন: "${opt!.name.bn}", ${opt!.hours} ঘণ্টা।`), `/admin?open=${id}`);
  d = tell(d, "worker", blocked ? bi("Your coach has been told and will help you find a safe way.", "কোচকে জানানো হয়েছে, তিনি নিরাপদ পথ খুঁজতে সাহায্য করবেন।") : bi("Your plan is with your coach. Nothing changes until a person approves it.", "পরিকল্পনা কোচের কাছে। মানুষ অনুমোদন না করলে কিছু বদলাবে না।"), "/app?tab=calendar");
  return { db: log(d, who, "worker", blocked ? "Asked for help" : "Sent plan", id, blocked ? "Safety rule: " + rec.flags.find((f) => f.level === "block")!.code : `Chose "${opt!.name.en}", ranked by ${rec.source === "model" ? "rules, text read by live AI" : "backup rules"}`, "none", status), id };
}
export function decide(db: Db, id: string, decision: "approved" | "rejected", note: string, shifts?: Shift[]): Result {
  const r = db.requests.find((x) => x.id === id);
  if (!r) return { db, error: bi("This request no longer exists.", "এই অনুরোধটি আর নেই।") };
  if (!TRANSITIONS[r.status].includes(decision)) return { db, error: bi(`This request is already "${STATUS[r.status].en}". Nothing was changed.`, `এই অনুরোধ আগেই "${STATUS[r.status].bn}"। কিছু বদলায়নি।`) };
  if (decision === "rejected" && note.trim().length < 3) return { db, error: bi("Write a short reason so the worker knows what to change.", "একটি ছোট কারণ লিখুন, যাতে কর্মী বুঝতে পারেন কী বদলাতে হবে।") };
  if (shifts && !shifts.length) return { db, error: bi("Keep at least one shift, or say no with a reason.", "অন্তত একটি শিফট রাখুন, অথবা কারণসহ না বলুন।") };
  let rec = r.rec; const before = r.rec.options.find((o) => o.id === r.chosen);
  if (shifts) rec = { ...rec, options: rec.options.map((o) => (o.id === r.chosen ? { ...o, shifts, ...total(shifts) } : o)) };
  let d = setReq({ ...db, approvals: [{ id: uid("ap"), requestId: id, by: COACH, decision: shifts && decision === "approved" ? "edited" : decision, note: note.trim(), at: now() }, ...db.approvals] }, id, { status: decision, coachNote: note.trim() || undefined, rec, edited: !!shifts });
  d = tell(d, "worker", decision === "approved" ? bi(`${COACH} approved your plan${shifts ? " with changes" : ""}. Add it to your calendar.`, `কোচ সালমা আপনার পরিকল্পনা ${shifts ? "বদলসহ " : ""}অনুমোদন করেছেন। ক্যালেন্ডারে যোগ করুন।`) : bi(`${COACH} did not approve the plan: ${note.trim()}`, `কোচ সালমা পরিকল্পনা অনুমোদন করেননি: ${note.trim()}`), "/app?tab=calendar");
  d = tell(d, "coach", decision === "approved" ? bi(`You approved ${nameOf(db, r.userId)}'s plan.`, `আপনি ${nameOf(db, r.userId)}-এর পরিকল্পনা অনুমোদন করেছেন।`) : bi(`You said no to ${nameOf(db, r.userId)}'s plan.`, `আপনি ${nameOf(db, r.userId)}-এর পরিকল্পনায় না বলেছেন।`), `/admin?open=${id}`);
  const h = shifts && before ? `, ${before.hours} to ${total(shifts).hours} hours` : "";
  return { db: log(d, COACH, "coach", decision === "approved" ? (shifts ? "Edited and approved plan" : "Approved plan") : "Rejected plan", id, note.trim() || "Checked reasons and limits", r.status, decision + h), id };
}
export function workerMove(db: Db, id: string, to: "accepted" | "cancelled" | "done"): Result {
  const r = db.requests.find((x) => x.id === id);
  if (!r) return { db, error: bi("This plan no longer exists.", "এই পরিকল্পনাটি আর নেই।") };
  if (!TRANSITIONS[r.status].includes(to)) return { db, error: bi(`This plan is already "${STATUS[r.status].en}". Nothing was changed.`, `এই পরিকল্পনা আগেই "${STATUS[r.status].bn}"। কিছু বদলায়নি।`) };
  let d = db; const who = nameOf(db, r.userId);
  if (to === "accepted") {
    for (const o of db.requests.filter((x) => x.userId === r.userId && x.status === "accepted")) d = log(setReq(d, o.id, { status: "done" }), "RealHour", "system", "Finished old plan", o.id, "A new plan replaced it", "accepted", "done");
    const p = prefsOf(d, r.userId), style = r.rec.options.find((o) => o.id === r.chosen)?.style;
    if (p.on && style) d = { ...d, prefs: { ...d.prefs, [r.userId]: { ...p, pastStyles: { ...p.pastStyles, [style]: (p.pastStyles[style] ?? 0) + 1 } } } };
  }
  d = setReq(d, id, { status: to });
  const w = { accepted: bi(`${who} added the plan to the calendar.`, `${who} পরিকল্পনা ক্যালেন্ডারে যোগ করেছেন।`), cancelled: bi(`${who} cancelled a plan.`, `${who} একটি পরিকল্পনা বাতিল করেছেন।`), done: bi(`${who} finished the week.`, `${who} সপ্তাহ শেষ করেছেন।`) }[to];
  d = tell(d, "coach", w, `/admin?open=${id}`);
  if (to === "accepted") d = tell(d, "worker", bi("Your week is in the calendar. Log what you earn to see if it was right.", "আপনার সপ্তাহ ক্যালেন্ডারে। আয় লিখে রাখুন, হিসাব ঠিক ছিল কিনা দেখুন।"), "/app?tab=money");
  return { db: log(d, who, "worker", { accepted: "Accepted plan", cancelled: "Cancelled plan", done: "Finished plan" }[to], id, "Worker's own choice", r.status, to), id };
}
export function addMoney(db: Db, text: string, date: string): Result & { kind?: "in" | "out" } {
  const r = readEarning(text); if (r.error) return { db, error: r.error };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > dayStr(new Date())) return { db, error: bi("Choose today or an earlier date.", "আজ বা আগের তারিখ বেছে নিন।") };
  const who = nameOf(db, db.userId);
  if (r.e) { const e: Earning = { id: uid("e"), userId: db.userId, date, ...r.e }; return { id: e.id, kind: "in", db: log({ ...db, earnings: [e, ...db.earnings] }, who, "worker", "Logged money in", e.id, "Worker's own record", "none", `${e.platform} ${money(e.gross)}, ${e.hours} h, ${e.miles} miles`) }; }
  const x: Expense = { id: uid("x"), userId: db.userId, date, ...r.x! }; return { id: x.id, kind: "out", db: log({ ...db, expenses: [x, ...db.expenses] }, who, "worker", "Logged money out", x.id, "Worker's own record", "none", `${x.kind} ${money(x.amount)}`) };
}
export function removeMoney(db: Db, id: string): Result {
  return { db: log({ ...db, earnings: db.earnings.filter((e) => e.id !== id), expenses: db.expenses.filter((e) => e.id !== id) }, nameOf(db, db.userId), "worker", "Deleted record", id, "Worker's own choice", "saved", "deleted") };
}
export function moveDraft(db: Db, id: string, to: "approved" | "sent"): Result {
  const d = db.drafts.find((x) => x.id === id); if (!d) return { db, error: bi("This message no longer exists.", "এই মেসেজটি আর নেই।") };
  if (to === "sent" && d.status !== "approved") return { db, error: bi("Approve the message before you send it.", "পাঠানোর আগে মেসেজ অনুমোদন করুন।") };
  if (d.status === "sent") return { db, error: bi("This message was already sent.", "এই মেসেজ আগেই পাঠানো হয়েছে।") };
  if (!d.body.trim()) return { db, error: bi("The message is empty. Write something first.", "মেসেজ খালি। আগে কিছু লিখুন।") };
  // A note to the coach is delivered inside this app. Other letters are only marked as sent.
  const inside = to === "sent" && d.kind === "coach", next: Db = { ...db, drafts: db.drafts.map((x) => (x.id === id ? { ...x, status: to } : x)) };
  return { db: log(inside ? tell(next, "coach", bi(`${nameOf(db, db.userId)} wrote: ${d.body.slice(0, 400)}`, `${nameOf(db, db.userId)} লিখেছেন: ${d.body.slice(0, 400)}`), "/admin?tab=people") : next, nameOf(db, db.userId), "worker", inside ? "Sent note to coach" : to === "sent" ? "Sent message (simulated)" : "Approved message", id, "Worker read it first", d.status, to) };
}
export const emptyDb = (): Db => ({ v: DB_VERSION, lang: "en", userId: "u-new", aiOn: true, draftText: "", users: [{ id: "u-new", name: "You", role: "worker", vehicle: "car", hours: 20, target: 400, note: bi("New profile", "নতুন প্রোফাইল"), own: true }], requests: [], approvals: [], notices: [], prefs: {}, earnings: [], expenses: [], drafts: [], goals: [], audit: [] });

/** Storage may be missing, old or damaged. Only a well-formed store is used. */
export function parseDb(s: string | null): Db | null {
  if (!s) return null;
  try {
    const d = JSON.parse(s) as Db;
    const lists: (keyof Db)[] = ["users", "requests", "approvals", "notices", "earnings", "expenses", "drafts", "goals", "audit"];
    if (d.v !== DB_VERSION || !lists.every((k) => Array.isArray(d[k])) || !d.users.length || typeof d.prefs !== "object" || !d.requests.every((r) => r.id && r.status in TRANSITIONS && Array.isArray(r.rec?.options))) return null;
    return d;
  } catch { return null; }
}

/* ---------- Fictional seed ---------- */
export function seed(): Db {
  const t0 = Date.now(), at = (h: number) => new Date(t0 - h * 36e5).toISOString(), day = (d: number) => dayStr(new Date(t0 - d * 864e5));
  const u = (id: string, name: string, vehicle: UserProfile["vehicle"], hours: number, target: number, en: string, bn: string): UserProfile => ({ id, name, role: "worker", vehicle, hours, target, note: bi(en, bn) });
  const users: UserProfile[] = [
    u("u1", "Karim (demo)", "car", 30, 700, "Drives and delivers in Queens. Speaks Bangla, reads some English.", "কুইন্সে গাড়ি চালান ও ডেলিভারি করেন। বাংলা বলেন, অল্প ইংরেজি পড়েন।"),
    u("u2", "Nasrin (demo)", "ebike", 20, 380, "Delivers food on an e-bike while her course runs.", "কোর্সের পাশাপাশি ই-বাইকে খাবার পৌঁছে দেন।"),
    u("u3", "Tenzin (demo)", "hybrid", 40, 950, "Full-time driver, supports family abroad.", "পূর্ণকালীন চালক, বিদেশে পরিবার চালান।"),
    u("u4", "Rosa (demo)", "car", 16, 320, "Shops for groceries while the children are at school.", "সন্তানেরা স্কুলে থাকলে বাজার পৌঁছে দেন।"),
    u("u5", "Imran (demo)", "bike", 25, 420, "New arrival, first gig job.", "নতুন এসেছেন, প্রথম গিগ কাজ।"),
    { ...u("c1", "Coach Salma (demo)", "foot", 0, 0, "Coach at a made-up community centre.", "একটি কাল্পনিক কমিউনিটি সেন্টারের কোচ।"), role: "coach" },
  ];
  const prefs: Record<string, Preferences> = { u1: { on: true, likes: ["DoorDash"], avoid: ["night"], pastStyles: { calm: 1 }, reserve: 0.05 }, u2: { ...DEFAULT_PREFS, likes: ["DoorDash"] } };
  const rq = (id: string, userId: string, text: string, status: RequestStatus, h: number, pick = 0, note?: string): PlanRequest => { const p = users.find((x) => x.id === userId)!, rec = recommend(text, p, prefs[userId] ?? null); return { id, userId, text, status, rec, chosen: rec.options[Math.min(pick, rec.options.length - 1)]?.id ?? "", createdAt: at(h), updatedAt: at(Math.max(0.2, h - 3)), coachNote: note }; };
  const requests = [
    rq("R-108", "u2", "I have an e-bike and 20 hours. I want evenings and weekends in Queens, and I need $380.", "sent", 2),
    rq("R-107", "u5", "My friend says I can rent his Uber account until mine is ready.", "blocked", 4),
    rq("R-106", "u4", "16 hours, weekdays, car in Queens, no evenings, no nights. I pick up my kids from school. $320 please.", "sent", 6),
    rq("R-105", "u3", "40 hours with my hybrid in Queens. I am tired and want more rest. $900.", "approved", 20, 0, "Good balance. Please keep Sunday free."),
    rq("R-104", "u1", "30 hours, car, Queens, no late nights, $700, keep Friday prayer free", "accepted", 52, 0, "Looks safe. Log your miles every day."),
    rq("R-103", "u5", "25 hours on my bicycle, only DoorDash, evenings and midday, $400, Queens", "rejected", 75, 0, "Too many days in a row for a first week. Try 16 hours."),
    rq("R-102", "u1", "28 hours car Queens mornings and evenings $600", "done", 220, 0),
    rq("R-101", "u4", "12 hours weekends with my car in Queens $250", "cancelled", 260, 0),
    rq("R-100", "u1", "35 hours, car, Queens, I want training for a better job, $750", "draft", 300, 0),
  ];
  const E = (d: number, userId: string, platform: Platform, hours: number, miles: number, gross: number, tips = 0): Earning => ({ id: `e${d}${userId}${platform[0]}`, userId, date: day(d), platform, hours, miles, gross, tips });
  const earnings = [
    E(1, "u1", "DoorDash", 4, 27, 98, 31), E(2, "u1", "Uber", 4, 58, 131, 12), E(3, "u1", "DoorDash", 4, 30, 47, 6), E(4, "u1", "Amazon Flex", 4, 45, 102), E(5, "u1", "DoorDash", 3.5, 24, 84, 26), E(6, "u1", "Uber", 5, 88, 169, 14),
    E(8, "u1", "Uber", 4, 0, 126, 10), E(9, "u1", "DoorDash", 4, 28, 101, 33), E(11, "u1", "Amazon Flex", 4, 43, 104), E(12, "u1", "Uber", 4.5, 66, 148, 9), E(15, "u1", "DoorDash", 4, 26, 93, 28), E(17, "u1", "Uber", 5, 71, 160, 15), E(19, "u1", "Amazon Flex", 3.5, 40, 91), E(22, "u1", "DoorDash", 4, 29, 97, 30), E(24, "u1", "Uber", 4, 55, 127, 8),
    E(1, "u2", "DoorDash", 4, 24, 96, 34), E(3, "u2", "DoorDash", 4, 26, 101, 38), E(2, "u3", "Uber", 8, 104, 256, 22), E(4, "u3", "Lyft", 7, 88, 214, 18),
  ];
  const X = (d: number, kind: Expense["kind"], amount: number, note: string, deductible = false): Expense => ({ id: "x" + d + kind, userId: "u1", date: day(d), kind, amount, note, deductible });
  const expenses = [X(1, "fuel", 38, "Gas"), X(5, "fuel", 41, "Gas"), X(9, "fuel", 36, "Gas"), X(13, "fuel", 96, "Gas, two fill-ups"), X(7, "phone", 45, "Phone plan", true), X(10, "parking", 18, "Parking and tolls", true), X(16, "repair", 120, "Oil change and brake check"), X(20, "food", 14, "Lunch on shift")];
  const drafts: Draft[] = [{ id: "d1", userId: "u1", kind: "pay", at: at(30), by: "rules", status: "draft", body: "Hello,\n\nMy pay for one delivery shift looks too low. I worked 4 hours and drove 30 miles, but I was paid $47. Please check for missing trips and tips.\n\nThank you" }];
  let db: Db = { ...emptyDb(), users, userId: "u1", prefs, requests, earnings, expenses, drafts, goals: [] };
  db.approvals = requests.filter((r) => ["approved", "accepted", "rejected", "done"].includes(r.status)).map((r) => ({ id: "ap-" + r.id, requestId: r.id, by: COACH, decision: r.status === "rejected" ? "rejected" as const : "approved" as const, note: r.coachNote ?? "", at: r.updatedAt }));
  db.audit = requests.flatMap((r) => {
    const who = nameOf(db, r.userId), a = { id: "a-" + r.id, at: r.createdAt, who, role: "worker" as const, what: r.status === "blocked" ? "Asked for help" : r.status === "draft" ? "Saved draft" : "Sent plan", target: r.id, why: "Sample history", before: "none", after: r.status === "blocked" || r.status === "draft" ? r.status : "sent" };
    const p = db.approvals.find((x) => x.requestId === r.id);
    return p ? [{ id: "b-" + r.id, at: p.at, who: COACH, role: "coach" as const, what: p.decision === "rejected" ? "Rejected plan" : "Approved plan", target: r.id, why: p.note || "Sample history", before: "sent", after: p.decision }, a] : [a];
  }).sort((a, b) => b.at.localeCompare(a.at));
  db = tell(db, "worker", bi("Your plan R-104 is in your calendar. Log today's money to keep it honest.", "আপনার R-104 পরিকল্পনা ক্যালেন্ডারে আছে। আজকের আয় লিখুন।"), "/app?tab=money");
  db = tell(db, "coach", bi("Nasrin (demo) sent a plan and is waiting for you.", "নাসরিন (ডেমো) পরিকল্পনা পাঠিয়ে অপেক্ষা করছেন।"), "/admin?open=R-108");
  return tell(db, "coach", bi("Imran (demo) needs help. A safety rule stopped the request.", "ইমরান (ডেমো)-এর সাহায্য দরকার। নিরাপত্তা নিয়মে অনুরোধ থেমেছে।"), "/admin?open=R-107");
}
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]), q = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s) && isNaN(Number(s))) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => q(r[c])).join(","))].join("\n");
}

/** Import many lines at once. If one line is wrong nothing is saved, and the message names the line. Records already in the log are skipped. */
export function importMoney(db: Db, raw: string, today: string): Result & { added?: number; skipped?: number } {
  const rows = statementLines(raw); if (!rows.length) return { db, error: bi("Paste at least one line, or choose a file.", "অন্তত একটি লাইন দিন, অথবা ফাইল বাছুন।") };
  if (rows.length > 200) return { db, error: bi("Please import 200 lines or fewer at a time.", "একবারে ২০০ লাইনের বেশি নয়।") };
  let d = db, added = 0, skipped = 0;
  for (const [i, r] of rows.entries()) {
    const x = addMoney(d, r.text, r.date ?? today);
    if (x.error) return { db, error: bi(`Line ${i + 1}: ${x.error.en} Nothing was saved yet.`, `লাইন ${i + 1}: ${x.error.bn} এখনো কিছু সংরক্ষণ হয়নি।`) };
    const e = x.db.earnings.find((y) => y.id === x.id), o = x.db.expenses.find((y) => y.id === x.id);
    if ((e && d.earnings.some((y) => y.userId === e.userId && y.date === e.date && y.platform === e.platform && y.gross === e.gross && y.hours === e.hours)) || (o && d.expenses.some((y) => y.userId === o.userId && y.date === o.date && y.kind === o.kind && y.amount === o.amount))) { skipped++; continue; }
    d = { ...x.db, audit: d.audit }; added++;
  }
  if (!added) return { db, error: bi("All these lines are already in your log. Nothing was added.", "এই সব লাইন আগেই আছে। কিছু যোগ হয়নি।") };
  return { db: log(d, nameOf(db, db.userId), "worker", "Imported statement", `${added} records`, "Worker's own file or text", "none", `${added} added, ${skipped} already there`), added, skipped };
}
