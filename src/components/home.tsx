"use client";
import Link from "next/link";
import { useState } from "react";
import { realHour } from "@/lib/engine";
import { SLOTS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Calc, LinkBtn, Totem } from "./ui";

const OFFERS = [["S04", "Airport afternoon", "এয়ারপোর্ট, বিকেল"], ["S01", "LaGuardia morning", "লাগার্ডিয়া, সকাল"], ["S11", "Dinner delivery", "রাতের খাবার ডেলিভারি"]] as const;
const PAGES = [["/app", "My week", "আমার সপ্তাহ", "Plan, calendar, money, tax, messages", "পরিকল্পনা, ক্যালেন্ডার, টাকা, কর, মেসেজ"], ["/admin", "Coach desk", "কোচ ডেস্ক", "Approve, edit or say no", "অনুমোদন, বদল বা না"], ["/audit", "Activity log", "কাজের লগ", "Who did what, and why", "কে কী করেছে, কেন"], ["/demo-user", "Enter as worker", "কর্মী হিসেবে ঢুকুন", "One click, no login", "এক ক্লিক, লগইন নেই"], ["/demo-admin", "Enter as coach", "কোচ হিসেবে ঢুকুন", "One click, no login", "এক ক্লিক, লগইন নেই"], ["/docs", "Guide and research", "নির্দেশিকা ও গবেষণা", "Sources, decisions, tests", "উৎস, সিদ্ধান্ত, পরীক্ষা"], ["/architecture", "How it works", "কীভাবে কাজ করে", "Diagrams of every part", "প্রতিটি অংশের ছবি"], ["/data", "Your data", "আপনার তথ্য", "Export or delete it", "এক্সপোর্ট বা মুছুন"], ["/security", "Safety and trust", "নিরাপত্তা ও আস্থা", "Rules, risks and limits", "নিয়ম, ঝুঁকি, সীমা"], ["/presentation", "Presentation", "উপস্থাপনা", "The short tour", "সংক্ষিপ্ত পরিচয়"], ["/pitchdeck", "Pitch deck", "পিচ ডেক", "The case for RealHour", "কেন RealHour"], ["/prompt", "Build prompt", "নির্মাণ নির্দেশ", "The full brief", "পুরো নির্দেশ"]] as const;
export function Home() {
  const { L } = useStore(); const [n, setN] = useState(0);
  const calc = (id: string) => { const s = SLOTS.find((x) => x.id === id)!; return realHour({ gross: s.gross, miles: s.mph, hours: 1, vehicle: "car" }); };
  const r = calc(OFFERS[n][0]);
  return (
    <>
      <section className="on-dark overflow-hidden bg-asphalt text-white"><div className="mx-auto grid max-w-6xl items-end gap-x-12 gap-y-6 px-4 pt-7 md:grid-cols-[1.15fr_1fr] md:pt-12">
        <div className="self-center md:pb-10"><h1>{L("The app says $35 an hour. How much is really yours?", "অ্যাপ বলে ঘণ্টায় ৩৫ ডলার। আসলে আপনার কত?")}</h1>
          <p className="mt-4 max-w-xl text-lg md:text-xl">{L("RealHour takes off car costs and tax, shows what you keep, and plans your week around it. For immigrants who drive and deliver, in English and Bangla.", "RealHour গাড়ির খরচ ও কর বাদ দিয়ে দেখায় হাতে কত থাকে, আর সেই হিসাবে সপ্তাহ সাজায়। ড্রাইভার ও ডেলিভারি কর্মী অভিবাসীদের জন্য, বাংলা ও ইংরেজিতে।")}</p>
          <div className="mt-6 flex flex-wrap gap-3"><LinkBtn className="text-lg" href="/app?example=1">{L("Plan my week", "আমার সপ্তাহ সাজান")}</LinkBtn><a href="#calc" className="inline-flex min-h-12 items-center px-3 font-bold underline underline-offset-4">{L("Check one shift", "একটি শিফট যাচাই")}</a></div>
          <p className="mt-3 text-base text-[#c5d2dc]">{L("Free demo. No login, no name, no questions about your papers.", "ফ্রি ডেমো। লগইন নেই, নাম নেই, কাগজপত্রের প্রশ্ন নেই।")}</p></div>
        <div><div className="mb-3 grid grid-cols-3 gap-2" role="group" aria-label={L("Choose a sample shift", "নমুনা শিফট বাছুন")}>{OFFERS.map(([id, e, b], i) => <button key={id} type="button" aria-pressed={n === i} onClick={() => setN(i)} className={`min-h-12 rounded-lg border-2 px-1.5 py-1 text-base font-bold leading-tight ${n === i ? "border-road bg-road text-asphalt" : "border-[#53687a] hover:border-road"}`}>{L(e, b)}</button>)}</div>
          <Totem r={r} /></div>
      </div><div className="roadline" /></section>
      <div className="mx-auto max-w-6xl px-4">
        <p className="py-6 text-xl md:text-2xl">{L("In our sample figures, the airport hour shows more on the app but leaves less in your pocket than the LaGuardia morning. Higher pay, more empty miles. That is the trap RealHour makes visible.", "আমাদের নমুনায় এয়ারপোর্টের ঘণ্টায় অ্যাপ বেশি দেখায়, কিন্তু লাগার্ডিয়ার সকালের চেয়ে হাতে কম থাকে। আয় বেশি, খালি মাইলও বেশি। RealHour এই ফাঁদ দেখায়।")}</p>
        <section className="py-8"><h2>{L("Try it in 60 seconds", "৬০ সেকেন্ডে চেষ্টা করুন")}</h2>
          <ol className="mt-5 grid gap-6 md:grid-cols-4">{[["Say what you need", "কী দরকার বলুন", "An example is filled in. Press \"Make my plan\".", "উদাহরণ লেখা আছে। \"পরিকল্পনা বানান\" চাপুন।"], ["Pick a week", "সপ্তাহ বাছুন", "Plans are ranked by what you keep, with reasons.", "হাতে কত থাকে সেই ক্রমে, কারণসহ।"], ["A person checks", "মানুষ দেখেন", "Press \"Open it as the coach\", then \"Approve\".", "\"কোচ হিসেবে খুলুন\", তারপর \"অনুমোদন\" চাপুন।"], ["Add it to your calendar", "ক্যালেন্ডারে নিন", "You make the last choice, not the AI.", "শেষ সিদ্ধান্ত আপনার, AI-এর নয়।"]].map(([a, b, c, d], i) => <li key={a}><div className="roadline mb-3" /><span className="digits text-4xl text-route">{i + 1}</span><h3 className="mt-1">{L(a, b)}</h3><p>{L(c, d)}</p></li>)}</ol>
          <LinkBtn className="mt-6" href="/app?example=1">{L("Start with the example", "উদাহরণ দিয়ে শুরু")}</LinkBtn></section>
        <section className="grid gap-8 py-10 md:grid-cols-[1fr_1.2fr]"><h2 className="!text-3xl">{L("Three costs nobody shows on the app screen", "তিনটি খরচ অ্যাপে কেউ দেখায় না")}</h2>
          <dl className="space-y-5">{[["76¢", "is what the IRS lets you deduct for each business mile, July to December 2026. Many miles go unrecorded.", "প্রতি ব্যবসায়িক মাইলে IRS কর থেকে বাদ দিতে দেয়, জুলাই থেকে ডিসেম্বর ২০২৬। অনেক মাইল লেখাই হয় না।", "IRS", "https://www.irs.gov/tax-professionals/standard-mileage-rates"], ["34%", "of gig workers in one survey did not know they may owe tax four times a year.", "এক জরিপে গিগ কর্মী জানতেন না যে বছরে চারবার কর দিতে হতে পারে।", "Tax Foundation", "https://taxfoundation.org/research/all/federal/gig-economy-workers/"], ["86%", "of surveyed California drivers who do not speak English had been deactivated. For fluent speakers it was 61%.", "ক্যালিফোর্নিয়ার জরিপে ইংরেজি না জানা চালকের অ্যাকাউন্ট বন্ধ হয়েছে। সাবলীলদের ৬১%।", "Asian Law Caucus", "https://www.asianlawcaucus.org/news-resources/news/deactivation-crisis-among-ca-rideshare-drivers-first-time-survey"]].map(([k, e, b, s, u]) => <div key={k} className="grid grid-cols-[6.5rem_1fr] items-start gap-4 border-b border-line pb-4"><dt className="digits text-5xl leading-none">{k}</dt><dd className="text-lg">{L(e, b)} <a className="whitespace-nowrap text-base text-route underline" href={u} target="_blank" rel="noreferrer">{s}</a></dd></div>)}</dl></section>
      </div>
      <section id="calc" className="scroll-mt-14 bg-[#e3eaed] py-10"><div className="mx-auto max-w-6xl px-4"><h2 className="mb-5">{L("What did your last shift leave you?", "আপনার শেষ শিফটে কত থাকল?")}</h2><Calc /></div></section>
      <section className="mx-auto max-w-6xl px-4 pt-10"><h2>{L("Look around", "ঘুরে দেখুন")}</h2><ul className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">{PAGES.map(([h, a, b, c, d]) => <li key={h} className="border-b border-line"><Link href={h} className="block py-3 hover:bg-white"><b className="text-lg text-route underline underline-offset-4">{L(a, b)}</b><br />{L(c, d)}</Link></li>)}</ul></section>
    </>
  );
}
