"use client";

// ছুটির দরখাস্তের চিঠি — প্রধান শিক্ষকের দেওয়া নমুনা (PDF) অনুযায়ী হুবহু কাঠামো।
// শিক্ষক: প্রধান শিক্ষক বরাবর; প্রধান শিক্ষক: উপজেলা সহকারী প্রাথমিক শিক্ষা
// অফিসার বরাবর; শিক্ষার্থী: প্রধান শিক্ষক বরাবর।

import { toBengaliDigits } from "@/lib/studentId";
import { LEAVE_TYPE_LABELS, daysLabelBn, formatDateLongBn } from "@/lib/leave";

const SCHOOL = "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়";
const PLACE = "উল্লাপাড়া, সিরাজগঞ্জ";

function SignatureBlock({ signature, lines, boldFirst = false, className = "w-64" }) {
  return (
    <div className={`${className} max-w-full`}>
      <div className="flex h-16 items-end">
        {signature ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={signature}
            alt="স্বাক্ষর"
            className="max-h-16 w-auto object-contain"
          />
        ) : null}
      </div>
      {lines.map((line, i) => (
        <p
          key={i}
          className={`${boldFirst && i === 0 ? "font-bold" : ""} ${
            line === SCHOOL
              ? "whitespace-nowrap text-[15px] leading-7 tracking-tight"
              : ""
          }`}
        >
          {line}
        </p>
      ))}
    </div>
  );
}

