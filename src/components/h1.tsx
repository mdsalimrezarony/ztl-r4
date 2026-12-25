"use client";
import { useStore } from "@/lib/store";
export function H1({ en, bn, small }: { en: string; bn: string; small?: boolean }) { const { L } = useStore(); return <h1 className={small ? "!text-2xl" : ""}>{L(en, bn)}</h1>; }
export function Tx({ en, bn }: { en: string; bn: string }) { const { L } = useStore(); return <>{L(en, bn)}</>; }
