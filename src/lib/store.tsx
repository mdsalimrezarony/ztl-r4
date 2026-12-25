"use client";
import { createContext, useContext, useState } from "react";
type Toast = { en: string; bn: string; undo?: () => void; href?: string } | null;
function make() {
  return { db: { lang: "en" as "en" | "bn" }, L: (en: string, _bn: string) => en, setLang: (_: "en" | "bn") => {}, toast: null as Toast, clearToast: () => {}, unread: (_: "worker" | "coach") => 0, notice: null as [string, string] | null };
}
const C = createContext(make());
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<"en" | "bn">("en");
  return <C.Provider value={{ ...make(), db: { lang }, setLang, L: (e, b) => (lang === "bn" ? b : e) }}>{children}</C.Provider>;
}
export const useStore = () => useContext(C);
