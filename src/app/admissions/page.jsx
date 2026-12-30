import Link from "next/link";
import {
  FaBookOpen,
  FaCheckCircle,
  FaChild,
  FaClipboardList,
  FaFileAlt,
  FaGraduationCap,
  FaHeart,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaQuestionCircle,
  FaSchool,
  FaUsers,
  FaWhatsapp,
} from "react-icons/fa";

export const metadata = {
  title: "ভর্তি | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
  description:
    "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ে ভর্তির শ্রেণি, প্রয়োজনীয় কাগজপত্র ও ভর্তির ধাপসমূহ।",
};

const classes = [
  {
    name: "প্রাক-প্রাথমিক",
    description: "খেলার ছলে শেখা, ভাষা ও সামাজিক দক্ষতার সুন্দর সূচনা।",
    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  },
  {
    name: "প্রথম শ্রেণি",
    description: "বাংলা, গণিত ও ইংরেজির মজবুত ভিত্তি গড়ে তোলা হয়।",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  },
  {
    name: "দ্বিতীয় শ্রেণি",
    description: "পড়া, লেখা ও হিসাবের দক্ষতা ধাপে ধাপে বিকশিত হয়।",
    color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  },
  {
    name: "তৃতীয় শ্রেণি",
    description: "বিষয়ভিত্তিক জ্ঞান ও সৃজনশীল চিন্তার বিকাশে জোর দেওয়া হয়।",
    color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  },
  {
    name: "চতুর্থ শ্রেণি",
    description: "আত্মবিশ্বাস, নেতৃত্ব ও সহশিক্ষা কার্যক্রমে অংশগ্রহণ বাড়ে।",
    color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  },
  {
    name: "পঞ্চম শ্রেণি",
    description: "প্রাথমিক শিক্ষা সমাপনী ও মাধ্যমিকের জন্য প্রস্তুতি নেওয়া হয়।",
    color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  },
];

const documents = [
  "শিক্ষার্থীর জন্ম নিবন্ধন সনদের ফটোকপি",
  "পিতা ও মাতার জাতীয় পরিচয়পত্রের ফটোকপি",
  "শিক্ষার্থীর সাম্প্রতিক পাসপোর্ট সাইজের ছবি",
  "পূর্ববর্তী বিদ্যালয়ের ছাড়পত্র (প্রযোজ্য ক্ষেত্রে)",
  "টিকাদান কার্ডের ফটোকপি (প্রাক-প্রাথমিক ও প্রথম শ্রেণির ক্ষেত্রে, থাকলে)",
  "অভিভাবকের সচল মোবাইল নম্বর",
];

const steps = [
  {
    title: "তথ্য জেনে নিন",
    description:
      "কোন শ্রেণিতে ভর্তি করাতে চান তা ঠিক করে বিদ্যালয়ের অফিসে যোগাযোগ করুন। আসন ও ভর্তির সময় জেনে নিন।",
  },
  {
    title: "ভর্তি ফরম পূরণ করুন",
    description:
      "বিদ্যালয় থেকে ভর্তি ফরম সংগ্রহ করে শিক্ষার্থী ও অভিভাবকের তথ্য সঠিকভাবে পূরণ করুন।",
  },
  {
    title: "কাগজপত্র জমা দিন",
    description:
      "প্রয়োজনীয় কাগজপত্রসহ পূরণ করা ফরম বিদ্যালয়ের অফিসে জমা দিন।",
  },
  {
    title: "ভর্তি নিশ্চিত করুন",
    description:
      "তথ্য যাচাই শেষে অফিস থেকে ভর্তি নিশ্চিত করা হবে এবং শ্রেণি কার্যক্রমের তথ্য জানানো হবে।",
  },
];

const features = [
  {
    icon: FaBookOpen,
    title: "মানসম্মত পাঠদান",
    description: "প্রশিক্ষণপ্রাপ্ত শিক্ষকবৃন্দের যত্নশীল ও নিয়মিত পাঠদান।",
  },
  {
    icon: FaHeart,
    title: "শিশুবান্ধব পরিবেশ",
    description: "নিরাপদ, আনন্দময় ও উৎসাহব্যঞ্জক শেখার পরিবেশ।",
  },
  {
    icon: FaUsers,
    title: "অভিভাবকের সঙ্গে যোগাযোগ",
    description: "শিক্ষার্থীর অগ্রগতি নিয়ে অভিভাবকদের সঙ্গে নিয়মিত যোগাযোগ।",
  },
  {
    icon: FaGraduationCap,
    title: "সহশিক্ষা কার্যক্রম",
    description: "খেলাধুলা, সাংস্কৃতিক অনুষ্ঠান ও সৃজনশীল কার্যক্রমে অংশগ্রহণের সুযোগ।",
  },
];

