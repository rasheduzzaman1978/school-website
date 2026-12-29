import InfoPage from "@/components/InfoPage";

export const metadata = {
  title: "পরীক্ষার সময়সূচী ২০২৬ | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const rows = [
  ["০১-১২-২০২৬", "মঙ্গলবার", "ইংরেজি", "ইংরেজি"],
  ["০২-১২-২০২৬", "বুধবার", "বাংলা", "বাংলা"],
  ["০৩-১২-২০২৬", "বৃহস্পতিবার", "-----", "প্রাথমিক বিজ্ঞান"],
  ["০৬-১২-২০২৬", "রবিবার", "প্রাথমিক গণিত", "প্রাথমিক গণিত"],
  ["০৭-১২-২০২৬", "সোমবার", "----", "বাংলাদেশ ও বিশ্ব পরিচয়"],
  ["০৮-১২-২০২৬", "মঙ্গলবার", "----", "ইসলাম ও নৈতিক শিক্ষা"],
];

export default function ExamRoutinePage() {
  const cell =
    "border border-slate-300 px-4 py-3 text-center dark:border-slate-600";
  const head = `${cell} bg-blue-600 font-bold text-white`;

  return (
    <InfoPage
      title="তৃতীয় প্রান্তিক মূল্যায়ন ২০২৬"
      subtitle="বার্ষিক পরীক্ষার সময়সূচী — গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়"
    >
      <div className="mb-8 grid gap-5 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            ১ম ও ২য় শ্রেণি
          </h2>
          <p className="mt-2 text-blue-700 dark:text-sky-300">
            সকাল ১০:০০ - ১১:০০ টা পর্যন্ত
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            ৩য়, ৪র্থ ও ৫ম শ্রেণি
          </h2>
          <p className="mt-2 text-blue-700 dark:text-sky-300">
            বিকাল ০১:৩০ - ০৪:০০ টা পর্যন্ত
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
        <table className="w-full border-collapse text-sm sm:text-base">
          <thead>
            <tr>
              <th className={head}>তারিখ</th>
              <th className={head}>দিন</th>
              <th className={head}>১ম ও ২য় শ্রেণি</th>
              <th className={head}>৩য়, ৪র্থ ও ৫ম শ্রেণি</th>
            </tr>
          </thead>
          <tbody className="text-slate-700 dark:text-slate-200">
            {rows.map((row) => (
              <tr
                key={row[0]}
                className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                {row.map((value, i) => (
                  <td key={i} className={cell}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-8 text-center text-slate-600 dark:text-slate-300">
        সকল শিক্ষার্থীদের নির্ধারিত সময়ে পরীক্ষায় অংশগ্রহণ করার জন্য
        অনুরোধ করা হলো। শুভকামনা রইলো সবার জন্য! 🌟
      </p>
    </InfoPage>
  );
}
