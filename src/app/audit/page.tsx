import type { Metadata } from "next";
import { AuditLog } from "@/components/auditlog";
import { H1 } from "@/components/h1";
export const metadata: Metadata = { title: "Activity log" };
export default function Page() { return <div className="mx-auto max-w-6xl px-4 pt-8"><H1 en="Activity log" bn="কাজের লগ" /><AuditLog /></div>; }
