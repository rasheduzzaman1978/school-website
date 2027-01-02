"use client";
// বর্ণমালা ও নামতার পোস্টার — দেখা ও প্রিন্ট
import { useState } from "react";

const BN = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const SWARA = ["অ","আ","ই","ঈ","উ","ঊ","ঋ","এ","ঐ","ও","ঔ"];
const BANJAN = ["ক","খ","গ","ঘ","ঙ","চ","ছ","জ","ঝ","ঞ","ট","ঠ","ড","ঢ","ণ","ত","থ","দ","ধ","ন","প","ফ","ব","ভ","ম","য","র","ল","শ","ষ","স","হ","ড়","ঢ়","য়","ৎ","ং","ঃ","ঁ"];
const KAR = ["া আ-কার","ি ই-কার","ী ঈ-কার","ু উ-কার","ূ ঊ-কার","ৃ ঋ-কার","ে এ-কার","ৈ ঐ-কার","ো ও-কার","ৌ ঔ-কার"];
const CAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const SMALL = "abcdefghijklmnopqrstuvwxyz".split("");
const COLORS = ["bg-rose-100 text-rose-700","bg-amber-100 text-amber-700","bg-emerald-100 text-emerald-700","bg-sky-100 text-sky-700","bg-violet-100 text-violet-700","bg-pink-100 text-pink-700"];

function Letters({ title, letters }) {
  return (
    <section className="poster rounded-3xl border-4 border-emerald-300 bg-white p-5 print:border-2">
      <h2 className="text-center text-3xl font-extrabold text-emerald-700">{title}</h2>
      <div className="mt-4 grid grid-cols-5 gap-3 sm:grid-cols-8">
        {letters.map((l, i) => (
          <div key={l + i} className={`flex aspect-square items-center justify-center rounded-2xl ${l.length > 2 ? "text-xl" : "text-4xl"} font-extrabold shadow-sm ${COLORS[i % COLORS.length]}`}>{l}</div>
        ))}
      </div>
    </section>
  );
}
function Namta({ from, to }) {
  return (
    <section className="poster rounded-3xl border-4 border-amber-300 bg-white p-5 print:border-2">
      <h2 className="text-center text-3xl font-extrabold text-amber-700">নামতা {BN(from)}–{BN(to)}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: to - from + 1 }, (_, k) => from + k).map((n, i) => (
          <div key={n} className={`rounded-2xl p-3 ${COLORS[i % COLORS.length]}`}>
            <p className="text-center text-xl font-extrabold">{BN(n)}-এর নামতা</p>
            <ul className="mt-1 text-center font-semibold leading-6">
              {Array.from({ length: 10 }, (_, j) => j + 1).map((m) => (
                <li key={m}>{BN(n)} × {BN(m)} = {BN(n * m)}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function PostersPage() {
  const [tab, setTab] = useState("bornomala");
  const tabs = [["bornomala", "🔤 বর্ণমালা"], ["kar", "✍️ কার-চিহ্ন"], ["cap", "🔠 Capital Letters"], ["small", "🔡 Small Letters"], ["namta1", "✖️ নামতা ১–১০"], ["namta2", "✖️ নামতা ১১–২০"]];
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <style>{`@media print { body * { visibility: hidden; } .poster, .poster * { visibility: visible; } .poster { position: absolute; inset: 0; } @page { size: A4 portrait; margin: 10mm; } }`}</style>
      <h1 className="text-center text-3xl font-extrabold text-emerald-700">🌈 বর্ণমালা ও নামতার পোস্টার</h1>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-full px-5 py-2 font-bold shadow ${tab === k ? "bg-emerald-600 text-white" : "bg-white text-emerald-700"}`}>{label}</button>
        ))}
        <button onClick={() => window.print()} className="rounded-full bg-amber-500 px-5 py-2 font-bold text-white shadow">🖨️ প্রিন্ট করো</button>
      </div>
      {tab === "bornomala" && (<div className="space-y-5"><Letters title="স্বরবর্ণ" letters={SWARA} /><Letters title="ব্যঞ্জনবর্ণ" letters={BANJAN} /></div>)}
      {tab === "kar" && <Letters title="বাংলা কার-চিহ্ন" letters={KAR} />}
      {tab === "cap" && <Letters title="English Capital Letters" letters={CAP} />}
      {tab === "small" && <Letters title="English Small Letters" letters={SMALL} />}
      {tab === "namta1" && <Namta from={1} to={10} />}
      {tab === "namta2" && <Namta from={11} to={20} />}
    </main>
  );
}
