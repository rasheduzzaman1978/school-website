import DpeWatermark from "@/components/DpeWatermark";
import { classDisplayLabel } from "@/lib/classes";
import { toBengaliDigits } from "@/lib/studentId";
import { formatDobBn } from "@/lib/bengaliDateWords";

const LOGO =
  "https://rasheduzzaman1978.github.io/my-school-project/school_image/school-logo.png";

const bn = (v) => (v ? toBengaliDigits(v) : "—");
const addr = (d, p) =>
  [d[`${p}Village`] && `গ্রাম: ${d[`${p}Village`]}`,
   d[`${p}PostOffice`] && `ডাকঘর: ${d[`${p}PostOffice`]}`,
   d[`${p}Upazila`] && `উপজেলা: ${d[`${p}Upazila`]}`,
   d[`${p}District`] && `জেলা: ${d[`${p}District`]}`]
    .filter(Boolean).join(", ") || "—";

// ভর্তি ফরমের A4 প্রিন্ট লে-আউট (মূল কাগজের ফরমের মতো)
export default function AdmissionFormPrint({ data = {}, photoUrl = "", referenceNo = "" }) {
  const d = data;
  const childWord = d.gender === "মেয়ে" ? "কন্যা" : "পুত্র";
  const classLabel = d.classApplying ? classDisplayLabel(d.classApplying) : "—";
  const rows = [
    ["ছাত্র/ছাত্রীর নাম (বাংলায়)", d.studentNameBn || "—"],
    ["ছাত্র/ছাত্রীর নাম (ইংরেজিতে)", d.studentNameEn || "—"],
    ["ভাই-বোনের সংখ্যা", bn(d.siblingsCount)],
    ["জন্ম তারিখ", formatDobBn(d.dateOfBirth) || "—"],
    ["জন্ম নিবন্ধন নম্বর", bn(d.birthRegistrationNo)],
    ["পিতার নাম", d.fatherName || "—"],
    ["পিতার আইডি নম্বর", bn(d.fatherNid)],
    ["মাতার নাম", d.motherName || "—"],
    ["মাতার আইডি নম্বর", bn(d.motherNid)],
    ["অভিভাবকের নাম (পিতার অবর্তমানে)", d.guardianName ? `${d.guardianName}${d.guardianRelation ? ` (সম্পর্ক: ${d.guardianRelation})` : ""}` : "—"],
    ["স্থায়ী ঠিকানা", addr(d, "permanent")],
    ["বর্তমান ঠিকানা", addr(d, "current")],
    ["রক্তের গ্রুপ", d.bloodGroup || "—"],
    ["পূর্বের বিদ্যালয়ের নাম (যদি থাকে)", d.previousSchool || "—"],
    ["মায়ের মোবাইল নম্বর (নগদ/বিকাশ/রকেট)", bn(d.motherMobile)],
    ["বাবার মোবাইল নম্বর", bn(d.fatherMobile)],
  ];
  return (
    <div className="admission-print relative mx-auto w-full max-w-[210mm] bg-white px-[12mm] py-[8mm] text-[13px] leading-snug text-black">
      <DpeWatermark />
      <div className="relative z-10">
        {/* হেডার: লোগো বামে, নাম-ঠিকানা মাঝে; ডানে শুধু ছবির বাক্স, কোনো লোগো নয় */}
        <div className="relative">
          <div className="flex items-center justify-center gap-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="বিদ্যালয়ের লোগো" crossOrigin="anonymous" className="h-[68px] w-[68px] shrink-0 object-contain" />
            <div>
              <h1 className="text-[23px] font-extrabold leading-tight text-[#1a7a4a]">গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</h1>
              <p>ডাকঘর: গয়হাট্টা, উপজেলা: উল্লাপাড়া, জেলা: সিরাজগঞ্জ।</p>
              <p>ই-মেইল: ggps1929@gmail.com | মোবাইল: ০১৭১৬-৬৫১৯৪৬</p>
            </div>
          </div>
          <div className="absolute right-0 top-0 flex h-[104px] w-[86px] items-center justify-center overflow-hidden border border-dashed border-slate-500 bg-white/70 text-center text-[10px] text-slate-600">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="শিক্ষার্থীর ছবি" className="h-full w-full object-cover" />
            ) : (
              <span className="p-1">স্কুল ড্রেস পরিহিত ছবি আঠা দিয়ে এখানে লাগিয়ে দিন</span>
            )}
          </div>
        </div>
        <div className="mt-2 border-b-[3px] border-[#1a7a4a]" />
        <p className="mt-2 text-center text-[16px] font-bold underline">ভর্তির আবেদন ফরম</p>
        <div className="mt-1 flex justify-between">
          <span>তারিখ: {formatDobBn(d.applicationDate) || "—"}</span>
          {referenceNo ? <span>আবেদন নম্বর: {toBengaliDigits(referenceNo)}</span> : <span />}
        </div>

        {/* আবেদনপত্র */}
        <div className="mt-2 space-y-1">
          <p>বরাবর,<br />প্রধান শিক্ষক,<br />গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়,<br />উল্লাপাড়া, সিরাজগঞ্জ।</p>
          <p className="font-semibold">বিষয়: {classLabel}-তে ভর্তির জন্য আবেদন।</p>
          <p>
            মহোদয়, বিনীত নিবেদন এই যে, আমার {childWord}{" "}
            <span className="font-bold underline">{d.studentNameBn || "…………………"}</span>-কে
            আপনার বিদ্যালয়ের <span className="font-bold underline">{classLabel}</span>-তে
            ভর্তি করতে ইচ্ছুক। অতএব, অনুগ্রহপূর্বক তাকে উক্ত শ্রেণিতে ভর্তির সুযোগ দিয়ে বাধিত করবেন।
          </p>
          <div className="pt-1 text-left">
            <p>নিবেদক,</p>
            <div className="mt-8 h-px w-56 bg-slate-700" />
            <p className="mt-1">(অভিভাবকের স্বাক্ষর)</p>
          </div>
        </div>

        {/* শিক্ষার্থীর তথ্য: টেবিলের শিরোনাম (মূল ফরম অনুযায়ী) */}
        <p className="mt-3 text-center text-[15px] font-bold underline">ছাত্র/ছাত্রীর তথ্য</p>
        <table className="mt-1 w-full border-collapse">
          <tbody>
            {rows.map(([label, value], i) => (
              <tr key={label}>
                <td className="w-[42%] border border-slate-400 px-2 py-[3px] font-semibold">
                  {toBengaliDigits(i + 1)}. {label}
                </td>
                <td className="border border-slate-400 px-2 py-[3px]">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* অঙ্গীকারনামা */}
        <p className="mt-3 font-bold underline">অঙ্গীকারনামা</p>
        <p className="text-justify">
          আমি অঙ্গীকার করছি যে, উপরে প্রদত্ত সকল তথ্য সঠিক। আমার সন্তান বিদ্যালয়ের সকল
          নিয়ম-কানুন মেনে চলবে এবং নিয়মিত বিদ্যালয়ে উপস্থিত থাকবে। কোনো তথ্য ভুল প্রমাণিত
          হলে ভর্তি বাতিলসহ কর্তৃপক্ষের সিদ্ধান্ত মেনে নিতে বাধ্য থাকব।
        </p>

        {/* স্বাক্ষর */}
        <div className="mt-8 flex justify-between text-center">
          {["ছাত্র/ছাত্রীর স্বাক্ষর", "শ্রেণি শিক্ষকের স্বাক্ষর", "প্রধান শিক্ষকের স্বাক্ষর"].map((t) => (
            <span key={t} className="flex w-1/3 flex-col items-center">
              <span className="block h-px w-44 bg-slate-700" />
              <span className="mt-1">{t}</span>
            </span>
          ))}
        </div>

        <p className="mt-4 border border-slate-400 p-2 text-[12px]">
          <span className="font-bold">বিশেষ দ্রষ্টব্য:</span> জন্মনিবন্ধন কার্ডের ফটোকপি,
          স্কুল ড্রেস পরিহিত ১ কপি পাসপোর্ট সাইজের ছবি, পিতা ও মাতার আইডি কার্ডের
          ফটোকপি সংযুক্ত করতে হবে।
        </p>
      </div>
      <style jsx global>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body * { visibility: hidden; }
          .admission-print, .admission-print * { visibility: visible; }
          .admission-print { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
}

// অনলাইন ভর্তি ফরম

// ভর্তি ফরম প্রিন্ট লে-আউট
