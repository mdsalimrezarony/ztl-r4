"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

const MORE = [
  ["/presentation", "Presentation", "উপস্থাপনা"],
  ["/pitchdeck", "Pitch deck", "পিচ ডেক"],
  ["/docs", "Guide and research", "নির্দেশিকা ও গবেষণা"],
  ["/architecture", "How it works", "কীভাবে কাজ করে"],
  ["/data", "Your data", "আপনার তথ্য"],
  ["/security", "Safety and trust", "নিরাপত্তা ও আস্থা"],
  ["/prompt", "Build prompt", "নির্মাণ নির্দেশ"],
  ["/demo-user", "Enter as worker", "কর্মী হিসেবে ঢুকুন"],
  ["/demo-admin", "Enter as coach", "কোচ হিসেবে ঢুকুন"],
] as const;
const MAIN = [
  ["/", "Home", "হোম"],
  ["/app", "My week", "আমার সপ্তাহ"],
  ["/admin", "Coach desk", "কোচ ডেস্ক"],
  ["/audit", "Activity log", "কাজের লগ"],
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { db, L, setLang, toast, clearToast, unread, notice } = useStore();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => { document.documentElement.lang = db.lang; }, [db.lang]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const coachSide = path.startsWith("/admin");
  const n = unread(coachSide ? "coach" : "worker");
  const link = (h: string) => `flex min-h-11 items-center whitespace-nowrap px-3 font-semibold ${active(h) ? "text-road underline decoration-4 underline-offset-8" : "text-white hover:text-road"}`;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-road focus:p-3">{L("Skip to content", "মূল অংশে যান")}</a>
      <header className="on-dark sticky top-0 z-40 bg-asphalt text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-3">
          <Link href="/" className="mr-auto flex min-h-11 items-center gap-2 text-xl font-extrabold md:mr-6" aria-label="RealHour">
            <svg width="24" height="30" viewBox="0 0 24 30" aria-hidden="true"><rect x="1" y="1" width="22" height="20" rx="3" fill="#ffc629" /><path d="M6 7h12M6 11h12M6 15h7" stroke="#17212b" strokeWidth="2.4" /><path d="M6 21v8M18 21v8" stroke="#ffc629" strokeWidth="3" /></svg>
            RealHour
          </Link>
          <nav aria-label={L("Main", "প্রধান")} className="hidden flex-1 md:flex">
            {MAIN.map(([h, en, bn]) => <Link key={h} href={h} className={link(h)} aria-current={active(h) ? "page" : undefined}>{L(en, bn)}</Link>)}
          </nav>
          <button type="button" onClick={() => setLang(db.lang === "en" ? "bn" : "en")} className="min-h-11 min-w-11 rounded-md px-2 font-bold hover:bg-asphalt2" aria-label={db.lang === "en" ? "Switch to Bangla" : "Switch to English"}>
            {db.lang === "en" ? "বাংলা" : "English"}
          </button>
          <Link href={coachSide ? "/admin?tab=inbox" : "/app?tab=inbox"} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-md hover:bg-asphalt2" aria-label={L(`${n} new notices`, `${n}টি নতুন খবর`)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0" /></svg>
            {n > 0 && <span className="absolute right-0 top-0.5 min-w-5 rounded-full bg-road px-1 text-center text-xs font-bold leading-5 text-asphalt">{n}</span>}
          </Link>
          <div ref={menu} className="relative">
            <button type="button" aria-expanded={open} aria-controls="more-menu" onClick={() => setOpen(!open)} className="flex min-h-11 items-center rounded-md px-3 font-semibold hover:bg-asphalt2">
              <span className="md:hidden">{L("Menu", "মেনু")}</span><span className="hidden md:inline">{L("More", "আরও")}</span><span aria-hidden="true" className="ml-1">▾</span>
            </button>
            {open && (
              <div id="more-menu" className="absolute right-0 top-12 max-h-[80vh] w-64 overflow-auto rounded-lg border border-asphalt2 bg-asphalt py-2 shadow-xl">
                {MAIN.map(([h, en, bn]) => <Link key={h} href={h} onClick={() => setOpen(false)} className={link(h) + " md:hidden"}>{L(en, bn)}</Link>)}
                <div className="roadline mx-3 my-2 md:hidden" />
                {MORE.map(([h, en, bn]) => <Link key={h} href={h} onClick={() => setOpen(false)} className={link(h)}>{L(en, bn)}</Link>)}
              </div>
            )}
          </div>
        </div>
      </header>
      {notice && <p role="status" className="bg-warnbg px-4 py-2 text-center">{L(notice[0], notice[1])}</p>}
      <main id="main" className="min-h-[70vh]">{children}</main>
      <footer className="on-dark mt-16 bg-asphalt text-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="roadline mb-6" />
          <p className="max-w-2xl">{L("RealHour is a demo. All people, coaches and pay figures in it are made up. It gives estimates, not tax or legal advice.", "RealHour একটি ডেমো। এর সব মানুষ, কোচ ও আয়ের সংখ্যা কাল্পনিক। এটি শুধু অনুমান দেয়, কর বা আইনি পরামর্শ নয়।")}</p>
          <nav aria-label={L("All pages", "সব পাতা")} className="mt-4 flex flex-wrap gap-x-5">
            {[...MAIN, ...MORE].map(([h, en, bn]) => <Link key={h} href={h} className="flex min-h-11 items-center underline-offset-4 hover:text-road hover:underline">{L(en, bn)}</Link>)}
          </nav>
        </div>
      </footer>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3">
        {toast && (
          <div className="on-dark rise pointer-events-auto flex max-w-lg items-center gap-3 rounded-lg bg-asphalt px-4 py-2 text-white shadow-xl">
            <span>{L(toast.en, toast.bn)}</span>
            {toast.undo && <button type="button" className="min-h-11 px-2 font-bold text-road" onClick={() => { toast.undo?.(); clearToast(); }}>{L("Undo", "ফেরান")}</button>}
            {toast.href && <button type="button" className="min-h-11 whitespace-nowrap px-2 font-bold text-road" onClick={() => { router.push(toast.href!); clearToast(); }}>{L("Open", "খুলুন")}</button>}
            <button type="button" className="min-h-11 min-w-8" aria-label={L("Close", "বন্ধ")} onClick={clearToast}>✕</button>
          </div>
        )}
      </div>
    </>
  );
}
