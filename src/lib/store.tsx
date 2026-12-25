"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { KEY, emptyDb, log, me, parseDb, seed, type Result } from "./logic";
import type { Bi, Db, Lang, Role } from "./types";

type Toast = { en: string; bn: string; undo?: () => void; href?: string } | null;
interface Ctx {
  db: Db; ready: boolean; L: (en: string, bn: string) => string; T: (b: Bi) => string; setLang: (l: Lang) => void;
  toast: Toast; say: (t: NonNullable<Toast>) => void; clearToast: () => void; notice: [string, string] | null; unread: (r: Role) => number;
  /** Run a pure change. Returns the error, if any, so forms can show it beside the field. */
  run: (fn: (db: Db) => Result, ok?: Bi & { undo?: boolean; href?: string }) => Result; set: (fn: (db: Db) => Db) => void; reset: () => void; wipe: () => void;
}
const C = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<Db>(emptyDb), [ready, setReady] = useState(false), [toast, setToast] = useState<Toast>(null), [notice, setNotice] = useState<[string, string] | null>(null);
  const cur = useRef(db), skip = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const put = useCallback((d: Db) => { cur.current = d; setDb(d); }, []);
  // Storage is read after mount only, so server and browser draw the same first page.
  useEffect(() => {
    let raw: string | null = null, blocked = false;
    try { raw = localStorage.getItem(KEY); } catch { blocked = true; }
    const got = parseDb(raw);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw && !got) setNotice(["Your saved data was damaged or from an old version, so we loaded the demo data again.", "সংরক্ষিত তথ্য নষ্ট বা পুরোনো ছিল, তাই ডেমো তথ্য আবার আনা হয়েছে।"]);
    if (blocked) setNotice(["This browser blocks storage. You can use the demo, but changes are lost when you close it.", "এই ব্রাউজার তথ্য রাখতে দেয় না। ডেমো চলবে, তবে বন্ধ করলে বদল হারাবে।"]);
    put(got ?? seed()); setReady(true);
    const other = (e: StorageEvent) => { if (e.key === KEY) { const d = parseDb(e.newValue); if (d) { skip.current = true; put(d); } } };
    window.addEventListener("storage", other); return () => window.removeEventListener("storage", other);
  }, [put]);
  useEffect(() => { if (!ready) return; if (skip.current) { skip.current = false; return; } try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* the notice above covers this */ } }, [db, ready]);
  const say = useCallback((t: NonNullable<Toast>) => { clearTimeout(timer.current); setToast(t); timer.current = setTimeout(() => setToast(null), 8000); }, []);
  const v = useMemo<Ctx>(() => {
    const L = (en: string, bn: string) => (db.lang === "bn" ? bn : en);
    return {
      db, ready, L, T: (b) => b[db.lang], setLang: (lang) => put({ ...cur.current, lang }), toast, say, clearToast: () => setToast(null), notice,
      unread: (r) => db.notices.filter((n) => n.role === r && !n.read).length,
      set: (fn) => put(fn(cur.current)),
      run: (fn, ok) => {
        const before = cur.current, r = fn(before);
        if (r.error) return r;
        put(r.db);
        if (ok) say({ en: ok.en, bn: ok.bn, href: ok.href, undo: ok.undo ? () => { const last = cur.current; put(log({ ...before, lang: last.lang, audit: last.audit }, r.db.audit[0]?.who ?? me(before).name, r.db.audit[0]?.role ?? "worker", "Undid last step", r.id ?? "", "Pressed Undo", "changed", "restored")); } : undefined });
        return r;
      },
      reset: () => { const lang = cur.current.lang; put({ ...seed(), lang }); setNotice(null); say({ en: "Demo data is back to the start.", bn: "ডেমো তথ্য আবার শুরুর অবস্থায়।" }); },
      wipe: () => { skip.current = true; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } put({ ...emptyDb(), lang: cur.current.lang }); say({ en: "All your data is deleted from this browser.", bn: "এই ব্রাউজার থেকে আপনার সব তথ্য মোছা হয়েছে।" }); },
    };
  }, [db, ready, toast, notice, put, say]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useStore() { const c = useContext(C); if (!c) throw new Error("StoreProvider missing"); return c; }
