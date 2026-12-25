import type { Metadata } from "next";
import { Enter } from "@/components/enter";
export const metadata: Metadata = { title: "Enter as a worker" };
export default function Page() { return <Enter role="worker" />; }
