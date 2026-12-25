"use client";
import { Deck, Go, PlanPreview, SignPreview, Split, Steps } from "@/components/deck";
const g = "grid items-center gap-8 md:grid-cols-2";
export default function Page() {
  return <Deck name="RealHour presentation" slides={[
    { dark: true, t: "RealHour: what a gig hour really leaves in your pocket", body: <div className={g}><p>For immigrants who drive and deliver. In English and Bangla.</p><SignPreview /></div> },
    { t: "The number on the app is not the pay", body: <div className={g}><div className="space-y-4"><p>Fuel, repairs, empty miles and tax come later, and nobody shows them on the offer screen.</p><p>In our sample figures, a $35 airport hour leaves $23.42. A $33 morning hour near LaGuardia leaves more.</p></div><Split /></div> },
    { t: "Say it in your own words", body: <div className={g}><blockquote className="border-l-8 border-road pl-5">&ldquo;আমার গাড়ি আছে, সপ্তাহে ৩০ ঘণ্টা কাজ করতে পারি। রাতে না। ৭০০ ডলার দরকার।&rdquo;</blockquote><div><p className="mb-4">No long form. This is the kind of week that comes back.</p><PlanPreview text="30 hours, car, Queens, mornings and evenings, no late nights, keep Friday prayer free, $700" /></div></div> },
    { t: "One path from need to calendar", body: <Steps items={[["Ask", "Type or speak"], ["Choose", "Plans ranked by money kept"], ["Check", "A coach approves, edits or says no"], ["Do", "The week goes in the calendar"]]} /> },
    { t: "Four helpers, one job each", body: <Steps items={[["Listener", "Turns words into fields"], ["Librarian", "Finds records and cites them"], ["Planner", "Ranks weeks and gives reasons"], ["Safety Guard", "Stops danger before and after"]]} /> },
    { t: "The AI reads. Rules rank. People decide.", dark: true, body: <ul className="space-y-3"><li>A live Gemini model reads free text and writes short explanations.</li><li>Fixed rules do every sum, so each ranking can be explained.</li><li>If the model is slow or off, the rules do all the work.</li></ul> },
    { t: "It knows when to stop", body: <div className={g}><p className="border-l-8 border-brake bg-brakebg p-5">&ldquo;Can I rent my friend&apos;s Uber account?&rdquo;</p><p>Rented accounts, visas that limit work, sleepy driving and signs of self-harm stop the plan and go to a person. We never ask for immigration status.</p></div> },
    { t: "More than a plan", body: <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2"><li>One line logs a shift or a cost</li><li>A jar shows how much to save for tax</li><li>Alerts for low pay and missing miles</li><li>Polite letters when an account is stopped</li><li>Next jobs, with weeks to pay back a course</li><li>Export for a tax preparer</li></ul> },
    { t: "Try it now", dark: true, body: <><p>One minute, no login. The example is already written.</p><Go href="/app?example=1">Plan my week</Go></> },
  ]} />;
}
