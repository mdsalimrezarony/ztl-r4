"use client";
import Link from "next/link";
import { me } from "@/lib/logic";
import { useStore } from "@/lib/store";
import { LinkBtn } from "./ui";
export function Enter({ role }: { role: "worker" | "coach" }) {
  const { db, L, T } = useStore(); const w = role === "worker", wait = db.requests.filter((r) => ["sent", "blocked"].includes(r.status)).length, u = me(db);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10"><h1>{w ? L("Enter as a worker", "কর্মী হিসেবে ঢুকুন") : L("Enter as a coach", "কোচ হিসেবে ঢুকুন")}</h1>
      <p className="mt-3 text-xl">{w ? L("You are Karim, a made-up driver in Queens. Say what you need, choose a plan and send it to your coach.", "আপনি করিম, কুইন্সের একজন কাল্পনিক চালক। কী দরকার বলুন, পরিকল্পনা বেছে কোচকে পাঠান।") : L(`You are Coach Salma, a made-up helper at a community centre. ${wait} requests wait for you.`, `আপনি কোচ সালমা, কমিউনিটি সেন্টারের একজন কাল্পনিক সহায়ক। ${wait}টি অনুরোধ অপেক্ষায়।`)}</p>
      <div className="mt-6"><LinkBtn className="text-xl" href={w ? "/app?example=1" : "/admin"}>{w ? L("Start as the worker", "কর্মী হিসেবে শুরু") : L("Open the coach desk", "কোচ ডেস্ক খুলুন")}</LinkBtn></div>
      <div className="roadline my-8" /><p>{w ? <>{L("Your profile now:", "এখন আপনার প্রোফাইল:")} <b>{u.name}</b>. {T(u.note)}</> : L("You can approve, edit or say no. Each choice tells the worker and goes in the log.", "অনুমোদন, বদল বা না বলতে পারেন। প্রতিটি সিদ্ধান্ত কর্মী জানেন এবং লগে যায়।")}</p>
      <p className="mt-3 text-mute">{L("There is no login. Changing sides is only for this demo and is not real account security.", "লগইন নেই। পক্ষ বদলানো শুধু ডেমোর জন্য, আসল নিরাপত্তা নয়।")} <Link className="text-route underline" href={w ? "/demo-admin" : "/demo-user"}>{w ? L("Enter as the coach instead", "বরং কোচ হিসেবে ঢুকুন") : L("Enter as the worker instead", "বরং কর্মী হিসেবে ঢুকুন")}</Link></p></div>
  );
}