export default function LeaveApplicationLetter({ app }) {
  if (!app) return null;
  const days = app.days || 0;
  const from = formatDateLongBn(app.fromDate);
  const to = formatDateLongBn(app.toDate);
  const dateRange =
    app.fromDate === app.toDate
      ? `${from} তারিখ`
      : `${from} তারিখ থেকে ${to} তারিখ পর্যন্ত`;
  const used = app.usedDaysBefore ?? 0;

  let addressee;
  let subject;
  let body;
  let applicantLines;
  if (app.type === "head") {
    addressee = [
      "উপজেলা সহকারী প্রাথমিক শিক্ষা অফিসার",
      `${PLACE}।`,
    ];
    subject = `বিষয়ঃ ${daysLabelBn(days)} দিনের নৈমিত্তিক ছুটির জন্য আবেদন।`;
    body = (
      <>
        <p className="text-justify leading-8">
          সবিনয় নিবেদন এই যে, আমি নিম্নস্বাক্ষরকারী আপনার অধীনে গয়হাট্টা
          ক্লাস্টারাধীন {SCHOOL}ের একজন প্রধান শিক্ষক (ভারপ্রাপ্ত) হিসেবে কর্মরত
          আছি। {app.reason} কারণে আগামী {dateRange} {daysLabelBn(days)} দিন
          ছুটির বিশেষ প্রয়োজন।
        </p>
        <p className="mt-5 text-justify leading-8">
          প্রকাশ থাকে যে, আমি চলতি শিক্ষাবর্ষে {daysLabelBn(used)} দিন নৈমিত্তিক
          ছুটি ভোগ করেছি। আরও প্রকাশ থাকে যে, আমি নৈমিত্তিক ছুটিতে থাকাকালীন
          বিদ্যালয় পরিচালনা করবেন অত্র বিদ্যালয়ের সহকারী শিক্ষক জনাব{" "}
          {app.substituteName || "………………"}।
        </p>
      </>
    );
    applicantLines = [
      app.applicantName,
      "প্রধান শিক্ষক (ভারপ্রাপ্ত)",
      SCHOOL,
      `${PLACE}।`,
    ];
  } else if (app.type === "student") {
    const s = app.student || {};
    addressee = ["প্রধান শিক্ষক", SCHOOL, `${PLACE}।`];
    subject = `বিষয়ঃ ${daysLabelBn(days)} দিনের ছুটির জন্য আবেদন।`;
    body = (
      <p className="text-justify leading-8">
        সবিনয় নিবেদন এই যে, আমি নিম্নস্বাক্ষরকারী আপনার বিদ্যালয়ের{" "}
        {s.currentClass} শ্রেণির{""}
        {s.currentSection && s.currentSection !== "প্রযোজ্য নয়" ? ` ${s.currentSection} শাখার` : ""} একজন
        শিক্ষার্থী (রোল নং {toBengaliDigits(s.currentRoll ?? "")}, আইডি{" "}
        {toBengaliDigits(s.studentId || "")})। {app.reason} কারণে {dateRange}{" "}
        {daysLabelBn(days)} দিন ছুটির বিশেষ প্রয়োজন।
      </p>
    );
    applicantLines = [
      app.applicantName,
      `${s.currentClass || ""} শ্রেণি${s.currentSection && s.currentSection !== "প্রযোজ্য নয়" ? `, শাখা ${s.currentSection}` : ""}, রোল ${toBengaliDigits(s.currentRoll ?? "")}`,
      `আইডি: ${toBengaliDigits(s.studentId || "")}`,
      SCHOOL,
    ];
  } else {
    // সহকারী শিক্ষক ও অন্য কর্মচারী (অফিস সহকারী/দপ্তরী কাম নৈশপ্রহরী/
    // পিয়ন/অন্যান্য): প্রধান শিক্ষক বরাবর; পদবি ধরন অনুযায়ী।
    const designation = LEAVE_TYPE_LABELS[app.type] || "সহকারী শিক্ষক";
    addressee = ["প্রধান শিক্ষক", SCHOOL, `${PLACE}।`];
    subject = `বিষয়ঃ ${daysLabelBn(days)} দিনের নৈমিত্তিক ছুটির জন্য আবেদন।`;
    body = (
      <>
        <p className="text-justify leading-8">
          সবিনয় নিবেদন এই যে, আমি নিম্নস্বাক্ষরকারী আপনার অধীনে {SCHOOL}ের
          একজন {designation} হিসেবে কর্মরত আছি। {app.reason} কারণে আগামী{" "}
          {dateRange} {daysLabelBn(days)} দিন ছুটির বিশেষ প্রয়োজন।
        </p>
        <p className="mt-5 text-justify leading-8">
          প্রকাশ থাকে যে, আমি চলতি শিক্ষাবর্ষে {daysLabelBn(used)} দিন নৈমিত্তিক
          ছুটি ভোগ করেছি।
          {app.substituteName
            ? app.type === "teacher"
              ? ` আরও প্রকাশ থাকে যে, আমি নৈমিত্তিক ছুটিতে থাকাকালীন আমার ক্লাসগুলো জনাব ${app.substituteName} সহকারী শিক্ষক নিবেন।`
              : ` আরও প্রকাশ থাকে যে, আমি নৈমিত্তিক ছুটিতে থাকাকালীন আমার দায়িত্ব জনাব ${app.substituteName} পালন করবেন।`
            : ""}
        </p>
      </>
    );
    applicantLines = [app.applicantName, designation, SCHOOL, `${PLACE}।`];
  }

  return (
    <div className="leave-letter mx-auto w-full max-w-[794px] bg-white text-[17px] text-gray-900">
      <p>তারিখঃ {formatDateLongBn(app.applicationDate)} খ্রিষ্টাব্দ</p>

      <div className="mt-8 leading-7">
        <p>বরাবর,</p>
        {addressee.map((line, i) => (
          <p
            key={i}
            className={line === SCHOOL ? "whitespace-nowrap" : ""}
          >
            {line}
          </p>
        ))}
      </div>

      <p className="mt-8">{subject}</p>

      <p className="mt-8">জনাব,</p>
      <div className="mt-1">{body}</div>

      <p className="mt-5 text-justify leading-8">
        অতএব, মহোদয়ের নিকট আবেদন, আমাকে উক্ত {daysLabelBn(days)} দিনের ছুটি
        মঞ্জুর করে কর্মস্থল ত্যাগের অনুমতিদানে আপনার সদয় মর্জি হয়।
      </p>

      <p className="mt-10">নিবেদক,</p>
      <p className="mt-6">আপনার একান্ত অনুগত,</p>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-8">
        <SignatureBlock
          signature={app.applicantSignature}
          lines={applicantLines}
          boldFirst={app.type === "head" || app.type === "student"}
          className="min-w-[300px] flex-1"
        />
        {app.type !== "student" &&
          (app.substituteName || app.type === "head" || app.type === "teacher") && (
          <div>
            <p className="mb-1">অবগত হলাম</p>
            <SignatureBlock
              signature={app.substituteSignature}
              lines={[app.substituteName || "………………", "সহকারী শিক্ষক"]}
            />
          </div>
        )}
        {app.type === "student" && app.guardianName && (
          <SignatureBlock
            signature={null}
            lines={[app.guardianName, "অভিভাবক"]}
          />
        )}
      </div>
    </div>
  );
}
