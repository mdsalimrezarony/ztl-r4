import { bi, cleanModelIntake, isUnion, mask, preCheck, readText, recommend } from "./engine";
import type { AgentStep, Bi, Earning, Lang, Preferences, Recommendation, UserProfile } from "./types";

async function ask(task: string, body: object): Promise<{ data?: Record<string, unknown>; reason?: string }> {
  try {
    const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task, ...body }), signal: AbortSignal.timeout(9000) });
    const j = await r.json(); return j.ok ? { data: j.data } : { reason: j.reason };
  } catch { return { reason: "network" }; }
}
export const fallbackLine = (reason?: string): Bi => reason === "rate"
  ? bi("The live AI is busy, so our backup rules did the work. Your plan is complete.", "লাইভ AI এখন ব্যস্ত, তাই আমাদের ব্যাকআপ নিয়ম কাজ করেছে। আপনার পরিকল্পনা সম্পূর্ণ।")
  : bi("The live AI did not answer, so our backup rules did the work. Your plan is complete.", "লাইভ AI উত্তর দেয়নি, তাই আমাদের ব্যাকআপ নিয়ম কাজ করেছে। আপনার পরিকল্পনা সম্পূর্ণ।");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Orchestrator: safety first, then Listener, Librarian, Planner, Safety Guard. The model only reads and words things. */
export async function runAgents(raw: string, profile: UserProfile | null, prefs: Preferences | null, ai: boolean, history: Earning[], onStep: (s: AgentStep[], busy: number) => void): Promise<Recommendation> {
  const t0 = performance.now(), pre = preCheck(raw), local = readText(raw);
  let given, fell: Bi | undefined, model = false;
  onStep([], 0);
  // Danger rules run before the model. Text with a stop flag never leaves the browser.
  if (ai && !pre.some((f) => f.level === "block" || f.code === "inject")) {
    const r = await ask("read", { text: mask(raw) });
    const c = r.data ? cleanModelIntake(r.data) : null;
    if (c) { model = true; given = { ...c, union: isUnion(raw) && c.days.length > 0 && c.blocks.length > 0, free: c.free.length ? c.free : local.free, conflicts: [...new Map([...c.conflicts, ...local.conflicts].map((x) => [x.en, x])).values()] }; } else fell = fallbackLine(r.reason);
  }
  const rec = recommend(raw, profile, prefs, given, history);
  rec.source = model ? "model" : "rules"; rec.fellBack = fell;
  rec.steps[0].ms = Math.round(performance.now() - t0);
  for (let i = 0; i < rec.steps.length; i++) { onStep(rec.steps.slice(0, i + 1), i + 1); await wait(180); }
  return rec;
}
export async function explain(rec: Recommendation, lang: Lang): Promise<string | null> {
  const facts = { ranked: rec.options.slice(0, 2).map((o) => ({ name: o.name[lang], hours: o.hours, keepPerWeek: Math.round(o.kept), keepPerHour: o.realHour, miles: Math.round(o.miles), reasons: o.reasons.map((r) => r[lang]) })) };
  const r = await ask("explain", { facts, lang }); return typeof r.data?.text === "string" ? r.data.text : null;
}
export async function draftWithModel(kind: string, facts: object, text: string, lang: Lang): Promise<string | null> {
  if (preCheck(text).some((f) => f.level === "block" || f.code === "inject")) return null;
  const r = await ask("draft", { facts: { kind, ...facts }, text: mask(text), lang }); return typeof r.data?.text === "string" ? r.data.text : null;
}
