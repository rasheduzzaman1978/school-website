// বিদ্যালয়ের তথ্য সেটিংস — অন্য বিদ্যালয়ও যেন নিজের তথ্য বসাতে পারে।
// ডিফল্ট = গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের বর্তমান তথ্য;
// ডিফল্ট অপরিবর্তিত থাকলে সনদপত্রে আগের ব্যানার ছবিটাই দেখায়।

export const DEFAULT_SCHOOL_SETTINGS = {
  name: "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
  address: "গ্রাম: পারকুল, ডাকঘর: গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ",
  established: "১৯২৯",
  emisCode: "91115010701",
  schoolCode: "১১৭৮৫৩",
  email: "ggps1929@gmail.com",
  logo: null,
};

const SETTINGS_API =
  "https://goyhatta-gps-server.onrender.com/school-settings";

export const isDefaultSchoolSettings = (settings) => {
  if (!settings || settings.logo) return false;
  return [
    "name",
    "address",
    "established",
    "emisCode",
    "schoolCode",
    "email",
  ].every(
    (field) =>
      String(settings[field] || "").trim() ===
      DEFAULT_SCHOOL_SETTINGS[field]
  );
};

// প্রকাশ্য তথ্য, তাই সরাসরি ব্যাকএন্ড থেকে আনা যায়;
// সার্ভার ঘুমিয়ে থাকলে/ব্যর্থ হলে ডিফল্ট তথ্যই ব্যবহার হবে।
export async function fetchSchoolSettings() {
  try {
    const res = await fetch(SETTINGS_API, { cache: "no-store" });
    if (!res.ok) return { ...DEFAULT_SCHOOL_SETTINGS };
    const data = await res.json();
    const settings = data?.data || data;
    if (!settings?.name) return { ...DEFAULT_SCHOOL_SETTINGS };
    return { ...DEFAULT_SCHOOL_SETTINGS, ...settings };
  } catch {
    return { ...DEFAULT_SCHOOL_SETTINGS };
  }
}
