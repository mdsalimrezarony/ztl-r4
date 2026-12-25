import type { Bi, Block, KnowledgeRecord, Slot, Vehicle, Platform } from "./types";

export const DAYS: Bi[] = [
  { en: "Mon", bn: "সোম" }, { en: "Tue", bn: "মঙ্গল" }, { en: "Wed", bn: "বুধ" }, { en: "Thu", bn: "বৃহঃ" }, { en: "Fri", bn: "শুক্র" }, { en: "Sat", bn: "শনি" }, { en: "Sun", bn: "রবি" },
];
export const BLOCKS: Record<Block, Bi & { from: number; to: number; time: string }> = {
  morning: { en: "Morning", bn: "সকাল", from: 6, to: 10, time: "6–10 am" },
  midday: { en: "Midday", bn: "দুপুর", from: 10, to: 14, time: "10 am–2 pm" },
  afternoon: { en: "Afternoon", bn: "বিকেল", from: 14, to: 18, time: "2–6 pm" },
  evening: { en: "Evening", bn: "সন্ধ্যা", from: 18, to: 22, time: "6–10 pm" },
  night: { en: "Late night", bn: "গভীর রাত", from: 22, to: 26, time: "10 pm–2 am" },
};
/** perMile = cash cost per mile, sample assumption (fuel, tyres, wear). */
export const VEHICLES: Record<Vehicle, Bi & { perMile: number; mileage: boolean }> = {
  car: { en: "Car (gas)", bn: "গাড়ি (পেট্রল)", perMile: 0.32, mileage: true },
  hybrid: { en: "Hybrid car", bn: "হাইব্রিড গাড়ি", perMile: 0.23, mileage: true },
  ebike: { en: "E-bike", bn: "ই-বাইক", perMile: 0.07, mileage: false },
  bike: { en: "Bicycle", bn: "সাইকেল", perMile: 0.03, mileage: false },
  foot: { en: "On foot", bn: "পায়ে হেঁটে", perMile: 0, mileage: false },
};
export const PLATFORMS: Platform[] = ["Uber", "Lyft", "DoorDash", "Instacart", "Amazon Flex"];

const WD = [0, 1, 2, 3], FR = [4], WE = [5, 6], ALL = [0, 1, 2, 3, 4, 5, 6];
const C: Vehicle[] = ["car", "hybrid"], B: Vehicle[] = ["ebike", "bike"], CB: Vehicle[] = [...C, ...B];
const s = (n: number, platform: Platform, zone: string, days: number[], block: Block, gross: number, mph: number, vehicles: Vehicle[], sure: number): Slot =>
  ({ id: "S" + String(n).padStart(2, "0"), platform, zone, days, block, gross, mph, vehicles, sure });
/** Fictional sample pay for real Queens neighbourhoods. Not platform data. */
export const SLOTS: Slot[] = [
  s(1, "Uber", "LaGuardia area", [...WD, ...FR], "morning", 33, 15, C, 0.85), s(2, "Uber", "Long Island City", [...WD, ...FR], "evening", 31, 12, C, 0.8),
  s(3, "Uber", "Astoria", [4, 5], "night", 39, 14, C, 0.8), s(4, "Uber", "JFK area", ALL, "afternoon", 35, 28, C, 0.7),
  s(5, "Uber", "Jackson Heights", ALL, "midday", 24, 11, C, 0.75), s(6, "Lyft", "Astoria", [...WD, ...FR], "morning", 30, 13, C, 0.75),
  s(7, "Lyft", "Long Island City", [4, 5], "evening", 34, 12, C, 0.8), s(8, "Lyft", "JFK area", [6], "afternoon", 36, 28, C, 0.7),
  s(9, "Lyft", "Jamaica", WD, "midday", 23, 12, C, 0.6), s(10, "DoorDash", "Jackson Heights", ALL, "evening", 24, 7, CB, 0.85),
  s(11, "DoorDash", "Astoria", [4, 5, 6], "evening", 27, 7, CB, 0.85), s(12, "DoorDash", "Long Island City", [...WD, ...FR], "midday", 22, 6, CB, 0.8),
  s(13, "DoorDash", "Jackson Heights", WE, "midday", 23, 7, CB, 0.7), s(14, "DoorDash", "Jamaica", ALL, "afternoon", 16, 7, CB, 0.6),
  s(15, "DoorDash", "Astoria", [4, 5], "night", 25, 8, CB, 0.6), s(16, "Instacart", "Forest Hills", WE, "midday", 27, 6, C, 0.8),
  s(17, "Instacart", "Forest Hills", [...WD, ...FR], "afternoon", 22, 6, C, 0.75), s(18, "Instacart", "Flushing", WE, "morning", 25, 6, C, 0.75),
  s(19, "Instacart", "Flushing", WD, "midday", 20, 6, C, 0.7), s(20, "Amazon Flex", "Maspeth station", ALL, "morning", 26, 11, C, 0.9),
  s(21, "Amazon Flex", "Maspeth station", ALL, "afternoon", 25, 12, C, 0.9), s(22, "Amazon Flex", "Maspeth station", [5, 6], "evening", 29, 12, C, 0.7),
  s(23, "DoorDash", "Jackson Heights", ALL, "morning", 15, 6, CB, 0.6), s(24, "Uber", "Flushing", WE, "morning", 27, 12, C, 0.65),
  s(25, "Uber", "Astoria", [6], "evening", 29, 12, C, 0.7), s(26, "Uber", "Jamaica", WD, "night", 26, 14, C, 0.55),
  s(27, "Instacart", "Astoria", ALL, "midday", 18, 2, ["foot", "bike", "ebike", "car", "hybrid"], 0.55), s(28, "DoorDash", "Long Island City", [0, 1, 2, 3], "night", 17, 6, CB, 0.5),
];

