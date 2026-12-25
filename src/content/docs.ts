export type Src = { t: string; u: string; use: string; opened: boolean };
export const SOURCES: Src[] = [
  { t: "IRS, standard mileage rates", u: "https://www.irs.gov/tax-professionals/standard-mileage-rates", use: "76 cents a business mile from July to December 2026, 72.5 cents before that.", opened: true },
  { t: "IRS, self-employment tax", u: "https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes", use: "The 15.3% rate, and that it can be paid through quarterly estimates.", opened: true },
  { t: "IRS, manage taxes for your gig work", u: "https://www.irs.gov/businesses/small-businesses-self-employed/manage-taxes-for-your-gig-work", use: "A return is needed from $400 of net gig earnings.", opened: true },
  { t: "Tax Foundation, gig economy workers", u: "https://taxfoundation.org/research/all/federal/gig-economy-workers/", use: "34% in one survey did not know about quarterly payments. Payment dates and the $1,000 rule.", opened: true },
  { t: "Asian Law Caucus and Rideshare Drivers United survey, California", u: "https://www.asianlawcaucus.org/news-resources/news/deactivation-crisis-among-ca-rideshare-drivers-first-time-survey", use: "Two thirds of surveyed drivers had been deactivated. 86% of those who do not speak English, 61% of fluent speakers.", opened: true },
  { t: "Pew Research Center, gig platform work, 2021", u: "https://www.pewresearch.org/internet/2021/12/08/americans-experiences-earning-money-through-online-gig-platforms/", use: "21% of adults born outside the US had earned on gig platforms, 16% of US-born adults.", opened: true },
  { t: "The Business Standard, Bangladesh ride-sharing bikers", u: "https://www.tbsnews.net/features/panorama/ride-sharing-bikers-find-freedom-two-wheels-survive-thin-margins-1482786", use: "Pathao bikers report about 15% commission and rising costs. Evidence from Bangladesh.", opened: true },
  { t: "IFEBP, IRS increases 2026 mileage rates", u: "https://www.ifebp.org/detail-pages/news/2026/07/14/irs-increases-2026-standard-mileage-rates", use: "Showed us that the January rate was out of date.", opened: true },
  { t: "Fairwork Bangladesh", u: "https://fair.work/en/fw/blog/this-years-fairwork-bangladesh-report-finds-concerns-around-unfair-working-conditions-persist/", use: "Low fairness scores for ride and food platforms.", opened: false },
  { t: "Documented NY, driver deactivation report", u: "https://documentedny.com/2025/10/29/majority-uber-lyft-drivers-deactivated-report-aaldef/", use: "Nearly 350 surveys of deactivated New York drivers. Most had no notice.", opened: false },
  { t: "Gridwise on the App Store", u: "https://apps.apple.com/us/app/gridwise-gig-driver-assistant/id1215991382", use: "What an existing driver assistant offers.", opened: false },
  { t: "EntreCourier, Solo app review", u: "https://entrecourier.com/delivery/delivery-strategies/delivery-tools/solo-app-review-mileage-tracking", use: "Solo forecasts earnings. Trips are marked business or personal by hand.", opened: false },
];
export const PROBLEMS = [
  ["The app shows gross pay, not what is left", "Every shift", "New drivers with older cars, who learn the true cost when a repair comes."],
  ["Tax is a surprise", "Four times a year", "Workers used to wages, where an employer takes tax out."],
  ["Sudden account blocks", "Less often, but it ends the income", "Drivers with little English. 86% of them had been deactivated in the California survey."],
  ["Bad hours and empty miles", "Every week", "People who choose shifts by the number on the screen."],
  ["No way up to better work", "Slow and constant", "People whose skills from home are not recognised. This is an assumption; we found no figure."],
];
export const DECISIONS = [
  ["People think the number on the app is their pay", "One price sign that takes costs away line by line", "/", "Home"],
  ["Reading English forms is slow and tiring", "Write or speak one message in Bangla or English; no long form", "/app", "Plan"],
  ["Fear of questions about papers", "We say \"no name, no ID, no immigration status\" at the moment we ask for details", "/app", "Use my own situation"],
  ["Little trust in secret algorithms", "Every plan has \"Why this?\" with weights and record numbers, and a person approves", "/admin", "Coach desk"],
  ["Tax letters cause worry", "A jar that shows one amount to put aside, with the sum behind a link", "/app?tab=money", "Money and tax"],
  ["Used on a phone between trips", "Large buttons, one line to log a shift, main button fixed at the bottom", "/app?tab=money", "Money and tax"],
];
export const FEATURES: [string, string, string, string, string][] = [
  ["MUST", "RealHour price sign and calculator (signature)", "Gross pay hides costs", "/", "Working"],
  ["MUST", "Weekly plan from plain words, ranked by money kept", "Bad hours and empty miles", "/app", "Working"],
  ["MUST", "Coach approval: approve, edit or say no", "No trusted check on advice", "/admin", "Working"],
  ["MUST", "One-line money and expense log", "Lost records", "/app?tab=money", "Working"],
  ["MUST", "Tax jar and mileage deduction", "Tax surprise", "/app?tab=money", "Working"],
  ["MUST", "Next-job paths with pay-back time", "No way up", "/app?tab=step", "Working"],
  ["SHOULD", "Search and filters on all main records", "Finding things", "/admin?tab=records", "Working"],
  ["SHOULD", "Notices for both roles", "Not knowing what comes next", "/app?tab=inbox", "Working"],
  ["SHOULD", "Numbers page from real app data", "Coaches cannot see patterns", "/admin?tab=numbers", "Working"],
  ["SHOULD", "Calendar with plan against actual", "Plans are forgotten", "/app?tab=calendar", "Working"],
  ["SHOULD", "Message helper with approval before sending", "Account blocks, wrong pay", "/app?tab=messages", "Sending is simulated"],
  ["SHOULD", "Alerts for low pay, missing miles, double entries, high costs", "Underpaid shifts", "/app?tab=money", "Working"],
  ["SHOULD", "What-if sliders that rank again", "Fuel prices and hours change", "/app", "Working"],
  ["SHOULD", "CSV and JSON export, printable report", "Papers for a tax preparer", "/data", "Working"],
  ["CAN", "Check an offer: good, close or low, with the fair price", "Seconds to decide on an offer", "/app?tab=offer", "Working"],
  ["CAN", "Rent, bills and money sent home, counted in hours", "Goals without a number of hours", "/app?tab=money", "Working"],
  ["CAN", "Read a plan aloud", "Reading is slow", "/app", "Needs a voice on the device"],
  ["CAN", "Rented-account, visa and tired-driving stops", "Dangerous advice", "/app", "Working"],
  ["CAN", "Shifts for the phone calendar (.ics)", "Plans are forgotten", "/app?tab=calendar", "Working"],
  ["CAN", "Speak instead of typing", "Typing Bangla is slow", "/app", "Depends on the browser"],
  ["CAN", "Friday prayer and school pick-up kept free", "Plans ignore real life", "/app", "Working"],
];
export const LOG = [
  ["Challenge names no city or language", "English and Bangla, sample data for Queens, New York, which has a large Bangladeshi community. Other cities get a \"Not sure\" warning."],
  ["Who approves a weekly plan?", "A community coach checks it, then the worker accepts it. Both can say no."],
  ["Mileage rate: search results gave 72.5 and 76 cents", "Opened the IRS page. 76 cents applies from July 1, 2026, so the calculator uses 76."],
  ["What does \"you keep\" include?", "Pay minus running cost minus self-employment tax minus an income tax reserve the worker can change (5% at first)."],
  ["Should we ask about immigration status?", "No. If someone writes about a visa, the request stops, stays in the browser and points to a lawyer."],
  ["May the live model rank plans?", "No. It reads text and writes words. Rules do the ranking, so it can be explained and repeated."],
  ["First model is slow", "The second model starts after 0.6 seconds and the first valid answer wins, inside the 8-second limit."],
  ["\"Evenings and weekends\"", "Read as either one, not only weekend evenings."],
  ["Database or browser storage?", "Browser only. It is honest for a demo and keeps private money data off our server."],
  ["Platform connections", "Not built. Uber, Lyft and others do not offer this demo a data link, so workers log one line by hand."],
];
export const LIMITS = [
  "Pay figures, people and job paths are made up. They show the method, not the market.",
  "Income tax is only a reserve. Family size, credits, state tax and other income are not included.",
  "Roles are switched in the browser. There is no real login, and one browser plays both sides.",
  "The rules reader knows common words. Unusual sentences may need the live AI or a second try.",
  "The rate limit counts per server copy, so it slows abuse but does not fully stop it.",
  "We did not interview users. User needs come from published surveys and assumptions, marked as such.",
  "Bangla text was written by an AI and needs a check by a native speaker.",
];
export const CYCLES: { at: string; s: [number, number, number, number]; weak: string; did: string }[] = [
  { at: "11:15", s: [80, 72, 84, 30], weak: "Phone planner wider than the screen; \"evenings and weekends\" misread; calmer week had no day off; live AI timed out; document pages missing.", did: "Fixed the layout, the reading rule and the rest rule. Ran both models side by side. Wrote the document pages." },
];
