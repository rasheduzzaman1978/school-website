"use client";
// শিক্ষার্থী ড্যাশবোর্ড: গল্প, ধাঁধা, বাণী ও শুভেচ্ছা — প্রতিদিন বদলায়
import { useMemo, useState } from "react";

const STORIES = [
  { title: "কচ্ছপ ও খরগোশ", text: "খরগোশ দ্রুত দৌড়ে কচ্ছপকে হাসল। কিন্তু কচ্ছপ ধীরে ধীরে, থামা ছাড়াই এগিয়ে গেল। খরগোশ ঘুমিয়ে পড়ায় কচ্ছপই জিতল।", moral: "ধৈর্য ও নিয়মিত পরিশ্রমই সাফল্যের চাবিকাঠি।" },
  { title: "সৎ কাঠুরে", text: "এক কাঠুরের কুড়াল নদীতে পড়ে গেল। সে সত্যি কথা বলায় নদীর দেবী খুশি হয়ে তাকে সোনার কুড়াল উপহার দিলেন।", moral: "সততাই সর্বোত্তম নীতি।" },
  { title: "পিপাসার্ত কাক", text: "কাক কলসির পানি নাগাল পাচ্ছিল না। সে একে একে পাথর ফেলে পানির স্তর উপরে তুলল, তারপর পানি খেল।", moral: "বুদ্ধি খাটালে কঠিন কাজও সহজ হয়।" },
  { title: "একতাই বল", text: "বুড়ো বাবা ছেলেদের একগুচ্ছ লাঠি ভাঙতে দিলেন, কেউ পারল না। আলাদা আলাদা লাঠি সহজেই ভাঙল।", moral: "একতাবদ্ধ থাকলে কেউ হারাতে পারে না।" },
  { title: "মিথ্যাবাদী রাখাল", text: "রাখাল মজা করে বারবার ‘বাঘ এসেছে’ বলে চিৎকার করত। যেদিন সত্যিই বাঘ এল, কেউ এল না।", moral: "মিথ্যা বললে বিপদে কেউ সাহায্য করে না।" },
  { title: "ছোট্ট পাখি ও হাতি", text: "ছোট্ট পাখি প্রতিদিন হাতির কানে গান শোনাত। একদিন হাতি গর্তে পড়লে পাখি সব পশুকে ডেকে তাকে বাঁচাল।", moral: "ছোট হলেও বন্ধুত্ব বড় শক্তি।" },
  { title: "পরিশ্রমী পিঁপড়ে", text: "গ্রীষ্মে পিঁপড়ে খাবার জমিয়ে রাখল, ফড়িং শুধু গান গাইল। শীতে পিঁপড়ের খাবারের অভাব হলো না।", moral: "আজকের পরিশ্রম আগামীর সুখ।" },
];
const RIDDLES = [
  { q: "আমি যত বেশি নিই, তত বড় হই। আমি কে?", a: "গর্ত" },
  { q: "কোন জিনিসের মাথা আছে, কিন্তু মস্তিষ্ক নেই?", a: "পেরেক" },
  { q: "দিনে ঘুমায়, রাতে জাগে, আকাশে থাকে — কে?", a: "তারা" },
  { q: "আমার হাত আছে, পা নেই; তবু সময় বলে দিই। আমি কে?", a: "ঘড়ি" },
  { q: "কোন পাখি উড়তে পারে না, কিন্তু সাঁতার কাটতে পারে?", a: "পেঙ্গুইন" },
  { q: "যত কাটবে তত বাড়বে — কী?", a: "চুল ও নখ" },
  { q: "আমি কথা বলি না, কিন্তু সব কথা শুনি ও ফিরিয়ে দিই। আমি কে?", a: "প্রতিধ্বনি" },
];
const QUOTES = [
  "শিক্ষাই জাতির মেরুদণ্ড।",
  "সময় ও স্রোত কারও জন্য অপেক্ষা করে না।",
  "পরিশ্রম সৌভাগ্যের প্রসূতি।",
  "সত্য বলা ও সৎ পথে চলাই জীবনের সেরা শিক্ষা।",
  "বই পড়ো, জ্ঞান বাড়াও, মানুষ হও।",
  "আজকের শিশুই আগামী দিনের ভবিষ্যৎ।",
  "নিয়মিত অনুশীলনেই দক্ষতা আসে।",
];
const GREETINGS = [
  "🌈 শুভ সকাল! আজকের দিনটি হোক আনন্দে ভরা, পড়াশোনায় মন দাও।",
  "☀️ নতুন দিন, নতুন সুযোগ! হাসিমুখে বিদ্যালয়ে এসো।",
  "🌻 তোমার হাসিই বিদ্যালয়ের প্রাণ। শুভেচ্ছা রইল!",
  "📚 আজ একটি নতুন জিনিস শেখো — সেটাই হবে দিনের সেরা উপহার।",
  "🌟 তুমি পারবে! নিজের ওপর বিশ্বাস রাখো।",
  "🦋 প্রজাপতির মতো রঙিন হোক তোমার দিন।",
  "🍀 শুভকামনা! মন দিয়ে পড়ো, খেলো, ভালো মানুষ হও।",
];
const dayIndex = () => Math.floor(Date.now() / 86400000);