const faqs = [
  {
    question: "কোন কোন শ্রেণিতে ভর্তি নেওয়া হয়?",
    answer:
      "প্রাক-প্রাথমিক থেকে পঞ্চম শ্রেণি পর্যন্ত ভর্তি নেওয়া হয়। তবে আসন খালি থাকা সাপেক্ষে ভর্তি সম্পন্ন হয়, তাই আগে অফিসে যোগাযোগ করে নিশ্চিত হয়ে নিন।",
  },
  {
    question: "ভর্তির জন্য বয়স কত হতে হবে?",
    answer:
      "শ্রেণি অনুযায়ী বয়স সরকারি নির্দেশনা অনুসারে নির্ধারিত হয়। আপনার শিশুর জন্ম তারিখ অনুযায়ী কোন শ্রেণিতে ভর্তি উপযুক্ত হবে, তা জানতে বিদ্যালয়ের অফিসে যোগাযোগ করুন।",
  },
  {
    question: "অন্য বিদ্যালয় থেকে এসে ভর্তি হওয়া যাবে কি?",
    answer:
      "হ্যাঁ, আসন খালি থাকলে অন্য বিদ্যালয় থেকে আসা শিক্ষার্থীও ভর্তি হতে পারবে। সেক্ষেত্রে পূর্ববর্তী বিদ্যালয়ের ছাড়পত্র জমা দিতে হবে।",
  },
  {
    question: "ভর্তি সম্পর্কে আরও তথ্য কোথায় পাব?",
    answer:
      "বিদ্যালয়ের অফিসে সরাসরি এসে অথবা ফোন ও WhatsApp-এর মাধ্যমে যোগাযোগ করে ভর্তি সংক্রান্ত সব তথ্য জানতে পারবেন।",
  },
];

