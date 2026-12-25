import type { Metadata } from "next";
import { Suspense } from "react";
import { CoachDesk } from "@/components/coach";
import { H1 } from "@/components/h1";
export const metadata: Metadata = { title: "Coach desk" };
export default function Page() {
  return <div className="mx-auto max-w-6xl px-4 pt-4"><H1 en="Coach desk" bn="কোচ ডেস্ক" small /><Suspense><CoachDesk /></Suspense></div>;
}