const IRS_M = "https://www.irs.gov/tax-professionals/standard-mileage-rates";
const IRS_SE = "https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes";
const IRS_G = "https://www.irs.gov/businesses/small-businesses-self-employed/manage-taxes-for-your-gig-work";
const TF = "https://taxfoundation.org/research/all/federal/gig-economy-workers/";
const ALC = "https://www.asianlawcaucus.org/news-resources/news/deactivation-crisis-among-ca-rideshare-drivers-first-time-survey";
const G = "General knowledge, not checked for this demo";
const k = (id: string, topic: KnowledgeRecord["topic"], te: string, tb: string, be: string, bb: string, keys: string[], source: string, url?: string): KnowledgeRecord =>
  ({ id, topic, title: { en: te, bn: tb }, body: { en: be, bn: bb }, keys, source, url, opened: !!url });
export const KNOWLEDGE: KnowledgeRecord[] = [
  k("K01", "tax", "Miles lower your tax", "মাইল আপনার কর কমায়", "From July to December 2026 the IRS lets self-employed drivers deduct 76 cents for each business mile (72.5 cents from January to June).", "২০২৬ সালের জুলাই থেকে ডিসেম্বর পর্যন্ত নিজের কাজের প্রতি মাইলে ৭৬ সেন্ট বাদ দেওয়া যায় (জানুয়ারি থেকে জুন ৭২.৫ সেন্ট)।", ["car", "hybrid", "tax", "mile"], "IRS, standard mileage rates", IRS_M),
  k("K02", "tax", "Self-employment tax is 15.3%", "স্বনিযুক্ত কর ১৫.৩%", "It pays for Social Security and Medicare. App companies do not take it out for you.", "এটি সোশ্যাল সিকিউরিটি ও মেডিকেয়ারের জন্য। অ্যাপ কোম্পানি এটি কেটে রাখে না।", ["tax", "all"], "IRS, self-employment tax", IRS_SE),
  k("K03", "tax", "File from $400", "৪০০ ডলার থেকে রিটার্ন", "You must file a tax return if you earn $400 or more after costs from gig work, even part-time.", "খরচ বাদে গিগ কাজ থেকে ৪০০ ডলার বা বেশি আয় হলে রিটার্ন দিতে হয়, খণ্ডকালীন হলেও।", ["tax"], "IRS, manage taxes for your gig work", IRS_G),
  k("K04", "tax", "Four payment dates", "চারটি কর দেওয়ার তারিখ", "If you expect to owe $1,000 or more, pay in parts: April 15, June 15, September 15 and January 15.", "১,০০০ ডলার বা বেশি কর হতে পারে মনে হলে ভাগে দিন: ১৫ এপ্রিল, ১৫ জুন, ১৫ সেপ্টেম্বর, ১৫ জানুয়ারি।", ["tax"], "Tax Foundation", TF),
  k("K05", "rights", "Language and account blocks", "ভাষা ও অ্যাকাউন্ট বন্ধ", "In a California survey of drivers, 86% of those who do not speak English had been deactivated, against 61% of fluent speakers. Keep proof of your trips.", "ক্যালিফোর্নিয়ার এক জরিপে ইংরেজি না জানা চালকদের ৮৬% অ্যাকাউন্ট বন্ধের শিকার, সাবলীলদের ৬১%। ট্রিপের প্রমাণ রাখুন।", ["deactivated", "uber", "lyft"], "Asian Law Caucus survey", ALC),
  k("K06", "safety", "Stop at 10 hours a day", "দিনে ১০ ঘণ্টার বেশি নয়", "RealHour never plans more than 10 hours in a day and warns above 60 hours in a week. Tired driving causes crashes.", "RealHour দিনে ১০ ঘণ্টার বেশি পরিকল্পনা করে না, সপ্তাহে ৬০ ঘণ্টার বেশি হলে সতর্ক করে।", ["hours", "all"], "RealHour safety rule"),
  k("K07", "rights", "Never rent or share an account", "অ্যাকাউন্ট ভাড়া বা ভাগ নয়", "Working on another person's account can end in lost pay, lost insurance cover and legal trouble for both people.", "অন্যের অ্যাকাউন্টে কাজ করলে টাকা, বীমা হারাতে পারেন এবং দুজনেরই আইনি সমস্যা হতে পারে।", ["account", "rent"], G),
  k("K08", "rights", "Check work permission first", "আগে কাজের অনুমতি যাচাই", "Some visas, such as many student visas, limit gig work. Ask a qualified immigration lawyer or your school office before starting.", "কিছু ভিসায় (যেমন অনেক ছাত্র ভিসা) গিগ কাজ সীমিত। শুরুর আগে অভিজ্ঞ অভিবাসন আইনজীবী বা স্কুল অফিসে জিজ্ঞাসা করুন।", ["visa", "student"], G),
  k("K09", "rights", "New York City ride licence", "নিউ ইয়র্ক সিটির রাইড লাইসেন্স", "Driving passengers with Uber or Lyft in New York City needs a TLC driver licence and a TLC-plated car. Food delivery does not.", "নিউ ইয়র্ক সিটিতে Uber বা Lyft চালাতে TLC লাইসেন্স ও TLC গাড়ি লাগে। খাবার ডেলিভারিতে লাগে না।", ["uber", "lyft"], G),
  k("K10", "cost", "What a car mile costs", "গাড়ির এক মাইলের খরচ", "RealHour assumes 32 cents a mile in fuel, tyres and wear for a gas car and 23 cents for a hybrid. Change it to your own number in the calculator.", "RealHour পেট্রল গাড়িতে মাইলে ৩২ সেন্ট, হাইব্রিডে ২৩ সেন্ট খরচ ধরে। ক্যালকুলেটরে নিজের সংখ্যা দিন।", ["car", "hybrid"], "RealHour sample assumption"),
  k("K11", "cost", "E-bike running cost", "ই-বাইকের খরচ", "RealHour assumes 7 cents a mile for charging, tyres and brakes. The IRS car mileage rate does not apply, so keep receipts.", "RealHour চার্জ, টায়ার ও ব্রেকে মাইলে ৭ সেন্ট ধরে। IRS গাড়ির মাইল হার এখানে চলে না, তাই রসিদ রাখুন।", ["ebike", "bike"], "RealHour sample assumption"),
  k("K12", "pay", "Evenings pay more for food", "সন্ধ্যায় খাবার ডেলিভারিতে বেশি আয়", "In our sample records, dinner hours pay the most for food delivery and need few miles.", "আমাদের নমুনা তথ্যে রাতের খাবারের সময় ডেলিভারিতে আয় বেশি, মাইল কম।", ["evening", "doordash"], "RealHour sample data"),
  k("K13", "pay", "Airport trips look better than they are", "এয়ারপোর্ট ট্রিপ যত ভালো দেখায় তত নয়", "In our sample records, airport hours show the highest daytime app pay but use many empty miles, so you keep less than on a morning shift near LaGuardia.", "আমাদের নমুনা তথ্যে JFK-তে অ্যাপের আয় বেশি দেখায়, কিন্তু খালি মাইল বেশি, তাই লাগার্ডিয়ার সকালের শিফটের চেয়ে হাতে কম থাকে।", ["uber", "lyft", "afternoon"], "RealHour sample data"),
  k("K14", "pay", "Package blocks are steady", "প্যাকেজ ব্লক স্থির", "In our sample records, package blocks pay a known amount, so they are easier to plan around.", "আমাদের নমুনা তথ্যে প্যাকেজ ব্লকের আয় আগে জানা থাকে, তাই পরিকল্পনা সহজ।", ["amazon flex", "morning"], "RealHour sample data"),
  k("K15", "step", "Training time is an investment", "প্রশিক্ষণের সময় একটি বিনিয়োগ", "Giving 4 hours a week to training lowers this week's pay a little. RealHour shows how long it takes to earn it back.", "সপ্তাহে ৪ ঘণ্টা প্রশিক্ষণে এই সপ্তাহের আয় একটু কমে। কতদিনে তা ফেরত আসে RealHour দেখায়।", ["step"], "RealHour planning rule"),
  k("K16", "work", "Many immigrants do this work", "অনেক অভিবাসী এই কাজ করেন", "In a 2021 US survey, 21% of adults born outside the US had earned money on gig apps, against 16% of those born in the US.", "২০২১ সালের এক মার্কিন জরিপে বিদেশে জন্ম নেওয়া ২১% প্রাপ্তবয়স্ক গিগ অ্যাপে আয় করেছেন, দেশে জন্ম নেওয়া ১৬%।", ["all"], "Pew Research Center", "https://www.pewresearch.org/internet/2021/12/08/americans-experiences-earning-money-through-online-gig-platforms/"),
  k("K17", "cost", "Bangladesh riders face thin margins too", "বাংলাদেশের রাইডারদেরও লাভ কম", "Pathao bikers told The Business Standard the app takes about 15% commission, and that costs keep rising.", "পাঠাও বাইকাররা দ্য বিজনেস স্ট্যান্ডার্ডকে বলেছেন অ্যাপ প্রায় ১৫% কমিশন নেয়, খরচও বাড়ছে।", ["bangladesh", "dhaka"], "The Business Standard", "https://www.tbsnews.net/features/panorama/ride-sharing-bikers-find-freedom-two-wheels-survive-thin-margins-1482786"),
  k("K18", "safety", "Rest after late nights", "রাত জাগার পর বিশ্রাম", "RealHour does not put a morning shift right after a late-night shift.", "গভীর রাতের শিফটের পরদিন সকালে RealHour কাজ রাখে না।", ["night"], "RealHour safety rule"),
];

