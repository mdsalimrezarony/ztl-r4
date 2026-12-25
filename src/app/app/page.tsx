import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkerApp } from "@/components/worker";
import { H1 } from "@/components/h1";
export const metadata: Metadata = { title: "Plan my week" };
export default function Page() {
  return <div className="mx-auto max-w-6xl px-4 pt-4"><H1 en="Plan my week" bn="আমার সপ্তাহের পরিকল্পনা" small /><Suspense><WorkerApp /></Suspense></div>;
}
