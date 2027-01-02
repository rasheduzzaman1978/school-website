"use client";

// গ্রামের ড্রপডাউন — সব পেজে একই তালিকা (src/lib/villages.js)।
// "অন্যান্য" বাছলে নাম লেখার ঘর আসে; আগে থেকে সংরক্ষিত তালিকার বাইরের
// গ্রামের নাম থাকলে সেটি "অন্যান্য" হিসেবে নামসহই দেখায়, তথ্য হারায় না।

import { useEffect, useState } from "react";
import { VILLAGES, OTHER_VILLAGE, isListedVillage } from "@/lib/villages";

export default function VillageSelect({
  value,
  onChange,
  inputCls = "",
  label,
  labelCls = "",
  placeholder = "গ্রাম বেছে নিন",
  customPlaceholder = "গ্রামের নাম লিখুন",
}) {
  const current = String(value || "");
  const [custom, setCustom] = useState(
    () => !!current.trim() && !isListedVillage(current)
  );

  // বাইরে থেকে মান বদলালে (যেমন রেকর্ড সিলেক্ট/রিসেট) মোড মিলিয়ে নেওয়া;
  // ফাঁকা মানে ব্যবহারকারীর বেছে নেওয়া "অন্যান্য" মোড ধরে রাখা হয়।
  useEffect(() => {
    if (current.trim()) setCustom(!isListedVillage(current));
  }, [current]);

  const selectValue = custom ? OTHER_VILLAGE : current;

  return (
    <div>
      {label && <label className={labelCls}>{label}</label>}
      <select
        className={inputCls}
        value={selectValue}
        onChange={(e) => {
          if (e.target.value === OTHER_VILLAGE) {
            setCustom(true);
            // তালিকার গ্রাম থেকে "অন্যান্য"-তে গেলে ঘর ফাঁকা করে লিখতে দেওয়া;
            // আগের নিজের লেখা নাম থাকলে সেটি থেকে যায়
            if (isListedVillage(current)) onChange("");
          } else {
            setCustom(false);
            onChange(e.target.value);
          }
        }}
      >
        <option value="">{placeholder}</option>
        {VILLAGES.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
        <option value={OTHER_VILLAGE}>{OTHER_VILLAGE}</option>
      </select>
      {custom && (
        <input
          className={`${inputCls} mt-2`}
          value={current}
          onChange={(e) => onChange(e.target.value)}
          placeholder={customPlaceholder}
        />
      )}
    </div>
  );
}
