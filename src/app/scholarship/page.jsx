import InfoPage, { OLD_SITE } from "@/components/InfoPage";

export const metadata = {
  title: "বৃত্তি | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const recipientLists = [
  { period: "১৯৭৫–১৯৮০", src: "results/schoolarship-students/schoolarship_1975-1980.jpg" },
  { period: "১৯৮১–১৯৯৩", src: "results/schoolarship-students/schoolarship_1981-1993.jpg" },
  { period: "১৯৯৪–২০০৮", src: "results/schoolarship-students/schoolarship_1994-2008.jpg" },
  { period: "২০০৯–২০১১", src: "results/schoolarship-students/schoolarship_2009-2011.jpg" },
  { period: "২০১২–২০১৩", src: "results/schoolarship-students/schoolarship_2012-2013.jpg" },
  { period: "২০১৪–২০১৭", src: "results/schoolarship-students/schoolarship_2014-2017.jpg" },
  { period: "২০১৮–২০১৯", src: "results/schoolarship-students/schoolarship_2018-2019.jpg" },
];

const questionStructure = [
  "schoolarship-question-form/1.jpg",
  "schoolarship-question-form/2.jpg",
  "schoolarship-question-form/3.jpg",
  "schoolarship-question-form/4.jpg",
];

function ImageCard({ src, alt, caption }) {
  const url = `${OLD_SITE}/${src}`;
  return (
    <figure className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
      <a href={url} target="_blank" rel="noopener noreferrer">
        {/* পুরনো সাইট থেকে সরাসরি ছবি; বড় করে দেখতে ক্লিক করুন */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} loading="lazy" className="w-full" />
      </a>
      <figcaption className="px-5 py-3 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
        {caption} · 🔍 বড় করে দেখতে ক্লিক করুন
      </figcaption>
    </figure>
  );
}

export default function ScholarshipPage() {
  return (
    <InfoPage
      title="🎓 বৃত্তি"
      subtitle="বিভিন্ন সালে বৃত্তিপ্রাপ্ত শিক্ষার্থীদের তালিকা ও বৃত্তি পরীক্ষার প্রশ্নকাঠামো"
    >
      <h2 className="mb-6 text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        বিভিন্ন সালে বৃত্তিপ্রাপ্ত শিক্ষার্থীদের তালিকা
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        {recipientLists.map((item) => (
          <ImageCard
            key={item.src}
            src={item.src}
            alt={`${item.period} বৃত্তিপ্রাপ্তদের তালিকা`}
            caption={`${item.period} বৃত্তিপ্রাপ্তদের তালিকা`}
          />
        ))}
      </div>

      <h2 className="mb-6 mt-14 text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        প্রাথমিক বিদ্যালয়ের বৃত্তি পরীক্ষার প্রশ্নকাঠামো ২০২৬
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        {questionStructure.map((src, i) => (
          <ImageCard
            key={src}
            src={src}
            alt={`বৃত্তি পরীক্ষার প্রশ্নকাঠামো — পৃষ্ঠা ${i + 1}`}
            caption={`প্রশ্নকাঠামো — পৃষ্ঠা ${["১", "২", "৩", "৪"][i]}`}
          />
        ))}
      </div>

      <div className="mt-14 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
        <h2 className="mb-2 text-lg font-bold text-slate-800 dark:text-slate-100">
          ২য় প্রান্তিক মূল্যায়নের প্রশ্নকাঠামো
        </h2>
        <p className="text-slate-600 dark:text-slate-300">
          প্রশ্নকাঠামো শীঘ্রই সংযুক্ত করা হবে।
        </p>
      </div>
    </InfoPage>
  );
}
