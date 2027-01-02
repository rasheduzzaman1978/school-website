import { DPE_WATERMARK } from "@/lib/dpeWatermark";

// প্রাথমিক শিক্ষা অধিদপ্তরের লোগো — সরবরাহ করা প্রশংসাপত্র PDF-এর মতো
// বড়, পেজের মাঝখানে, উপর থেকে নিচ পর্যন্ত বিস্তৃত হালকা ওয়াটারমার্ক
export default function DpeWatermark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={DPE_WATERMARK}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-auto w-[56%] max-w-none -translate-x-1/2 -translate-y-1/2 scale-y-[1.25] select-none object-contain opacity-[0.20] print:opacity-[0.22] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
    />
  );
}
