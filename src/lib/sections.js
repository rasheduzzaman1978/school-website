// শাখার অভিন্ন তালিকা — যেসব শ্রেণি/বিদ্যালয়ে শাখা নেই,
// সেখানে "প্রযোজ্য নয়" সংরক্ষিত মান হিসেবে থাকবে।
export const SECTION_NA = "প্রযোজ্য নয়";
export const SECTIONS = ["ক", "খ", SECTION_NA];

const NA_ALIASES = ["", "-", "—", "–", "নেই", "প্রযোজ্য নয়", "প্রযোজ্য নয়", "n/a", "na", "none"];

// Excel/ফর্মের নানা আকারের শাখার মান → সংরক্ষিত মান
export const normalizeSection = (value) => {
  const raw = String(value ?? "").trim();
  if (NA_ALIASES.includes(raw.toLowerCase())) return SECTION_NA;
  return raw.replace(/\s*শাখা\s*$/, "").trim() || SECTION_NA;
};

export const isSectionNA = (value) =>
  normalizeSection(value) === SECTION_NA;

// তালিকা/নম্বরপত্র/সনদে দেখানো: প্রযোজ্য নয় হলে "—"
export const sectionDisplay = (value) =>
  isSectionNA(value) ? "—" : String(value).trim();

// "শাখা ক" আকারে; প্রযোজ্য নয় হলে শুধু "শাখা —"
export const sectionLabel = (value) => `শাখা ${sectionDisplay(value)}`;
