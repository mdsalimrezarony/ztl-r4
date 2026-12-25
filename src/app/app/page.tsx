import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkerApp } from "@/components/worker";
import { H1 } from "@/components/h1";
export const metadata: Metadata = { title: "My week" };
export default function Page() {
  return <div className="mx-auto max-w-6xl px-4 pt-4"><H1 en="My week" bn="আমার সপ্তাহ" small /><Suspense><WorkerApp /></Suspense></div>;
}
