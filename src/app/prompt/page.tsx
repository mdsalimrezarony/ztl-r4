import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { H1, Tx } from "@/components/h1";
export const metadata: Metadata = { title: "Build prompt" };
export const dynamic = "force-static";
export default function Page() {
  const text = readFileSync(join(process.cwd(), "docs", "MASTER_PROMPT.md"), "utf8");
  return <div className="mx-auto max-w-4xl px-4 pt-8"><H1 en="Build prompt" bn="নির্মাণ নির্দেশ" /><p className="my-4 text-lg"><Tx en="This is the full message this product was built from, word for word." bn="এই পণ্য যে বার্তা থেকে তৈরি, তা হুবহু এখানে।" /></p><pre className="whitespace-pre-wrap break-words rounded-lg bg-white p-4 text-base [font-family:inherit]">{text}</pre></div>;
}
