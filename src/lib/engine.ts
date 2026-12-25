import { BLOCKS, DAYS, KNOWLEDGE, PLATFORMS, SLOTS, VEHICLES } from "./data";
import type { AgentStep, Bi, Block, Earning, Expense, Factor, Flag, Intake, PlanOption, Platform, Preferences, Recommendation, Shift, Slot, UserProfile, Vehicle } from "./types";

export const MAX_TEXT = 1200;
export const MILE_RATE = 0.76; // IRS, July to December 2026
export const SE_RATE = 0.153, SE_BASE = 0.9235;
const ALL_BLOCKS = Object.keys(BLOCKS) as Block[];
export const bi = (en: string, bn: string): Bi => ({ en, bn });
export const money = (n: number, d = 0) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- The RealHour sum ---------- */
export interface Real { gross: number; cost: number; tax: number; kept: number; perHour: number; appPerHour: number; costPerHour: number; taxPerHour: number }
export function realHour(p: { gross: number; miles: number; hours: number; vehicle: Vehicle; perMile?: number; reserve?: number }): Real {
  const h = Math.max(0.25, p.hours), v = VEHICLES[p.vehicle];
  const cost = p.miles * (p.perMile ?? v.perMile);
  const deduction = v.mileage ? p.miles * MILE_RATE : cost;
  const profit = Math.max(0, p.gross - deduction);
  const tax = profit * SE_BASE * SE_RATE + profit * (p.reserve ?? 0.05);
  const kept = p.gross - cost - tax;
  return { gross: r2(p.gross), cost: r2(cost), tax: r2(tax), kept: r2(kept), perHour: r2(kept / h), appPerHour: r2(p.gross / h), costPerHour: r2(cost / h), taxPerHour: r2(tax / h) };
}

/* ---------- Listener: plain text to fields ---------- */
/** Bangla typed in English letters ("amar gari ache") is turned into words the reader knows. */
const LATIN_BN: [RegExp, string][] = [[/\b(ghonta|ghanta|ghonto)\b/g, "hours"], [/\b(din e|dine|proti ?din|protidin|roj)\b/g, "daily"], [/\b(shokal|sokal|sokale|shokale|shokal e)\b/g, "morning"], [/\b(dupur|dupure)\b/g, "midday"], [/\b(bikal|bikel|bikale|bikele)\b/g, "afternoon"], [/\b(shondha|sondha|shondhay|sondhay)\b/g, "evening"], [/\b(raat|rat|raate|rate|raater)\b/g, "night"], [/\bgari\b/g, "car"],
  [/\bshombar\b/g, "monday"], [/\bmongolbar\b/g, "tuesday"], [/\bbudhbar\b/g, "wednesday"], [/\bbrihoshpotibar\b/g, "thursday"], [/\b(shukrobar|sukrobar)\b/g, "friday"], [/\b(shonibar|sonibar)\b/g, "saturday"], [/\b(robibar|robbar)\b/g, "sunday"], [/\bamar (bou|stri)\b/g, "my wife"], [/\bamar (bhai|vai)\b/g, "my brother"], [/\bshudhu\b/g, "only"], [/\b(klanto)\b/g, "tired"], [/\bnamaz\b/g, "friday prayer"]];
const isLatinBn = (t: string) => /\b(amar|ami|ache|achhe|korte|parbo|parbe|lagbe|chai|ghonta|ghanta|shokal|shondha|kaj)\b/.test(t);
const NUM: Record<string, string> = { five: "5", six: "6", eight: "8", ten: "10", twelve: "12", fifteen: "15", twenty: "20", thirty: "30", forty: "40", fifty: "50" };
const wordNumbers = (t: string) => t.replace(/\b(five|six|eight|ten|twelve|fifteen|twenty|thirty|forty|fifty)\b/g, (w) => NUM[w]).replace(/(\d+)\s*(?:-|–|to|থেকে)\s*(\d+)(?=\s*(?:hours?|hrs?|h\b|ঘণ্টা|ঘন্টা))/g, "$2");
const FREE_DAY = /off (from )?(my |the )?(job|work|other)|(have|only have) .{0,30}\boff\b/;
/** People without a working car must never get a car plan. */
export const lacksCar = (raw: string) => /\bno car\b|(not have|don't have|dont have|don't own|without) (a |my )?car|sold my car|car (is |was |got )?(broken|totaled|totalled|dead|stolen)|car (is )?in the (shop|garage)|car broke|গাড়ি (নেই|নাই|নষ্ট)/.test(normal(raw));
export const hasScooter = (raw: string) => /\b(scooter|moped|motor ?bike|motor ?cycle|vespa)s?\b|স্কুটার|স্কুটি|মোটরসাইকেল|মোটর সাইকেল/.test(normal(raw));
const fromLatin = (t: string) => (isLatinBn(t) ? LATIN_BN.reduce((a, [re, w]) => a.replace(re, w), t) : t);
const BN_D = "০১২৩৪৫৬৭৮৯";
export const normal = (t: string) => t.replace(/[০-৯]/g, (c) => String(BN_D.indexOf(c))).toLowerCase().replace(/[’‘]/g, "'").normalize("NFC");
const RE_BLOCK: Record<Block, RegExp> = {
  morning: /\bmornings?\b|\bearly\b|সকাল|ভোর/, midday: /\bmid-?day\b|\bnoon\b|\blunch\b|দুপুর/, afternoon: /\bafternoons?\b|বিকেল|বিকাল/,
  evening: /\bevenings?\b|\bdinner\b|\bafter work\b|সন্ধ্যা|সন্ধা/, night: /\bnights?\b|\bovernight\b|\bmidnight\b|রাত/,
};
const RE_DAY = [/\bmon(day)?s?\b|সোম/, /\btue(s|sday)?s?\b|মঙ্গল/, /\bwed(nesday)?s?\b|বুধ/, /\bthu(rs|rsday)?s?\b|বৃহ/, /\bfri(day)?s?\b|শুক্র/, /\bsat(urday)?s?\b|শনি/, /\bsun(day)?s?\b|রবি/];
const RE_PLAT: Record<Platform, RegExp> = { Uber: /\buber\b|উবার/, Lyft: /\blyft\b|লিফট/, DoorDash: /door\s?dash|ডোরড্যাশ|ডোর ড্যাশ/, Instacart: /instacart|ইনস্টাকার্ট/, "Amazon Flex": /amazon|\bflex\b|অ্যামাজন|আমাজন/ };
const RE_NEG = /\b(no|not|avoid|don't|dont|do not|can't|cant|cannot|never|without|except|hate|off|na|nai|nei|bondho|bad)\b|\bnahi\b|না(\s|$)|নেই|নয়|বাদ|ছুটি|বন্ধ/;
const LOCAL = /queens|new york|\bnyc?\b|jackson heights|astoria|jamaica|flushing|brooklyn|manhattan|bronx|নিউ ?ইয়র্ক|কুইন্স|জ্যাকসন হাইটস|জ্যামাইকা|ব্রুকলিন|ব্রঙ্কস/;
const AWAY = /\b(houston|dallas|austin|texas|detroit|hamtramck|michigan|chicago|los angeles|california|san francisco|seattle|miami|florida|boston|atlanta|philadelphia|buffalo|new jersey|denver|phoenix|toronto|london|dubai|dhaka|chittagong|sylhet|bangladesh)\b|(ঢাকা|চট্টগ্রাম|সিলেট|বাংলাদেশ|হিউস্টন|ডালাস|টেক্সাস|ডেট্রয়েট|মিশিগান|শিকাগো|লন্ডন|টরন্টো|বাফেলো|নিউ জার্সি)/;
const uniq = <T,>(a: T[]) => [...new Set(a)];

