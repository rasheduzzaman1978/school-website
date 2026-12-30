import { FaTrophy } from "react-icons/fa";
import { Spinner, SlowHint } from "@/components/Loader";

export default function Loading() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#020817]">
      <section className="bg-gradient-to-br from-[#04122d] via-blue-700 to-green-600 px-4 py-16 text-center text-white md:py-20">
        <div className="mx-auto flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-white/15 text-3xl text-yellow-300">
          <FaTrophy />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold md:text-4xl">
          ফলাফল লোড হচ্ছে...
        </h1>
        <p className="mt-2 flex items-center justify-center gap-2 text-blue-50">
          <Spinner className="h-4 w-4" /> অনুগ্রহ করে একটু অপেক্ষা করুন
        </p>
        <div className="[&_p]:text-blue-100">
          <SlowHint />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-3xl bg-white shadow-sm dark:bg-[#04122d]"
            />
          ))}
        </div>

        <div className="mt-8 space-y-4 rounded-3xl bg-white p-6 shadow-sm dark:bg-[#04122d]">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
