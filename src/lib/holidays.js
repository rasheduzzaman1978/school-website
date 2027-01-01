// ছুটির তালিকা ২০২৭ (সাইটের /holidays পেজের তথ্য অনুযায়ী) ও
// কর্মদিবসের হিসাব: শুক্রবার ও শনিবার সাপ্তাহিক ছুটি এবং
// তালিকার ছুটি বাদ দিয়ে কর্মদিবস ধরা হয়।

export const HOLIDAY_RANGES_2027 = [
  ["2027-01-06", "2027-01-06", "শব-ই-মিরাজ"],
  ["2027-01-24", "2027-01-24", "শব-ই-বরাত"],
  ["2027-02-11", "2027-02-11", "শ্রী শ্রী সরস্বতী পূজা"],
  ["2027-02-20", "2027-02-20", "মাঘী পূর্ণিমা"],
  ["2027-02-21", "2027-02-21", "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস"],
  ["2027-02-24", "2027-03-13", "পবিত্র রমজান ও ঈদুল ফিতর"],
  ["2027-03-22", "2027-03-22", "শুভ দোলযাত্রা"],
  ["2027-03-26", "2027-03-26", "স্বাধীনতা ও জাতীয় দিবস"],
  ["2027-03-28", "2027-03-28", "ইস্টার সানডে"],
  ["2027-04-12", "2027-04-12", "বৈসাবি উৎসব"],
  ["2027-04-13", "2027-04-13", "চৈত্র সংক্রান্তি"],
  ["2027-04-14", "2027-04-14", "বাংলা নববর্ষ"],
  ["2027-05-01", "2027-05-01", "মে দিবস"],
  ["2027-05-16", "2027-05-27", "ঈদুল আযহা ও গ্রীষ্মকালীন অবকাশ"],
  ["2027-06-16", "2027-06-16", "পবিত্র আশুরা (মহররম)"],
  ["2027-07-28", "2027-07-28", "আখেরী চাহার সোম্বা"],
  ["2027-08-05", "2027-08-05", "জুলাই গণঅভ্যুত্থান দিবস"],
  ["2027-08-15", "2027-08-15", "ঈদ-ই-মিলাদুন্নবী (সা.)"],
  ["2027-08-25", "2027-08-25", "শুভ জন্মাষ্টমী"],
  ["2027-09-13", "2027-09-13", "ফাতেহা-ই-ইয়াজদাহম"],
  ["2027-10-07", "2027-10-11", "দুর্গাপূজা"],
  ["2027-10-14", "2027-10-14", "শ্রী শ্রী লক্ষ্মীপূজা/প্রবারণা পূর্ণিমা"],
  ["2027-10-28", "2027-10-28", "শ্রী শ্রী শ্যামাপূজা"],
  ["2027-11-07", "2027-11-07", "জাতীয় বিপ্লব ও সংহতি দিবস"],
  ["2027-12-14", "2027-12-28", "শীতকালীন অবকাশ, বিজয় দিবস ও বড়দিন"],
];

const pad = (n) => String(n).padStart(2, "0");
export const isoOf = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

// নির্দিষ্ট তারিখে ছুটি থাকলে ছুটির নাম, নইলে null
export function holidayName(isoDate) {
  const found = HOLIDAY_RANGES_2027.find(
    ([from, to]) => isoDate >= from && isoDate <= to
  );
  return found ? found[2] : null;
}

// শুক্রবার (5) / শনিবার (6) সাপ্তাহিক ছুটি
export function weeklyHolidayName(isoDate) {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  if (day === 5) return "শুক্রবার (সাপ্তাহিক ছুটি)";
  if (day === 6) return "শনিবার (সাপ্তাহিক ছুটি)";
  return null;
}

export const dayOffName = (isoDate) =>
  holidayName(isoDate) || weeklyHolidayName(isoDate);

// মাসের কর্মদিবস ও বাদ যাওয়া ছুটির দিনের তালিকা।
// চলতি মাস হলে আজ পর্যন্ত (Asia/Dhaka) কর্মদিবস ধরা হয়,
// যাতে মাস শেষ হওয়ার আগেই শতকরা হার কমে না যায়।
export function monthWorkingDays(year, month, todayIso) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const working = [];
  const excluded = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = isoOf(year, month, d);
    if (todayIso && iso > todayIso) continue;
    const off = dayOffName(iso);
    if (off) excluded.push({ date: iso, name: off });
    else working.push(iso);
  }
  return { working, excluded, totalWorkingDays: working.length };
}

export const todayIsoDhaka = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

// নির্দিষ্ট সময়ের (তারিখ থেকে তারিখ) দিনের হিসাব:
// মোট দিন, শুক্র-শনি, ছুটির তালিকার ছুটি (শুক্র-শনিতে পড়লে দ্বৈত গণনা নয়),
// কর্মদিবস = মোট − শুক্র-শনি − ছুটির তালিকার ছুটি।
export function rangeBreakdown(fromIso, toIso) {
  const out = {
    totalDays: 0,
    weeklyHolidays: [],
    listHolidays: [],
    workingDays: [],
  };
  if (!fromIso || !toIso || fromIso > toIso) return out;
  const start = new Date(`${fromIso}T00:00:00Z`);
  const end = new Date(`${toIso}T00:00:00Z`);
  for (let t = start.getTime(); t <= end.getTime(); t += 86400000) {
    const d = new Date(t);
    const iso = isoOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    out.totalDays += 1;
    const weekly = weeklyHolidayName(iso);
    const listed = holidayName(iso);
    if (weekly) out.weeklyHolidays.push({ date: iso, name: weekly });
    else if (listed) out.listHolidays.push({ date: iso, name: listed });
    else out.workingDays.push(iso);
  }
  return out;
}

// পুরো মাসের দিনের হিসাব (মাসের মোট দিন থেকে শুক্র-শনি ও ছুটি বাদে কর্মদিবস)
export function monthBreakdown(year, month) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return rangeBreakdown(isoOf(year, month, 1), isoOf(year, month, daysInMonth));
}
