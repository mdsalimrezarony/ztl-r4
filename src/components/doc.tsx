import Link from "next/link";
import { H1, Tx } from "./h1";
export function Doc({ en, bn, sum, children }: { en: string; bn: string; sum: [string, string]; children: React.ReactNode }) {
  return <div className="mx-auto max-w-5xl px-4 pt-8"><H1 en={en} bn={bn} /><p className="mb-8 mt-4 max-w-3xl border-l-4 border-road pl-4 text-xl"><Tx en={sum[0]} bn={sum[1]} /></p>{children}</div>;
}
export function Sec({ id, t, bn, children }: { id?: string; t: string; bn?: string; children: React.ReactNode }) { return <section id={id} className="scroll-mt-16 border-t border-line py-7"><h2 className="mb-3">{bn ? <Tx en={t} bn={bn} /> : t}</h2>{children}</section>; }
export function Claims({ built, sim, plan }: { built: [string, string][]; sim: string[]; plan: string[] }) {
  return <div className="grid gap-6 md:grid-cols-3">
    <div className="border-t-8 border-keep pt-3"><h3>Built</h3><ul className="mt-2 space-y-2">{built.map(([t, h]) => <li key={t}>{t} <Link href={h} className="whitespace-nowrap font-bold text-route underline">See it</Link></li>)}</ul></div>
    <div className="border-t-8 border-road pt-3"><h3>Simulated</h3><ul className="mt-2 space-y-2">{sim.map((t) => <li key={t}>{t}</li>)}</ul></div>
    <div className="border-t-8 border-line pt-3"><h3>Planned</h3><ul className="mt-2 space-y-2">{plan.map((t) => <li key={t}>{t}</li>)}</ul></div></div>;
}
/** Rows that read as a table on a laptop and as stacked blocks on a phone. */
export function Rows({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return <table className="block w-full md:table"><thead className="hidden md:table-header-group"><tr>{head.map((h) => <th key={h} scope="col" className="border-b-2 border-asphalt py-2 pr-4 text-left">{h}</th>)}</tr></thead><tbody className="block md:table-row-group">{rows.map((r, i) => <tr key={i} className="block border-b border-line py-2 md:table-row">{r.map((c, j) => <td key={j} className={`block py-0.5 pr-4 align-top md:table-cell md:py-2.5 ${j === 0 ? "font-bold" : ""}`}><span className="mr-1 text-base text-mute md:hidden">{j > 0 && head[j] + ":"}</span>{c}</td>)}</tr>)}</tbody></table>;
}
