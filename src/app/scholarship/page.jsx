import InfoPage from "@/components/InfoPage";
import ScholarshipGallery from "@/components/ScholarshipGallery";

export const metadata = {
  title: "বৃত্তি",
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

export default function ScholarshipPage() {
  return (
    <InfoPage
      title="🎓 বৃত্তি"
      subtitle="বিভিন্ন সালে বৃত্তিপ্রাপ্ত শিক্ষার্থীদের তালিকা ও বৃত্তি পরীক্ষার প্রশ্নকাঠামো — বড় করে দেখতে ছবিতে ক্লিক করুন"
    >
      <h2 className="mb-6 text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        বিভিন্ন সালে বৃত্তিপ্রাপ্ত শিক্ষার্থীদের তালিকা
      </h2>
      <ScholarshipGallery
        images={recipientLists.map((item) => ({
          src: item.src,
          title: `${item.period} বৃত্তিপ্রাপ্তদের তালিকা`,
        }))}
      />

      <h2 className="mb-6 mt-14 text-2xl font-extrabold text-slate-800 dark:text-slate-100">
        প্রাথমিক বিদ্যালয়ের বৃত্তি পরীক্ষার প্রশ্নকাঠামো ২০২৬
      </h2>
      <ScholarshipGallery
        images={questionStructure.map((src, i) => ({
          src,
          title: `প্রশ্নকাঠামো — পৃষ্ঠা ${["১", "২", "৩", "৪"][i]}`,
        }))}
      />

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
