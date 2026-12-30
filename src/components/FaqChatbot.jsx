"use client";

import { useRef, useState } from "react";
import { FaComments, FaPaperPlane, FaTimes } from "react-icons/fa";

// পুরনো সাইটের school-faq.json থেকে নেওয়া প্রশ্নোত্তর
const FALLBACK = "এই বিষয়ে নিশ্চিত উত্তর পাওয়া যায়নি। অনুগ্রহ করে নোটিশ বোর্ড দেখুন অথবা +8801716651946 নম্বরে যোগাযোগ করুন।";
const QUICK_QUESTIONS = [
  "ভর্তি ২০২৭",
  "শিক্ষকদের তথ্য",
  "শিক্ষার্থীদের তথ্য",
  "শিফট ও সময়সূচী",
  "২০২৭ পরীক্ষার তারিখ",
  "রেজাল্ট ও যোগাযোগ"
];
const FAQS = [
  {
    "keywords": [
      "শিক্ষক",
      "শিক্ষকবৃন্দ",
      "শিক্ষকদের তথ্য",
      "প্রধান শিক্ষক",
      "ভারপ্রাপ্ত প্রধান শিক্ষক",
      "সহকারী শিক্ষক",
      "teacher",
      "teachers",
      "মাস্টার"
    ],
    "answer": "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের শিক্ষকবৃন্দের তালিকা, পদবি ও তথ্য দেখতে শিক্ষক অপশনে গিয়ে বিস্তারিত দেখুন বাটনে ক্লিক করুন। প্রধান শিক্ষক (ভারপ্রাপ্ত): মোঃ রাশেদুজ্জামান। বিস্তারিত জানতে অফিসে বা +8801716651946 নম্বরে যোগাযোগ করুন।"
  },
  {
    "keywords": [
      "শিক্ষার্থী",
      "শিক্ষার্থীদের তথ্য",
      "ছাত্র",
      "ছাত্রী",
      "মোট শিক্ষার্থী",
      "শাখা",
      "student",
      "students",
      "৫৩১",
      "xlsx"
    ],
    "answer": "বিদ্যালয়ে মোট শিক্ষার্থী ৫৩১ জন (ছেলে ২৬৮ জন, ছাত্রী ২৬৩ জন)। শ্রেণি ও শাখাভিত্তিক তালিকা ও ডাউনলোড লিংক দেখতে শিক্ষার্থী অপশনে গিয়ে শিক্ষার্থীদের তথ্য দেখুন বাটনে ক্লিক করুন।"
  },
  {
    "keywords": [
      "ভর্তি",
      "২০২৭",
      "admission",
      "বয়স",
      "শ্রেণি",
      "বই"
    ],
    "answer": "২০২৭ শিক্ষাবর্ষে ৪+ থেকে ৫+ বয়সী শিশু এবং ১ম থেকে ৫ম শ্রেণিতে ভর্তি কার্যক্রম চলছে। বিস্তারিত জানতে ভর্তি অপশনে ক্লিক করুন বা অফিসে যোগাযোগ করুন।"
  },
  {
    "keywords": [
      "শিফট",
      "সময়",
      "সময়সূচী",
      "ছুটি",
      "রবিবার",
      "বৃহস্পতিবার"
    ],
    "answer": "রবিবার–বৃহস্পতিবার: ১ম শিফট সকাল ০৯ঃ০০–১১ঃ৩০, ২য় শিফট বেলা ১১ঃ৩০–বিকেল ০৪ঃ১৫। সাপ্তাহিক ছুটি শুক্র ও শনিবার।"
  },
  {
    "keywords": [
      "পরীক্ষা",
      "তারিখ",
      "প্রান্তিক",
      "বৃত্তি",
      "২০২৭"
    ],
    "answer": "২০২৭ সম্ভাব্য তারিখ: ১ম প্রান্তিক ২৫ মে, ২য় প্রান্তিক ২০ আগস্ট, ৩য় প্রান্তিক ০১ ডিসেম্বর, ৫ম শ্রেণির বৃত্তি পরীক্ষা ২০ ডিসেম্বর।"
  },
  {
    "keywords": [
      "রেজাল্ট",
      "ফলাফল",
      "মার্কশিট",
      "রোল"
    ],
    "answer": "ফলাফল দেখতে ফলাফল অপশনে গিয়ে ফলাফল দেখুন বাটনে ক্লিক করুন। শ্রেণি, রোল, শাখা ও শিক্ষাবর্ষ দিয়ে মার্কশীটসহ ফলাফল চেক করুন।"
  },
  {
    "keywords": [
      "যোগাযোগ",
      "ঠিকানা",
      "ফোন",
      "whatsapp",
      "ইমেইল",
      "ipemis",
      "উপবৃত্তি"
    ],
    "answer": "ঠিকানা: গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ। ফোন/WhatsApp: +8801716651946, ইমেইল: ggps1929@gmail.com। IPEMIS ও উপবৃত্তি লিংক সাইডবার/ফুটারে আছে।"
  }
];

function findAnswer(text) {
  const query = text.trim().toLowerCase();
  if (!query) return FALLBACK;
  let best = null;
  let bestScore = 0;
  for (const faq of FAQS) {
    let score = 0;
    for (const keyword of faq.keywords) {
      if (query.includes(keyword.toLowerCase())) {
        score += keyword.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = faq;
    }
  }
  return best ? best.answer : FALLBACK;
}

export default function FaqChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "আসসালামু আলাইকুম! গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয় সম্পর্কে জানতে প্রশ্ন করুন অথবা নিচের বিষয়গুলো থেকে বেছে নিন।",
    },
  ]);
  const listRef = useRef(null);

  const ask = (text) => {
    const question = text.trim();
    if (!question) return;
    setMessages((prev) => [
      ...prev,
      { from: "user", text: question },
      { from: "bot", text: findAnswer(question) },
    ]);
    setInput("");
    requestAnimationFrame(() => {
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
    });
  };

  return (
    <div className="fixed bottom-24 right-5 z-[9999] print:hidden">
      {open && (
        <div className="mb-3 flex h-[24rem] w-[min(19rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#04122d]">
          <div className="flex items-center justify-between bg-gradient-to-r from-blue-700 to-green-600 px-4 py-3 text-white">
            <div>
              <p className="font-extrabold">সহায়তা</p>
              <p className="text-xs text-blue-100">
                গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="বন্ধ করুন"
              className="rounded-full bg-white/15 p-2 transition hover:bg-white/25"
            >
              <FaTimes />
            </button>
          </div>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4 dark:bg-[#020817]"
          >
            {messages.map((message, i) => (
              <div
                key={i}
                className={`flex ${
                  message.from === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <p
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    message.from === "user"
                      ? "rounded-br-sm bg-blue-600 text-white"
                      : "rounded-bl-sm bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {message.text}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 px-4 py-3">
            {QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                onClick={() => ask(question)}
                className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
              >
                {question}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 px-4 py-3 dark:border-slate-700"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="আপনার প্রশ্ন লিখুন..."
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              aria-label="পাঠান"
              className="shrink-0 rounded-xl bg-green-600 p-3 text-white transition hover:bg-green-700"
            >
              <FaPaperPlane />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((value) => !value)}
        aria-label="সহায়তা চ্যাট"
        className="ml-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-700 to-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5"
      >
        {open ? <FaTimes /> : <FaComments />}
        সহায়তা
      </button>
    </div>
  );
}
