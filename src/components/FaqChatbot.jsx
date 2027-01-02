"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FaPaperPlane, FaTimes } from "react-icons/fa";
import {
  FALLBACK,
  QUICK_QUESTIONS,
  findAnswer,
} from "@/lib/chatbotKnowledge";

// সহায়তা বট — বিদ্যালয়ের সব সেবা সম্পর্কে বাংলা প্রশ্নোত্তর।
// জানা প্রশ্নে নিয়মভিত্তিক জ্ঞানভাণ্ডার, অজানা প্রশ্নে Gemini AI
// (/api/chatbot; চাবি না থাকলে/ভুল হলে আগের fallback উত্তর)।
// বাটন ও হেডারে মার্জিত দুজন মানুষের লাইন-আইকন — বড় শিক্ষক (সাদা) ও
// ছোট শিক্ষার্থী (সোনালি), সাধারণ চ্যাট আইকন নয়। সরু রেখা, ভরা আকৃতি নয়,
// যাতে ছোট আকারেও পরিষ্কার ও হালকা দেখায়।
function TwoPeopleIcon({ className = "h-6 w-6" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* শিক্ষক (বড়, বামে) */}
      <circle cx="16.5" cy="13.5" r="5.5" />
      <path d="M5.5 38.5c1-6.2 5.4-9.5 11-9.5s10 3.3 11 9.5" />
      {/* শিক্ষার্থী (ছোট, ডান পাশে, সোনালি) */}
      <g stroke="#fcd34d">
        <circle cx="35" cy="19" r="4.2" />
        <path d="M27.5 38.5c.8-4.6 3.8-7 7.5-7s6.7 2.4 7.5 7" />
      </g>
    </svg>
  );
}

export default function FaqChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [chips, setChips] = useState(QUICK_QUESTIONS);
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "আসসালামু আলাইকুম! আমি বিদ্যালয়ের সহায়তা বট। ভর্তি, ফলাফল, লগইন, ছুটি, নোটিশসহ যেকোনো বিষয়ে প্রশ্ন করুন, অথবা নিচের বিষয় থেকে বেছে নিন।",
    },
  ]);
  const listRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const ask = async (text) => {
    const question = text.trim();
    if (!question || typing) return;
    const history = messages.slice(-6);
    setMessages((prev) => [...prev, { from: "user", text: question }]);
    setInput("");
    setTyping(true);
    const faq = findAnswer(question);
    if (faq) {
      timerRef.current = setTimeout(() => {
        setTyping(false);
        setMessages((prev) => [
          ...prev,
          { from: "bot", text: faq.answer, link: faq.link },
        ]);
        setChips(
          faq.related && faq.related.length ? faq.related : QUICK_QUESTIONS
        );
      }, 450);
      return;
    }
    // জ্ঞানভাণ্ডারে না পেলে Gemini AI-কে জিজ্ঞেস করা হয়;
    // AI না থাকলে/ভুল হলে আগের fallback উত্তরই দেখায়।
    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          history: history.map((m) => ({ from: m.from, text: m.text })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.reply) {
        setMessages((prev) => [...prev, { from: "bot", text: data.reply }]);
        setChips(QUICK_QUESTIONS);
        return;
      }
      throw new Error("fallback");
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text: FALLBACK,
          link: { href: "/advice", label: "পরামর্শ বাক্সে লিখুন" },
        },
      ]);
      setChips(QUICK_QUESTIONS);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-5 z-[9999] print:hidden">
      {open && (
        <div className="mb-3 flex h-[28rem] max-h-[calc(100vh-9rem)] w-[min(21rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#04122d]">
          <div className="flex items-center justify-between bg-gradient-to-r from-emerald-800 to-emerald-600 px-4 py-2.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25">
                <TwoPeopleIcon className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[15px] font-bold leading-tight">সহায়তা বট</p>
                <p className="text-xs text-emerald-100">
                  গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
                </p>
              </div>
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
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    message.from === "user"
                      ? "rounded-br-sm bg-emerald-600 text-white"
                      : "rounded-bl-sm bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  <p>{message.text}</p>
                  {message.link && (
                    <Link
                      href={message.link.href}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:bg-slate-700 dark:text-emerald-300"
                    >
                      {message.link.label} →
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <p className="rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-sm text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                  লিখছে…
                </p>
              </div>
            )}
          </div>

          <div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto px-4 py-3">
            {chips.map((question) => (
              <button
                key={question}
                onClick={() => ask(question)}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-slate-600 dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-slate-700"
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
              placeholder="আপনার প্রশ্ন লিখুন… (বাংলা/English)"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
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
        className="ml-auto flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-emerald-800 to-emerald-600 pl-1.5 pr-4 text-sm font-semibold tracking-wide text-white shadow-lg shadow-emerald-950/25 ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-950/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        {open ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25">
            <FaTimes aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25"><TwoPeopleIcon className="h-[22px] w-[22px]" /></span>
        )}
        সহায়তা
      </button>
    </div>
  );
}