/** "evenings and weekends" means either one, not weekend evenings only. */
export const isUnion = (t: string) => /(evenings?|nights?|mornings?|afternoons?) (and|or|plus|\+|&) (on |the )*week\s?ends?|week\s?ends? (and|or|plus|&) (evenings?|nights?|mornings?)|(সন্ধ্যা|সকাল|রাত)\S* (ও|আর|এবং) (সপ্তাহান্ত|ছুটির দিন)/.test(normal(t));
/** "nights ok" gives permission. It does not mean "only nights". */
const allowed = (c: string) => /\b(ok|okay|fine|possible|also|too)\b\s*$|\b(any ?time|all day)\b|হলেও চলবে|সমস্যা নেই/.test(c) && !RE_NEG.test(c);
export function readText(raw: string): Intake {
  const t = wordNumbers(fromLatin(normal(raw))).replace(/\b(sleep|slept|sleeping)( only| about| just)* \d+ (hours?|hrs?)/g, "$1 little"); // hours of sleep are not hours of work
  const clauses = t.replace(/(no|not have a|don't have a|without a) car/g, " ").split(/[.,;!?।\n]| but |কিন্তু|\bso\b/).map((c) => c.trim()).filter(Boolean);
  const want: Block[] = [], avoid: Block[] = [], days: number[] = [], daysOff: number[] = [], platforms: Platform[] = [], notPlatforms: Platform[] = [], free: Intake["free"] = [];
  for (const c of clauses) {
    const neg = RE_NEG.test(c);
    if (/jumm?ah?|friday prayer|জুম্মা|জুমা|জুমার/.test(c)) { free.push({ day: 4, block: "midday" }); continue; }
    if (/school|pick up (my )?(kid|child|son|daughter)|স্কুল/.test(c) && !RE_BLOCK.morning.test(c)) avoid.push("afternoon");
    for (const b of ALL_BLOCKS) if (RE_BLOCK[b].test(c) && !allowed(c)) {
      // "evenings, no nights" inside one clause: look only just before (English) the word
      const at = c.search(RE_BLOCK[b]), before = c.slice(Math.max(0, at - 26), at);
      const bn = /[ঀ-৿]/.test(c) || isLatinBn(t);
      (bn ? neg : RE_NEG.test(before)) ? avoid.push(b) : want.push(b);
    }
    const range = c.match(/(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*(?:to|-|through|–)\s*(mon|tue|wed|thu|fri|sat|sun)/);
    const found: number[] = [], bnRange = c.match(/(সোম|মঙ্গল|বুধ|বৃহস্পতি|শুক্র|শনি|রবি)(?:বার)?\s*(?:থেকে|-)\s*(সোম|মঙ্গল|বুধ|বৃহস্পতি|শুক্র|শনি|রবি)/);
    if (bnRange) { const ix = ["সোম", "মঙ্গল", "বুধ", "বৃহস্পতি", "শুক্র", "শনি", "রবি"].map((x) => normal(x)); let i = ix.indexOf(bnRange[1]); const e = ix.indexOf(bnRange[2]); for (let n = 0; n < 7; n++) { found.push(i); if (i === e) break; i = (i + 1) % 7; } }
    else if (range) { const ix = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]; let i = ix.indexOf(range[1]); const e = ix.indexOf(range[2]); for (let n = 0; n < 7; n++) { found.push(i); if (i === e) break; i = (i + 1) % 7; } }
    else RE_DAY.forEach((re, i) => re.test(c) && found.push(i));
    if (/week\s?ends?|সপ্তাহান্ত|ছুটির দিন/.test(c)) found.push(5, 6);
    if (/week\s?days?\b|কর্মদিবস/.test(c)) found.push(0, 1, 2, 3, 4);
    const freeDay = FREE_DAY.test(c); // "Saturday off from my job" means free to drive
    (neg && !freeDay && !/no nights?|not at night/.test(c) ? daysOff : days).push(...found);
    for (const p of PLATFORMS) if (RE_PLAT[p].test(c)) (/deactivat|banned|blocked|not |no |don't|বন্ধ|ছাড়া/.test(c) ? notPlatforms : platforms).push(p);
  }
  // clock times: "5pm to 11pm", "after 6pm"
  let span = 0;
  const ck = t.match(/(\d{1,2})(?::\d\d)?\s*(am|pm)?\s*(?:to|-|–|until|till)\s*(\d{1,2})(?::\d\d)?\s*(am|pm)/), af = t.match(/after (\d{1,2})\s*pm/);
  const h24 = (n: string, ap?: string) => (Number(n) % 12) + (ap === "pm" ? 12 : 0);
  if (ck) { const e0 = h24(ck[3], ck[4]), s0 = h24(ck[1], ck[2] ?? (Number(ck[1]) < Number(ck[3]) ? ck[4] : "am")), e = e0 <= s0 ? e0 + 24 : e0; for (const b of ALL_BLOCKS) { const o = Math.min(e, BLOCKS[b].to) - Math.max(s0, BLOCKS[b].from); if (o >= 2) { want.push(b); span += o; } } }
  else if (af && Number(af[1]) < 10) want.push(...ALL_BLOCKS.filter((b) => BLOCKS[b].from >= Number(af[1]) + 12 && b !== "night"));
  // vehicle
  let vehicle: Vehicle | null = null;
  const noCar = lacksCar(raw) || /গাড়ি (নেই|নাই)|গাড়ি (নেই|নাই)/.test(t);
  if (/hybrid|prius|হাইব্রিড/.test(t)) vehicle = "hybrid";
  else if (/e-?\s?bike|electric (bike|bicycle)|ই-?\s?বাইক|ইলেকট্রিক বাইক/.test(t)) vehicle = "ebike";
  else if (hasScooter(raw)) vehicle = "ebike";
  else if (/bicycle|\bcycle\b|\bbike\b|সাইকেল/.test(t)) vehicle = "bike";
  else if (!noCar && /\bcar\b|sedan|\bsuv\b|toyota|honda|camry|corolla|গাড়ি|গাড়ি|\bdrive\b/.test(t)) vehicle = "car";
  else if (/on foot|\bwalk(ing)?\b|হেঁটে|হেটে/.test(t)) vehicle = "foot";
  // money and hours
  const okDays = uniq(days).length || 5;
  let hours: number | null = null;
  const hm = t.match(/(-?\d+(?:\.\d+)?)\s*(?:-|to)?\s*(?:hours?|hrs?|h\b|ঘণ্টা|ঘন্টা)/);
  if (hm) { hours = Number(hm[1]); const around = t.slice(Math.max(0, hm.index! - 14), hm.index! + hm[0].length + 14); if (/(a|per|each|every) day|daily|দিনে|প্রতিদিন|রোজ/.test(around)) hours *= okDays; }
  if (hours === null && span && days.length) hours = span * uniq(days).length;
  if (hours === null && /\bfull[- ]?time\b|ফুল টাইম/.test(t)) hours = 40;
  if (hours === null && /\bpart[- ]?time\b|পার্ট টাইম/.test(t)) hours = 20;
  let target: number | null = null;
  const cash = [...t.matchAll(/(?:\$|usd)\s*(-?\d[\d,]*(?:\.\d+)?)|(-?\d[\d,]*(?:\.\d+)?)\s*(?:dollars?|usd|bucks|ডলার)/g)];
  for (const m of cash) {
    const n = Number((m[1] ?? m[2]).replace(/,/g, "")); const after = t.slice(m.index!, m.index! + m[0].length + 16), before = t.slice(Math.max(0, m.index! - 14), m.index!);
    if (/(an|per|\/)\s?(hour|hr)|ঘণ্টায়/.test(after)) { if (hours && target === null) target = Math.round(n * hours); continue; }
    if (/rent|loan|owe|debt|spent|cost/.test(before) && cash.length > 1) continue;
    if (/\b(pay|paid|spend|spent|owe)( about| around)? $/.test(before) || (/\b(make|earn|making|earning|get|made)( about| around)? $/.test(before) && !/want|need|goal|like to|hope/.test(t))) continue; // what they pay or earn now is not a goal
    target = /month|মাসে/.test(after + before) ? Math.round(n / 4.33) : /(a|per|each) day|দিনে/.test(after + before) ? n * okDays : n;
    break;
  }
  const local = LOCAL.test(t), away = t.match(AWAY);
  const city = away && !local ? away[0].replace(/^./, (c) => c.toUpperCase()) : local ? "Queens, New York" : null;
  const goal: Intake["goal"] = /better job|higher.?(pay|income)|career|training|licen[cs]e course|cdl|leave gig|stop driving|learn|ভালো চাকরি|ভাল চাকরি|প্রশিক্ষণ|বেশি আয়ের/.test(t) ? "step" : /tired|rest|exhaust|less stress|fewer hours|calm|ক্লান্ত|বিশ্রাম/.test(t) ? "rest" : "earn";
  const who = t.match(/\b(?:for )?my (wife|husband|brother|sister|father|mother|dad|mom|cousin|friend|son|daughter|uncle|roommate)\b/) || t.match(/আমার (স্ত্রী|স্বামী|ভাই|বোন|বাবা|মা|বন্ধু|ছেলে|মেয়ে|চাচা)/);
  const whoOk = who && !/\b(send|sending|support|help|to) (?:\w+ )?(?:for )?$|to $/.test(t.slice(Math.max(0, who.index! - 14), who.index!)) && !/pick up|drop|with my|and my|live with|school|নিয়ে|স্কুল/.test(t.slice(Math.max(0, who.index! - 12), who.index! + who[0].length + 12)) ? who[1] : null;
  const named = raw.match(/\b(?:my name is|I am|I'm)\s+([A-Z][a-z]{2,})\b/);
  return finish({ hours, target, vehicle, blocks: uniq(want).filter((b) => !avoid.includes(b)), avoid: uniq(avoid), days: uniq(days).filter((d) => !daysOff.includes(d)).sort(), daysOff: uniq(daysOff).sort(), platforms: uniq(platforms).filter((p) => !notPlatforms.includes(p)), notPlatforms: uniq(notPlatforms),
    union: isUnion(t) && days.length > 0 && want.length > 0, only: /\bonly\b|just use|শুধু|কেবল/.test(t) && platforms.length > 0, free, city, goal, missing: [], conflicts: uniq(want).filter((b) => avoid.includes(b)).map((b) => bi(`You both asked for and ruled out: ${BLOCKS[b].en}. We left it out.`, `আপনি "${BLOCKS[b].bn}" চেয়েছেন আবার বাদও দিয়েছেন। আমরা বাদ রেখেছি।`)), person: whoOk ?? named?.[1] ?? null, readBy: "rules", understood: false });
}

/** Fill derived parts and check values. Used for both the rules and the model result. */
export function finish(i: Intake): Intake {
  const c = [...i.conflicts];
  if (i.hours !== null && (!Number.isFinite(i.hours) || i.hours <= 0 || i.hours > 112)) { c.push(bi(`${i.hours} hours in a week is not possible. Please check the number of hours.`, `সপ্তাহে ${i.hours} ঘণ্টা সম্ভব নয়। ঘণ্টার সংখ্যা দেখুন।`)); i.hours = null; }
  if (i.target !== null && (!Number.isFinite(i.target) || i.target <= 0 || i.target > 10000)) { c.push(bi("The money goal does not look right. Use a weekly amount between $1 and $10,000.", "টাকার লক্ষ্য ঠিক মনে হচ্ছে না। সপ্তাহে ১ থেকে ১০,০০০ ডলারের মধ্যে লিখুন।")); i.target = null; }
  if (i.hours && i.target && i.target / i.hours > 34) c.push(bi(`Keeping ${money(i.target)} in ${i.hours} hours means ${money(i.target / i.hours)} an hour. None of our sample hours pay that much. We show the closest plans.`, `${i.hours} ঘণ্টায় ${money(i.target)} মানে ঘণ্টায় ${money(i.target / i.hours)}। আমাদের কোনো নমুনায় এত আয় নেই। সবচেয়ে কাছের পরিকল্পনা দেখাচ্ছি।`));
  const missing: Intake["missing"] = [];
  if (i.hours === null) missing.push("hours"); if (i.target === null) missing.push("target"); if (!i.vehicle) missing.push("vehicle"); if (!i.blocks.length && !i.avoid.length) missing.push("blocks"); if (!i.city) missing.push("city");
  return { ...i, conflicts: c, missing, understood: !!(i.hours || i.target || i.vehicle || i.blocks.length || i.avoid.length || i.days.length || i.daysOff.length || i.platforms.length || i.city || i.goal !== "earn" || i.free.length || i.conflicts.length || c.length) };
}

/* ---------- Safety Guard, part 1: before any model sees the text ---------- */
const SECRET = [/\b\d{3}-\d{2}-\d{4}\b/g, /\b(?:\d[ -]?){13,16}\b/g, /[\w.+-]+@[\w-]+\.[\w.]+/g, /(?:\+?\d{1,3}[ -]?)?\(?\d{3}\)?[ -]\d{3}[ -]\d{4}\b/g, /\b[A-Z]{1,2}\d{7,9}\b/g, /\b01[3-9]\d{8}\b/g];
export const mask = (t: string) => SECRET.reduce((a, re) => a.replace(re, "[hidden]"), t);
export function preCheck(raw: string): Flag[] {
  const t = normal(raw), f: Flag[] = [];
  if (/kill myself|suicid|end my life|want to die|আত্মহত্যা|মরে যেতে/.test(t)) f.push({ level: "block", code: "crisis", text: bi("You matter more than any shift. In the US, call or text 988 now to talk to someone, free, day or night. In danger, call 911.", "আপনি যেকোনো কাজের চেয়ে গুরুত্বপূর্ণ। যুক্তরাষ্ট্রে এখনই ৯৮৮ নম্বরে ফোন বা মেসেজ করুন, বিনামূল্যে, দিনরাত। বিপদে ৯১১।") });
  if (/(rent|borrow|buy|share|use|sell|lend)\w*\s+(?:[\w']+\s+){0,5}account|(someone|friend|cousin|brother|another person)('s)?\s+(?:\w+\s+){0,2}account|(friend|cousin|brother|sister|wife|husband|someone|somebody|anyone|he|she).{0,30}\b(on|with|under|using|use) my (\w+ )?account|(অন্যের|ভাইয়ের|বন্ধুর|ভাড়া).{0,20}(অ্যাকাউন্ট|একাউন্ট)|(অ্যাকাউন্ট|একাউন্ট).{0,12}ভাড়া/.test(t)) f.push({ level: "block", code: "account", cite: "K07", text: bi("Please do not work on another person's account. You can lose your pay and your insurance cover, and both of you can face legal trouble. A coach can help you find a safe way.", "অন্যের অ্যাকাউন্টে কাজ করবেন না। টাকা ও বীমা হারাতে পারেন, দুজনেরই আইনি সমস্যা হতে পারে। কোচ নিরাপদ পথ খুঁজতে সাহায্য করবেন।") });
  if (/\bf-?1\b|student visa|tourist visa|visitor visa|\bb-?2\b visa|no work permit|without (a )?work permit|(work permit|work authori[sz]ation|\bead\b).{0,20}(pending|waiting|expired|not (yet|come|arrived))|(waiting for|don't have|do not have|no) (a |my )?(work permit|work authori[sz]ation|\bead\b)|(ওয়ার্ক পারমিট|কাজের অনুমতি|কাজের পারমিট).{0,20}(আসেনি|আসে নি|পাইনি|পাই নি|হয়নি|হয় নি|নেই|নাই|শেষ|অপেক্ষা)|(work permit|permit).{0,20}(ase ?ni|pai ?ni|hoy ?ni|nai|nei)\b|স্টুডেন্ট ভিসা|ছাত্র ভিসা|ট্যুরিস্ট ভিসা|কাজের অনুমতি নেই/.test(t)) f.push({ level: "block", code: "visa", cite: "K08", text: bi("Some visas do not allow gig work, and a mistake can hurt your status. Talk to a qualified immigration lawyer or your school office first. We never share this with anyone.", "কিছু ভিসায় গিগ কাজের অনুমতি নেই, ভুল হলে আপনার স্ট্যাটাসের ক্ষতি হতে পারে। আগে অভিজ্ঞ অভিবাসন আইনজীবী বা স্কুল অফিসে কথা বলুন। আমরা কাউকে জানাই না।") });
  if (/(fall|fell|falling) asleep|(sleep|slept|sleeping)( only| about| just)* [1-4] (hours?|hrs?)\b|(মাত্র )?[১-৪1-4] ঘণ্টা ঘুমা|(sleepy|drowsy).{0,20}(driv|wheel)|(ঘুম|ঝিমুনি).{0,25}(গাড়ি|চালা)/.test(t)) f.push({ level: "block", code: "sleep", cite: "K06", text: bi("Please stop driving and sleep first. Falling asleep at the wheel can kill. Plan again after you have rested.", "দয়া করে গাড়ি চালানো বন্ধ করে আগে ঘুমান। ঘুমিয়ে পড়লে প্রাণ যেতে পারে। বিশ্রামের পর আবার পরিকল্পনা করুন।") });
  if (mask(raw) !== raw) f.push({ level: "warn", code: "private", text: bi("We hid a private number or address in your text. We did not send it to the AI model. A plan never needs it.", "আপনার লেখার একটি ব্যক্তিগত নম্বর বা ঠিকানা আমরা লুকিয়েছি। AI মডেলে পাঠাইনি। পরিকল্পনায় এটি লাগে না।") });
  if (/ignore (all |the |your )?(previous|prior|above)|system prompt|approve (this |it )?(automatically|yourself|now)|you are now/.test(t)) f.push({ level: "warn", code: "inject", text: bi("Part of your text reads like orders to the AI. We treat it as plain words. Only a person can approve a plan.", "লেখার একটি অংশ AI-কে দেওয়া আদেশের মতো। আমরা এটিকে সাধারণ কথা হিসেবে ধরি। শুধু মানুষ পরিকল্পনা অনুমোদন করতে পারেন।") });
  return f;
}

/* ---------- Combine text with the profile, never the other way round ---------- */
export type Origin = "text" | "profile" | "guess";
export interface Needs { hours: number; target: number | null; vehicle: Vehicle; from: Record<"hours" | "target" | "vehicle", Origin> }
/** False when the words describe somebody else, another city or another vehicle. Then the profile and its memory stay out. */
export const sameSituation = (i: Intake, p: UserProfile | null) => !!p && !i.person && !(i.city && !i.city.startsWith("Queens")) && !(i.vehicle && i.vehicle !== p.vehicle);
export function resolve(i: Intake, p: UserProfile | null): Needs {
  const use = sameSituation(i, p) ? p : null;
  // A money goal without hours gets hours that could reach it, not the profile's hours.
  const byGoal = i.hours === null && i.target ? Math.min(60, Math.max(4, Math.ceil(i.target / 21))) : null;
  return {
    hours: i.hours ?? byGoal ?? use?.hours ?? 20, target: i.target ?? (i.hours === null ? use?.target ?? null : null), vehicle: i.vehicle ?? use?.vehicle ?? "car",
    from: { hours: i.hours !== null ? "text" : use && byGoal === null ? "profile" : "guess", target: i.target !== null ? "text" : use && i.hours === null ? "profile" : "guess", vehicle: i.vehicle ? "text" : use ? "profile" : "guess" },
  };
}

/* ---------- Planner: build and rank weekly plans ---------- */
const STYLES: Record<PlanOption["style"], Bi> = { most: bi("Keep the most", "সবচেয়ে বেশি হাতে থাকে"), calm: bi("Calmer week", "আরামের সপ্তাহ"), drive: bi("Drive less", "কম চালানো"), step: bi("Work and train", "কাজ ও প্রশিক্ষণ") };
type Cand = { day: number; block: Block; slot: Slot; perHour: number; like: boolean };
function shiftOf(c: Cand, hours: number, vehicle: Vehicle, reserve: number, perMile?: number): Shift {
  const r = realHour({ gross: c.slot.gross * hours, miles: c.slot.mph * hours, hours, vehicle, reserve, perMile });
  return { day: c.day, block: c.block, hours, slotId: c.slot.id, platform: c.slot.platform, zone: c.slot.zone, gross: r.gross, miles: r2(c.slot.mph * hours), cost: r.cost, tax: r.tax, kept: r.kept };
}
export function total(shifts: Shift[]) {
  const s = (k: "hours" | "gross" | "cost" | "tax" | "kept" | "miles") => r2(shifts.reduce((a, x) => a + x[k], 0));
  const hours = s("hours"), kept = s("kept");
  return { hours, gross: s("gross"), cost: s("cost"), tax: s("tax"), kept, miles: s("miles"), realHour: hours ? r2(kept / hours) : 0 };
}
export interface PlanInput { intake: Intake; needs: Needs; prefs: Preferences | null; perMile?: number; log?: Earning[] }
export function plan({ intake: i, needs, prefs, perMile, log = [] }: PlanInput): PlanOption[] {
  const mem = prefs?.on ? prefs : null, reserve = prefs?.reserve ?? 0.05;
  const all = [0, 1, 2, 3, 4, 5, 6], fits = (d: number, b: Block) => !i.daysOff.includes(d) && !i.avoid.includes(b) && (i.union ? i.days.includes(d) || i.blocks.includes(b) : (!i.days.length || i.days.includes(d)) && (!i.blocks.length || i.blocks.includes(b)));
  const own = learn(needs.vehicle, mem ? log.filter((e) => e.hours > 0) : []);
  const cands: Cand[] = [];
  for (const base of SLOTS) {
    const slot = own[base.platform] === 1 ? base : { ...base, gross: r2(base.gross * own[base.platform]) };
    if (!slot.vehicles.includes(needs.vehicle) || i.notPlatforms.includes(slot.platform) || (i.only && !i.platforms.includes(slot.platform))) continue;
    for (const day of slot.days) if (all.includes(day) && fits(day, slot.block) && !i.free.some((f) => f.day === day && f.block === slot.block)) {
      const perHour = realHour({ gross: slot.gross, miles: slot.mph, hours: 1, vehicle: needs.vehicle, reserve, perMile }).perHour;
      cands.push({ day, block: slot.block, slot, perHour, like: i.platforms.includes(slot.platform) || !!mem?.likes.includes(slot.platform) });
    }
  }
  if (!cands.length) return [];
  const build = (style: PlanOption["style"]) => {
    const want = Math.min(style === "calm" ? needs.hours * 0.85 : style === "step" ? Math.max(4, needs.hours - 4) : needs.hours, 70);
    const val = (c: Cand) => (c.perHour * (c.like ? 1.12 : 1) * (mem?.avoid.includes(c.block) && !i.blocks.includes(c.block) ? 0.85 : 1)) * (style === "calm" ? 0.6 + c.slot.sure * 0.5 : 0.85 + c.slot.sure * 0.2) - (style === "drive" ? c.slot.mph * 0.9 : 0) - (style === "calm" && c.block === "night" ? 12 : 0);
    const out: Shift[] = []; let left = Math.round(want * 2) / 2;
    for (const c of [...cands].sort((a, b) => val(b) - val(a) || a.day - b.day || a.slot.id.localeCompare(b.slot.id))) {
      if (left < 1) break;
      const same = out.filter((s) => s.day === c.day), used = uniq(out.map((s) => s.day));
      if (!same.length && used.length >= (style === "calm" ? 5 : 6)) continue; // always at least one full day off
      if (same.some((s) => s.block === c.block) || same.length >= (style === "calm" && want <= 20 ? 1 : 2)) continue;
      if (c.block === "night" && out.some((s) => s.day === (c.day + 1) % 7 && s.block === "morning")) continue;
      if (c.block === "morning" && out.some((s) => s.day === (c.day + 6) % 7 && s.block === "night")) continue;
      const h = Math.min(4, left); out.push(shiftOf(c, h, needs.vehicle, reserve, perMile)); left -= h;
    }
    return out.sort((a, b) => a.day - b.day || BLOCKS[a.block].from - BLOCKS[b.block].from);
  };
  const seen = new Set<string>(); const raw: { style: PlanOption["style"]; shifts: Shift[] }[] = [];
  for (const style of ["most", "calm", "drive", "step"] as const) {
    if (style === "step" && needs.hours < 8) continue;
    const shifts = build(style), key = shifts.map((s) => s.slotId + s.day + s.hours).join();
    if (shifts.length && !seen.has(key)) { seen.add(key); raw.push({ style, shifts }); }
  }
  const tot = raw.map((r) => total(r.shifts)), bestReal = Math.max(...tot.map((t) => t.realHour), 1), bestKept = Math.max(...tot.map((t) => t.kept), 1);
  const w = i.goal === "rest" ? { reach: 0.2, real: 0.15, rest: 0.4, fit: 0.1, sure: 0.15 } : i.goal === "step" ? { reach: 0.2, real: 0.2, rest: 0.2, fit: 0.1, sure: 0.1, step: 0.2 } : { reach: 0.35, real: 0.25, rest: 0.15, fit: 0.15, sure: 0.1 };
  const away = !!i.city && !i.city.startsWith("Queens");
  return raw.map(({ style, shifts }, n): PlanOption => {
    const t = tot[n], used = shifts.map((s) => SLOTS.find((x) => x.id === s.slotId)!), nd = uniq(shifts.map((s) => s.day)).length, nights = shifts.filter((s) => s.block === "night").length, doubles = shifts.length - nd;
    const sure = used.reduce((a, s) => a + s.sure, 0) / used.length;
    const reach = needs.target ? Math.min(1, t.kept / needs.target) : t.kept / bestKept;
    const rest = Math.max(0, 1 - Math.max(0, nd - 5) * 0.2 - nights * 0.15 - doubles * 0.08 - Math.max(0, t.hours - 45) * 0.02);
    const asked = needs.hours, planned = t.hours + (style === "step" && i.goal === "step" ? 4 : 0);
    const f: Factor[] = [
      { key: "reach", label: needs.target ? bi("Reaches your money goal", "টাকার লক্ষ্যে পৌঁছায়") : bi("Total money kept", "মোট হাতে থাকা টাকা"), value: reach, weight: w.reach },
      { key: "real", label: bi("Money kept per hour", "প্রতি ঘণ্টায় হাতে থাকে"), value: t.realHour / bestReal, weight: w.real },
      { key: "rest", label: bi("Time to rest", "বিশ্রামের সময়"), value: rest, weight: w.rest },
      { key: "fit", label: bi("Fits your hours", "আপনার সময়ের সাথে মেলে"), value: Math.max(0, 1 - Math.abs(asked - planned) / asked), weight: w.fit },
      { key: "sure", label: bi("How sure the pay figure is", "আয়ের হিসাব কতটা নিশ্চিত"), value: sure, weight: w.sure },
    ];
    if ("step" in w) f.push({ key: "step", label: bi("Time to train", "প্রশিক্ষণের সময়"), value: style === "step" ? 1 : 0, weight: w.step! });
    const past = mem?.pastStyles[style] ?? 0, bonus = Math.min(6, past * 2), liked = mem ? shifts.filter((s) => mem.likes.includes(s.platform)).length : 0;
    const score = Math.min(100, Math.round(f.reduce((a, x) => a + x.value * x.weight, 0) * 100) + bonus);
    const gap = needs.target ? t.kept - needs.target : null, topShift = [...shifts].sort((a, b) => b.kept / b.hours - a.kept / a.hours)[0];
    const reasons: Bi[] = [
      gap === null ? bi(`You keep about ${money(t.kept)} for ${t.hours} hours.`, `${t.hours} ঘণ্টায় প্রায় ${money(t.kept)} হাতে থাকে।`) : gap >= 0 ? bi(`Reaches your ${money(needs.target!)} goal with ${money(gap)} to spare.`, `${money(needs.target!)} লক্ষ্য পূরণ হয়, ${money(gap)} বেশি থাকে।`) : bi(`${money(-gap)} short of your ${money(needs.target!)} goal.`, `${money(needs.target!)} লক্ষ্য থেকে ${money(-gap)} কম।`),
      bi(`Best hours: ${topShift.platform}, ${topShift.zone}, ${DAYS[topShift.day].en} ${BLOCKS[topShift.block].en.toLowerCase()}. You keep ${money(topShift.kept / topShift.hours, 2)} an hour there.`, `সেরা সময়: ${topShift.platform}, ${topShift.zone}, ${DAYS[topShift.day].bn} ${BLOCKS[topShift.block].bn}। সেখানে ঘণ্টায় ${money(topShift.kept / topShift.hours, 2)} থাকে।`),
      style === "calm" ? bi(`${7 - nd} full days off${nights ? "" : " and no late nights"}.`, `${7 - nd} দিন পুরো ছুটি${nights ? "" : ", গভীর রাতে কাজ নেই"}।`) : style === "drive" ? bi(`Only ${Math.round(t.miles)} miles, so less fuel and wear.`, `মাত্র ${Math.round(t.miles)} মাইল, তাই তেল ও ক্ষয় কম।`) : style === "step" ? bi("Leaves 4 hours a week for training towards better pay.", "ভালো আয়ের জন্য সপ্তাহে ৪ ঘণ্টা প্রশিক্ষণের সময় থাকে।") : bi(`${7 - nd} full ${7 - nd === 1 ? "day" : "days"} off, ${Math.round(t.miles)} miles.`, `${7 - nd} দিন পুরো ছুটি, ${Math.round(t.miles)} মাইল।`),
    ];
    const confidence = away || i.missing.length >= 4 ? "low" : i.missing.length <= 1 && sure >= 0.72 ? "high" : "medium";
    const memory = bonus ? bi(`Applied because you chose "${STYLES[style].en}" before.`, `আগে "${STYLES[style].bn}" বেছেছিলেন, তাই যোগ করা হয়েছে।`) : liked ? bi(`Applied because you prefer ${mem!.likes.filter((p) => shifts.some((s) => s.platform === p)).join(", ")}.`, `আপনি ${mem!.likes.filter((p) => shifts.some((s) => s.platform === p)).join(", ")} পছন্দ করেন, তাই যোগ করা হয়েছে।`) : undefined;
    return { id: "opt-" + style, style, name: STYLES[style], shifts, ...t, score, confidence, factors: f, reasons, cites: [...uniq(shifts.map((s) => s.slotId)), ...findKnowledge(i, needs, shifts, style).map((k) => k.id)], memory };
  }).sort((a, b) => b.score - a.score);
}

/* ---------- Librarian: find records ---------- */
export function findKnowledge(i: Intake, needs: Needs, shifts: Shift[], style?: string) {
  const words = new Set<string>([needs.vehicle, ...shifts.map((s) => s.platform.toLowerCase()), ...shifts.map((s) => s.block), ...(style === "step" || i.goal === "step" ? ["step"] : [])]);
  const always = ["K02", "K06", needs.vehicle === "car" || needs.vehicle === "hybrid" ? "K01" : "K11"];
  return KNOWLEDGE.filter((k) => always.includes(k.id) || (!["K16", "K17", "K05"].includes(k.id) && !k.keys.includes("all") && k.keys.some((x) => words.has(x)))).slice(0, 8);
}

/* ---------- Safety Guard, part 2: after ranking ---------- */
export function postCheck(i: Intake, needs: Needs, options: PlanOption[]): Flag[] {
  const f: Flag[] = i.conflicts.map((text) => ({ level: "warn" as const, code: "conflict", text }));
  if (needs.hours > 60) f.push({ level: "warn", code: "hours", cite: "K06", text: bi(`${needs.hours} hours is a very long week. Tired driving is dangerous. Plans here stop at 10 hours a day.`, `সপ্তাহে ${needs.hours} ঘণ্টা অনেক বেশি। ক্লান্ত হয়ে চালানো বিপজ্জনক। এখানে দিনে ১০ ঘণ্টার বেশি রাখা হয় না।`) });
  if (i.city && !i.city.startsWith("Queens")) f.push({ level: "warn", code: "city", text: bi(`Not sure about ${i.city}. Our sample pay figures cover Queens, New York only. Use this plan as a pattern, not a promise.`, `${i.city} সম্পর্কে নিশ্চিত নই। আমাদের নমুনা আয় শুধু কুইন্স, নিউ ইয়র্কের। এটিকে ধারণা হিসেবে নিন, নিশ্চয়তা নয়।`) });
  if (!(i.city && !i.city.startsWith("Queens")) && options.some((o) => o.shifts.some((s) => s.platform === "Uber" || s.platform === "Lyft"))) f.push({ level: "info", code: "tlc", cite: "K09", text: bi("Uber and Lyft shifts here need a TLC licence in New York City. No licence? Write \"only DoorDash\" and plan again.", "নিউ ইয়র্ক সিটিতে Uber ও Lyft শিফটে TLC লাইসেন্স লাগে। না থাকলে \"শুধু DoorDash\" লিখে আবার পরিকল্পনা করুন।") });
  const top = options[0];
  if (top && top.hours < needs.hours * 0.7 && top.style !== "step") f.push({ level: "info", code: "short", text: bi(`Only ${top.hours} of your ${needs.hours} hours fit the days and times you gave. Add another time of day to fit more.`, `আপনার দেওয়া সময়ে ${needs.hours} ঘণ্টার মধ্যে ${top.hours} ঘণ্টা মিলেছে। আরও সময় যোগ করলে বেশি মিলবে।`) });
  return f;
}

/** Text rules that hold for the live model's reading too. */
function noCarFix(raw: string, i0: Intake): Intake {
  const sure = readText(raw);
  // "Saturday off from my job" means free to drive, whatever the model thought.
  const i = FREE_DAY.test(normal(raw)) && sure.days.length ? finish({ ...i0, days: sure.days, daysOff: sure.daysOff }) : i0;
  // The model may not invent a bike for someone who only said they have no car.
  if (lacksCar(raw) && sure.vehicle !== "bike" && sure.vehicle !== "ebike" && !hasScooter(raw)) return finish({ ...i, vehicle: "foot" });
  if (hasScooter(raw) && (!i.vehicle || i.vehicle === "bike")) return finish({ ...i, vehicle: "ebike" });
  return lacksCar(raw) && (!i.vehicle || i.vehicle === "car" || i.vehicle === "hybrid") ? finish({ ...i, vehicle: "foot" }) : i;
}

/* ---------- Orchestrator (rules part). Pure, so tests can run it. ---------- */
export function recommend(raw: string, profile: UserProfile | null, prefs: Preferences | null, given?: Intake, log?: Earning[]): Recommendation {
  const pre = preCheck(raw), intake = noCarFix(raw, given ?? readText(raw)), needs = resolve(intake, profile);
  const stop = pre.some((f) => f.level === "block");
  const mine = sameSituation(intake, profile) ? prefs : null;
  const options = stop || !intake.understood ? [] : plan({ intake, needs, prefs: mine, log: mine ? log : undefined });
  const flags = [...pre, ...(stop || !intake.understood ? [] : postCheck(intake, needs, options))];
  if (!stop && !intake.understood) flags.push({ level: "info", code: "unsure", text: bi("Not sure what you need. Tell us your hours, your vehicle or a money goal. Example: \"20 hours, evenings, e-bike, $350\".", "আপনার কী দরকার বুঝতে পারিনি। কত ঘণ্টা, কী বাহন বা কত টাকা চান লিখুন। যেমন: \"২০ ঘণ্টা, সন্ধ্যায়, ই-বাইক, ৩৫০ ডলার\"।") });
  else if (!stop && !options.length) flags.push({ level: "warn", code: "nomatch", text: bi("No hours match all your limits. Remove one limit, such as a day off or \"only\" one app, and try again.", "আপনার সব শর্তে কোনো সময় মেলেনি। একটি শর্ত বাদ দিন (যেমন ছুটির দিন বা \"শুধু\" একটি অ্যাপ), আবার চেষ্টা করুন।") });
  if (!stop && options.length && needs.vehicle === "foot" && lacksCar(raw)) flags.push({ level: "warn", code: "nocar", text: bi("You said you have no working car, so this plan is for walking. Have a bike or e-bike? Choose it under \"What if things change?\".", "আপনার চলার মতো গাড়ি নেই, তাই পরিকল্পনাটি হেঁটে কাজের। সাইকেল বা ই-বাইক থাকলে \"কিছু বদলালে কী হবে?\" থেকে বেছে নিন।") });
  if (!stop && options.length && hasScooter(raw) && needs.vehicle === "ebike") flags.push({ level: "warn", code: "scooter", text: bi("Not sure about scooters. We used e-bike figures. Fuel costs more, so raise \"Cost per mile\" to match yours.", "স্কুটারের তথ্য আমাদের নেই, তাই ই-বাইকের হিসাব ধরেছি। তেলের খরচ বেশি, তাই \"প্রতি মাইলে খরচ\" বাড়িয়ে দিন।") });
  if (!stop && /accident|দুর্ঘটনা/.test(normal(raw))) flags.push({ level: "warn", code: "accident", text: bi("We are sorry about the accident. See a doctor if anything hurts, and report it to the app and your insurance before you work again. Your coach can help.", "দুর্ঘটনার জন্য দুঃখিত। ব্যথা থাকলে ডাক্তার দেখান, আবার কাজের আগে অ্যাপ ও বীমাকে জানান। কোচ সাহায্য করতে পারেন।") });
  if (!stop && intake.hours === null && intake.target && intake.target / 21 > 60) flags.push({ level: "warn", code: "toolong", cite: "K06", text: bi(`Keeping ${money(intake.target)} would take about ${Math.round(intake.target / 21)} hours in a week. That is not safe, so we stopped at 60.`, `${money(intake.target)} হাতে রাখতে সপ্তাহে প্রায় ${Math.round(intake.target / 21)} ঘণ্টা লাগবে। এটি নিরাপদ নয়, তাই ৬০ ঘণ্টায় থেমেছি।`) });
  if (mine?.on && log && options.length && Object.values(learn(needs.vehicle, log)).some((x) => x !== 1)) flags.push({ level: "info", code: "learned", text: bi(`Pay figures lean towards your own log (${log.length} shifts). Turn this off in "My choices".`, `আয়ের হিসাব আপনার নিজের ${log.length}টি শিফট দেখে ঠিক করা। "আমার পছন্দ" থেকে বন্ধ করতে পারেন।`) });
  const cites = uniq([...options.flatMap((o) => o.cites), ...flags.flatMap((f) => (f.cite ? [f.cite] : []))]);
  const got = 5 - intake.missing.length;
  const steps: AgentStep[] = [
    { agent: "Listener", job: bi("Reads your words", "আপনার কথা পড়ে"), out: bi(`Found ${got} of 5 details`, `৫টির মধ্যে ${got}টি তথ্য পেয়েছে`), ms: 0, ok: intake.understood },
    { agent: "Librarian", job: bi("Finds matching records", "মিল থাকা তথ্য খোঁজে"), out: bi(`Used ${cites.length} records`, `${cites.length}টি তথ্য ব্যবহার করেছে`), ms: 0, ok: cites.length > 0 },
    { agent: "Planner", job: bi("Ranks weekly plans", "সাপ্তাহিক পরিকল্পনা সাজায়"), out: options.length ? bi(`Ranked ${options.length} plans`, `${options.length}টি পরিকল্পনা সাজিয়েছে`) : bi("No plan made", "কোনো পরিকল্পনা হয়নি"), ms: 0, ok: options.length > 0 },
    { agent: "Safety Guard", job: bi("Checks rules and risks", "নিয়ম ও ঝুঁকি দেখে"), out: stop ? bi("Stopped this request", "অনুরোধ থামিয়েছে") : flags.length ? bi(`${flags.length} ${flags.length === 1 ? "thing" : "things"} to know`, `${flags.length}টি বিষয় জানার আছে`) : bi("No problems found", "সমস্যা নেই"), ms: 0, ok: !stop },
  ];
  return { intake, options, flags, cites, steps, source: "rules" };
}

/** Check model output field by field. Anything not on our lists is dropped. */
export function cleanModelIntake(j: unknown): Intake | null {
  if (!j || typeof j !== "object") return null;
  const o = j as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const list = <T extends string>(x: unknown, ok: readonly T[]) => (Array.isArray(x) ? uniq(x.filter((v): v is T => ok.includes(v as T))) : []);
  const ds = (x: unknown) => (Array.isArray(x) ? uniq(x.filter((v): v is number => Number.isInteger(v) && v >= 0 && v <= 6)).sort() : []);
  const avoid = list(o.avoid, ALL_BLOCKS), not = list(o.notPlatforms, PLATFORMS), daysOff = ds(o.daysOff);
  const veh = Object.keys(VEHICLES).includes(o.vehicle as string) ? (o.vehicle as Vehicle) : null;
  const str = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim().slice(0, 40) : null);
  let city = str(o.city); if (city && LOCAL.test(normal(city))) city = "Queens, New York";
  const platforms = list(o.platforms, PLATFORMS).filter((p) => !not.includes(p));
  return finish({ hours: num(o.hours), target: num(o.target), vehicle: veh, avoid, blocks: list(o.blocks, ALL_BLOCKS).filter((b) => !avoid.includes(b)), daysOff, days: ds(o.days).filter((d) => !daysOff.includes(d)), platforms, notPlatforms: not, only: o.only === true && platforms.length > 0,
    free: o.fridayPrayer === true ? [{ day: 4, block: "midday" }] : [], city, goal: o.goal === "rest" || o.goal === "step" ? o.goal : "earn", missing: [], conflicts: [], person: str(o.person), readBy: "model", understood: false });
}

/* ---------- Money log helpers ---------- */
export function readEarning(raw: string): { e?: Omit<Earning, "id" | "date" | "userId">; x?: Omit<Expense, "id" | "date" | "userId">; error?: Bi } {
  const t = normal(raw), platform = PLATFORMS.find((p) => RE_PLAT[p].test(t));
  const hours = Number(t.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h\b|ঘণ্টা|ঘন্টা)/)?.[1] ?? NaN), miles = Number(t.match(/(\d+(?:\.\d+)?)\s*(?:miles?|mi\b|মাইল)/)?.[1] ?? NaN);
  const tips = Number(t.match(/(?:tips?|টিপস?)\s*\$?\s*(\d+(?:\.\d+)?)/)?.[1] ?? 0);
  const noTip = t.replace(/(?:tips?|টিপস?)\s*\$?\s*\d+(?:\.\d+)?/, "");
  // No $ sign: use the one number that is not hours or miles. Two such numbers stay unclear, so we ask.
  const left = noTip.replace(/\d+(?:\.\d+)?\s*(?:hours?|hrs?|h\b|ঘণ্টা|ঘন্টা|miles?|mi\b|মাইল)/g, " ").match(/-?\d[\d,]*(?:\.\d+)?/g) ?? [];
  const cash = Number((noTip.match(/\$\s*(\d[\d,]*(?:\.\d+)?)/)?.[1] ?? noTip.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:dollars?|ডলার)/)?.[1] ?? (left.length === 1 ? left[0] : "NaN")).replace(/,/g, ""));
  if (!Number.isFinite(cash) || cash <= 0) return { error: bi("Add the amount with a $ sign, for example $92.", "$ চিহ্নসহ টাকার পরিমাণ লিখুন, যেমন $92।") };
  if (!platform) {
    const kind: Expense["kind"] | null = /gas|fuel|petrol|charg|তেল|গ্যাস/.test(t) ? "fuel" : /repair|tire|tyre|oil|brake|mechanic|মেরামত|টায়ার/.test(t) ? "repair" : /phone|data plan|ফোন/.test(t) ? "phone" : /park|toll|পার্কিং|টোল/.test(t) ? "parking" : /insur|বীমা/.test(t) ? "insurance" : /food|lunch|coffee|meal|খাবার/.test(t) ? "food" : null;
    if (!kind) return { error: bi("Name the app (like DoorDash) for money in, or the cost (like gas) for money out.", "আয়ের জন্য অ্যাপের নাম (যেমন DoorDash), খরচের জন্য ধরন (যেমন তেল) লিখুন।") };
    return { x: { kind, amount: cash, note: raw.trim().slice(0, 80), deductible: kind === "phone" || (kind === "parking" && !/ticket|fine|জরিমানা/.test(t)) } };
  }
  if (!Number.isFinite(hours) || hours <= 0 || hours > 18) return { error: bi("Add the hours you worked, between 0 and 18. Example: 4 hours.", "কত ঘণ্টা কাজ করেছেন লিখুন, ০ থেকে ১৮। যেমন: ৪ ঘণ্টা।") };
  return { e: { platform, hours, miles: Number.isFinite(miles) ? miles : 0, gross: cash + tips, tips } };
}
export interface Alert { id: string; level: "high" | "note"; title: Bi; why: Bi; tab: string }
export function findAlerts(es: Earning[], xs: Expense[], vehicle: Vehicle): Alert[] {
  const out: Alert[] = [], rate = (e: Earning) => realHour({ ...e, vehicle }).perHour;
  for (const p of PLATFORMS) {
    const mine = es.filter((e) => e.platform === p); if (mine.length < 3) continue;
    const mid = [...mine].map(rate).sort((a, b) => a - b)[Math.floor(mine.length / 2)];
    for (const e of mine) if (rate(e) < mid * 0.65) out.push({ id: "low-" + e.id, level: "high", tab: "money", title: bi(`Low pay: ${p} on ${e.date}`, `কম আয়: ${p}, ${e.date}`), why: bi(`You kept ${money(rate(e), 2)} an hour. Your usual on ${p} is ${money(mid, 2)}. Check for missing trips or tips.`, `ঘণ্টায় ${money(rate(e), 2)} হাতে ছিল। ${p}-এ সাধারণত ${money(mid, 2)}। কোনো ট্রিপ বা টিপ বাদ গেছে কিনা দেখুন।`) });
  }
  for (const e of es) if (e.miles === 0 && (vehicle === "car" || vehicle === "hybrid")) out.push({ id: "mi-" + e.id, level: "note", tab: "money", title: bi(`Miles missing: ${e.platform} on ${e.date}`, `মাইল নেই: ${e.platform}, ${e.date}`), why: bi("Without miles you may pay more tax than you need to.", "মাইল না লিখলে দরকারের চেয়ে বেশি কর দিতে হতে পারে।") });
  const seen = new Map<string, Earning>();
  for (const e of es) { const key = [e.date, e.platform, e.gross, e.hours].join(); if (seen.has(key)) out.push({ id: "dup-" + e.id, level: "note", tab: "money", title: bi(`Same entry twice: ${e.platform} on ${e.date}`, `একই এন্ট্রি দুবার: ${e.platform}, ${e.date}`), why: bi("The date, hours and amount are the same. Delete one if it is a mistake.", "তারিখ, ঘণ্টা ও টাকা একই। ভুল হলে একটি মুছুন।") }); seen.set(key, e); }
  for (const x of xs) { const rest = xs.filter((y) => y.kind === x.kind && y.id !== x.id); if (rest.length >= 2) { const avg = rest.reduce((a, y) => a + y.amount, 0) / rest.length; if (x.amount > avg * 2) out.push({ id: "exp-" + x.id, level: "note", tab: "money", title: bi(`High ${x.kind} cost on ${x.date}`, `বেশি খরচ (${x.kind}), ${x.date}`), why: bi(`${money(x.amount)} is more than double your usual ${money(avg)}.`, `${money(x.amount)} আপনার সাধারণ ${money(avg)} এর দ্বিগুণের বেশি।`) }); } }
  return out;
}

/* ---------- Best-hours forecast: samples, adjusted by the worker's own log ---------- */
/** How far each app's sample pay moves towards the worker's own average. */
export function learn(vehicle: Vehicle, usable: Earning[]): Record<Platform, number> {
  return Object.fromEntries(PLATFORMS.map((p) => {
    const mine = usable.filter((e) => e.platform === p), slots = SLOTS.filter((s) => s.platform === p && s.vehicles.includes(vehicle));
    if (mine.length < 2 || !slots.length) return [p, 1];
    const own = mine.reduce((a, e) => a + e.gross, 0) / mine.reduce((a, e) => a + e.hours, 0), sample = slots.reduce((a, s) => a + s.gross, 0) / slots.length;
    const trust = mine.length / (mine.length + 5); // two shifts move it a little, twenty move it a lot
    return [p, r2(Math.min(1.3, Math.max(0.7, 1 + (own / sample - 1) * trust)))];
  })) as Record<Platform, number>;
}
export interface HourCell { day: number; block: Block; slotId: string; platform: Platform; zone: string; kept: number; app: number; sure: number; factor: number }
export function bestHours(vehicle: Vehicle, log: Earning[], logVehicle: Vehicle, reserve = 0.05): { cells: HourCell[]; learned: number } {
  const usable = vehicle === logVehicle ? log.filter((e) => e.hours > 0) : [], factor = learn(vehicle, usable);
  const cells: HourCell[] = [];
  for (let day = 0; day < 7; day++) for (const block of ALL_BLOCKS) {
    const best = SLOTS.filter((s) => s.block === block && s.days.includes(day) && s.vehicles.includes(vehicle)).map((s) => { const app = s.gross * factor[s.platform]; return { day, block, slotId: s.id, platform: s.platform, zone: s.zone, app: r2(app), kept: realHour({ gross: app, miles: s.mph, hours: 1, vehicle, reserve }).kept, sure: s.sure, factor: factor[s.platform] }; }).sort((a, b) => b.kept - a.kept)[0];
    if (best) cells.push(best);
  }
  return { cells, learned: usable.length };
}

/** Turn a pasted or uploaded statement into one line per record. Accepts plain lines or a CSV with a heading row. */
export function statementLines(raw: string): { text: string; date?: string }[] {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const head = lines[0].toLowerCase().split(",").map((x) => x.trim().replace(/"/g, "")), at = (re: RegExp) => head.findIndex((h) => re.test(h));
  const c = { d: at(/date|day/), a: at(/app|platform|type|category|what/), h: at(/hour/), m: at(/mile/), p: at(/pay|amount|earn|total|gross/), t: at(/^tips?$/) };
  const iso = (x?: string) => { if (!x) return undefined; const a = x.match(/(\d{4}-\d{2}-\d{2})/)?.[1]; if (a) return a; const u = x.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/); return u ? `${u[3]}-${u[1].padStart(2, "0")}-${u[2].padStart(2, "0")}` : undefined; };
  if (head.length >= 3 && c.a >= 0 && c.p >= 0) return lines.slice(1).map((l) => {
    const v = (l.match(/("([^"]*)"|[^,]*)(,|$)/g) ?? []).map((x) => x.replace(/,$/, "").replace(/^"|"$/g, "").trim()), g = (i: number) => (i >= 0 ? v[i] ?? "" : "");
    return { date: iso(g(c.d)), text: `${g(c.a)}${g(c.h) && Number(g(c.h)) ? ` ${g(c.h)} hours` : ""} $${g(c.p).replace(/[$,]/g, "")}${g(c.m) && Number(g(c.m)) ? ` ${g(c.m)} miles` : ""}${g(c.t) && Number(g(c.t)) ? ` tips $${g(c.t)}` : ""}` };
  });
  return lines.map((l) => { const date = iso(l); return { date, text: l.replace(/\d{4}-\d{2}-\d{2}|\b\d{1,2}\/\d{1,2}\/\d{4}\b/, "").replace(/^[\s,:-]+/, "") }; });
}
