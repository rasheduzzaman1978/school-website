import { DPE_WATERMARK } from "@/lib/dpeWatermark";

// প্রাথমিক শিক্ষা অধিদপ্তরের লোগো — হালকা ওয়াটারমার্ক (স্ক্রিন ও প্রিন্ট দুটোতেই)
export default function DpeWatermark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={DPE_WATERMARK}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 m-auto w-[520px] max-w-[88%] select-none opacity-[0.16] print:opacity-[0.18] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
    />
  );
}