export default function StudentFunSection({ name }) {
  const base = useMemo(dayIndex, []);
  const [off, setOff] = useState(0);
  const [showAns, setShowAns] = useState(false);
  const i = base + off;
  const story = STORIES[i % STORIES.length];
  const riddle = RIDDLES[i % RIDDLES.length];
  const quote = QUOTES[i % QUOTES.length];
  const greet = GREETINGS[i % GREETINGS.length];
  const next = () => { setOff(off + 1); setShowAns(false); };
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-500 p-5 text-center text-white shadow">
        <p className="text-xl font-bold">শুভেচ্ছা বার্তা{name ? `, ${name}` : ""}!</p>
        <p className="mt-1 text-lg">{greet}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border-4 border-sky-200 bg-sky-50 p-5 dark:bg-sky-950/30">
          <h3 className="text-lg font-bold text-sky-800 dark:text-sky-200">📖 আজকের গল্প: {story.title}</h3>
          <p className="mt-2 leading-relaxed text-slate-700 dark:text-zinc-200">{story.text}</p>
          <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 font-semibold text-sky-900 dark:bg-white/10 dark:text-sky-100">শিক্ষা: {story.moral}</p>
        </div>
        <div className="rounded-3xl border-4 border-violet-200 bg-violet-50 p-5 dark:bg-violet-950/30">
          <h3 className="text-lg font-bold text-violet-800 dark:text-violet-200">🧩 আজকের ধাঁধা</h3>
          <p className="mt-2 text-lg leading-relaxed text-slate-700 dark:text-zinc-200">{riddle.q}</p>
          {showAns ? (
            <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 font-bold text-violet-900 dark:bg-white/10 dark:text-violet-100">উত্তর: {riddle.a} 🎉</p>
          ) : (
            <button onClick={() => setShowAns(true)} className="mt-3 rounded-full bg-violet-600 px-4 py-2 font-semibold text-white">উত্তর দেখো</button>
          )}
        </div>
        <div className="rounded-3xl border-4 border-amber-200 bg-amber-50 p-5 dark:bg-amber-950/30">
          <h3 className="text-lg font-bold text-amber-800 dark:text-amber-200">💡 শিক্ষামূলক বাণী</h3>
          <p className="mt-3 text-xl font-semibold leading-relaxed text-slate-700 dark:text-zinc-200">“{quote}”</p>
        </div>
      </div>
      <button onClick={next} className="rounded-full bg-emerald-600 px-5 py-2 font-semibold text-white shadow">আরেকটি গল্প-ধাঁধা দেখো ➜</button>
    </div>
  );
}