/** Fictional sample figures. Used to show the pay-back sum, not to promise a wage. */
export interface Path { id: string; name: Bi; pay: number; weeks: number; cost: number; needs: Bi; first: Bi; uses: Bi; english: 1 | 2 | 3 }
export const PATHS: Path[] = [
  { id: "P1", name: { en: "Medical transport driver", bn: "রোগী পরিবহন চালক" }, pay: 23, weeks: 3, cost: 250, english: 2, needs: { en: "Clean driving record, first-aid course", bn: "ভালো ড্রাইভিং রেকর্ড, ফার্স্ট-এইড কোর্স" }, first: { en: "Ask two local transport companies what papers they need", bn: "দুটি স্থানীয় কোম্পানিকে জিজ্ঞাসা করুন কী কাগজ লাগে" }, uses: { en: "You already drive and handle passengers", bn: "আপনি আগেই গাড়ি চালান ও যাত্রী সামলান" } },
  { id: "P2", name: { en: "Commercial truck or bus driver (CDL)", bn: "ট্রাক বা বাস চালক (CDL)" }, pay: 31, weeks: 9, cost: 3800, english: 2, needs: { en: "Commercial licence course and medical check", bn: "কমার্শিয়াল লাইসেন্স কোর্স ও স্বাস্থ্য পরীক্ষা" }, first: { en: "Get the free state CDL handbook and check who qualifies", bn: "রাজ্যের বিনামূল্যের CDL বই নিন, যোগ্যতা দেখুন" }, uses: { en: "Your miles count as real road experience", bn: "আপনার মাইল বাস্তব অভিজ্ঞতা" } },
  { id: "P3", name: { en: "Delivery dispatcher", bn: "ডেলিভারি ডিসপ্যাচার" }, pay: 24, weeks: 4, cost: 150, english: 3, needs: { en: "Good phone English, basic computer use", bn: "ফোনে ভালো ইংরেজি, সাধারণ কম্পিউটার" }, first: { en: "Practise with a free typing and spreadsheet course", bn: "বিনামূল্যের টাইপিং ও স্প্রেডশিট কোর্স করুন" }, uses: { en: "You know the streets and the customers", bn: "আপনি রাস্তা ও গ্রাহক চেনেন" } },
  { id: "P4", name: { en: "E-bike repair technician", bn: "ই-বাইক মেরামতকারী" }, pay: 25, weeks: 6, cost: 600, english: 1, needs: { en: "Hands-on repair course, basic tools", bn: "হাতে-কলমে কোর্স, সাধারণ যন্ত্রপাতি" }, first: { en: "Ask a local bike shop for one trial day", bn: "স্থানীয় বাইক দোকানে একদিন কাজ শিখতে চান" }, uses: { en: "You already keep a bike running every day", bn: "আপনি রোজ বাইক সচল রাখেন" } },
  { id: "P5", name: { en: "Warehouse shift lead", bn: "গুদাম শিফট প্রধান" }, pay: 22, weeks: 2, cost: 100, english: 2, needs: { en: "Forklift safety card", bn: "ফর্কলিফট নিরাপত্তা কার্ড" }, first: { en: "Find a one-day forklift class near you", bn: "কাছের একদিনের ফর্কলিফট ক্লাস খুঁজুন" }, uses: { en: "You already work to package deadlines", bn: "আপনি সময়মতো প্যাকেজ পৌঁছান" } },
];
