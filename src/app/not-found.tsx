import { H1, Tx } from "@/components/h1";
import { LinkBtn } from "@/components/ui";
export default function NotFound() {
  return <div className="mx-auto max-w-3xl px-4 py-14"><H1 en="This road ends here" bn="এই রাস্তা এখানে শেষ" /><p className="my-5 text-xl"><Tx en="We could not find that page. Your saved plans are safe." bn="পাতাটি পাওয়া যায়নি। আপনার রাখা পরিকল্পনা নিরাপদ আছে।" /></p><LinkBtn href="/app"><Tx en="Go to my week" bn="আমার সপ্তাহে যান" /></LinkBtn></div>;
}
