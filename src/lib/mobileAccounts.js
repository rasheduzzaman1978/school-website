// মোবাইল নম্বরে কোন কোন অ্যাকাউন্ট আছে (ভর্তি ফরমের চেকবক্স)
export const MOBILE_ACCOUNT_OPTIONS = [
  { value: "nagad", label: "নগদ" },
  { value: "bkash", label: "বিকাশ" },
  { value: "rocket", label: "রকেট" },
  { value: "bank", label: "ব্যাংক অ্যাকাউন্ট" },
];

export const mobileAccountLabels = (values) =>
  MOBILE_ACCOUNT_OPTIONS.filter((o) =>
    Array.isArray(values) && values.includes(o.value)
  ).map((o) => o.label);

// "নগদ, বিকাশ" — টিক না থাকলে খালি string
export const mobileAccountsText = (values) =>
  mobileAccountLabels(values).join(", ");