export default function AdmissionsPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#020817]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-green-600 text-white">
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-yellow-300/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 text-center md:px-6 md:py-24">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur">
            <FaSchool />
            ২০২৭ শিক্ষাবর্ষে ভর্তি চলমান
          </span>

          <h1 className="mx-auto mt-6 max-w-4xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-6xl">
            আপনার শিশুর সুন্দর
            <span className="block text-yellow-300">শিক্ষাজীবনের শুরু হোক এখানেই</span>
          </h1>

          <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-blue-50 md:text-lg">
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ে প্রাক-প্রাথমিক থেকে
            পঞ্চম শ্রেণি পর্যন্ত ভর্তির তথ্য, প্রয়োজনীয় কাগজপত্র ও
            ভর্তির ধাপসমূহ এখানে দেওয়া হলো।
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href="tel:+8801716651946"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-7 py-3.5 font-bold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-yellow-300 sm:w-auto"
            >
              <FaPhoneAlt />
              ভর্তির তথ্যের জন্য কল করুন
            </a>

            <Link
              href="/contact"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/50 bg-white/10 px-7 py-3.5 font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20 sm:w-auto"
            >
              <FaMapMarkerAlt />
              বিদ্যালয়ের ঠিকানা দেখুন
            </Link>
          </div>
        </div>
      </section>

      {/* ২০২৭ ভর্তি বিজ্ঞপ্তি (পুরনো সাইট থেকে) */}
      <section className="mx-auto max-w-7xl px-4 pt-12 md:px-6">
        <div className="rounded-3xl border border-green-200 bg-green-50 p-6 shadow-sm dark:border-green-900/50 dark:bg-green-900/20 md:p-8">
          <h2 className="text-xl font-extrabold text-green-800 dark:text-green-300 md:text-2xl">
            📢 ভর্তি ২০২৭
          </h2>
          <p className="mt-3 leading-relaxed text-slate-700 dark:text-slate-200">
            ২০২৭ শিক্ষাবর্ষে ৪+, ৫+ (প্রাক-প্রাথমিক) এবং ১ম থেকে ৫ম
            শ্রেণিতে ভর্তি কার্যক্রম চলমান। ভর্তি সংক্রান্ত যেকোনো
            সহায়তার জন্য বিদ্যালয় অফিসে যোগাযোগ করুন।
          </p>
          <ul className="mt-4 list-disc space-y-1 pl-6 text-slate-700 dark:text-slate-200">
            <li>প্রাক-প্রাথমিক (৪+ বছর)</li>
            <li>প্রাক-প্রাথমিক (৫+ বছর)</li>
            <li>১ম থেকে ৫ম শ্রেণি (আসন সাপেক্ষে)</li>
          </ul>
          <p className="mt-4 text-slate-700 dark:text-slate-200">
            🕒 অফিস: রবিবার – বৃহস্পতিবার (সকাল ৯:০০ – বিকেল ৪:১৫) ·
            মোবাইল: 01716-651946
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admissions/apply"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-7 py-3.5 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-800"
            >
              <FaClipboardList />
              অনলাইনে ভর্তি ফরম পূরণ করুন
            </Link>
          <a
            href="https://rasheduzzaman1978.github.io/my-school-project/admission-form.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-7 py-3.5 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-green-800"
          >
            <FaFileAlt />
            ভর্তি ফরম ডাউনলোড (PDF)
          </a>
          </div>
        </div>
      </section>

      {/* Classes */}
      <section className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            <FaChild />
            ভর্তিযোগ্য শ্রেণি
          </span>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
            কোন শ্রেণিতে ভর্তি করাতে চান?
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            প্রতিটি শ্রেণিতে শিশুর বয়স ও সামর্থ্য অনুযায়ী আনন্দময়
            পরিবেশে শেখার ব্যবস্থা রয়েছে।
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((item) => (
            <article
              key={item.name}
              className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-700 dark:bg-[#04122d]"
            >
              <div
                className={`inline-flex rounded-2xl px-4 py-2 text-lg font-extrabold ${item.color}`}
              >
                {item.name}
              </div>
              <p className="mt-4 leading-relaxed text-slate-600 dark:text-slate-300">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Documents and steps */}
      <section className="bg-white py-14 dark:bg-slate-950 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 md:px-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-xl text-white">
                <FaFileAlt />
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                প্রয়োজনীয় কাগজপত্র
              </h2>
            </div>

            <p className="mt-4 text-slate-600 dark:text-slate-300">
              ভর্তির সময় নিচের কাগজপত্রগুলো সঙ্গে আনুন। মূল কপি দেখানোর
              জন্য সঙ্গে রাখা ভালো।
            </p>

            <ul className="mt-6 space-y-3">
              {documents.map((document) => (
                <li
                  key={document}
                  className="flex items-start gap-3 rounded-2xl bg-white p-4 text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200"
                >
                  <FaCheckCircle className="mt-1 shrink-0 text-green-600" />
                  <span>{document}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-600 text-xl text-white">
                <FaClipboardList />
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                ভর্তির ধাপসমূহ
              </h2>
            </div>

            <div className="mt-7 space-y-5">
              {steps.map((step, index) => (
                <div key={step.title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-green-600 text-lg font-extrabold text-white shadow-md">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>বিশেষ দ্রষ্টব্য:</strong> ভর্তির তারিখ, আসন সংখ্যা ও
              অন্যান্য তথ্য শিক্ষাবর্ষ অনুযায়ী পরিবর্তিত হতে পারে। ভর্তির
              আগে বিদ্যালয়ের অফিস থেকে সর্বশেষ তথ্য নিশ্চিত করে নিন।
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
            কেন আমাদের বিদ্যালয়?
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            ১৯২৯ সাল থেকে এলাকার শিশুদের মানসম্মত শিক্ষা দেওয়ার
            ঐতিহ্য বহন করে চলেছে আমাদের বিদ্যালয়।
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-700 dark:bg-[#04122d]"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-green-600 text-2xl text-white shadow-md">
                  <Icon />
                </span>
                <h3 className="mt-5 font-extrabold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-14 dark:bg-slate-950 md:py-20">
        <div className="mx-auto max-w-4xl px-4 md:px-6">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-300">
              <FaQuestionCircle />
              সাধারণ জিজ্ঞাসা
            </span>
            <h2 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
              অভিভাবকদের সাধারণ প্রশ্ন
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-[#04122d]"
              >
                <summary className="cursor-pointer list-none font-bold text-slate-900 marker:hidden dark:text-white">
                  {faq.question}
                </summary>
                <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#04122d] via-blue-800 to-green-700 p-8 text-center text-white shadow-2xl md:p-12">
          <div className="absolute -top-16 right-0 h-56 w-56 rounded-full bg-white/10 blur-3xl" />

          <div className="relative">
            <h2 className="text-2xl font-extrabold md:text-4xl">
              আজই আপনার শিশুর ভর্তির তথ্য জেনে নিন
            </h2>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-blue-50">
              গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়, গ্রাম: পারকুল,
              ডাকঘর: গয়হাট্টা-৬৭৬২, উপজেলা: উল্লাপাড়া, জেলা: সিরাজগঞ্জ।
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <a
                href="tel:+8801716651946"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 font-bold text-blue-800 shadow-lg transition hover:-translate-y-0.5 sm:w-auto"
              >
                <FaPhoneAlt />
                +880 1716-651946
              </a>

              <a
                href="https://wa.me/8801716651946"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-500 px-7 py-3.5 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-green-400 sm:w-auto"
              >
                <FaWhatsapp className="text-xl" />
                WhatsApp-এ বার্তা পাঠান
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
