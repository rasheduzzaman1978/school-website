"use client";

import Marquee from "react-fast-marquee";

export default function BreakingNews() {
  const messages = [
    "আসসালামু আলাইকুম। গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ে স্বাগতম।",
    "এতদ্বারা সম্মানিত সকল অভিভাবক ও শিক্ষার্থীদের অবগতির জন্য জানানো যাচ্ছে যে, আগামী ২৪ ডিসেম্বর, ২০২৬ তারিখে বৃহস্পতিবার সকাল ১০ঃ০০ ঘটিকায় তৃতীয় প্রান্তিক মূল্যায়নের (বার্ষিক পরীক্ষা) ফলাফল ঘোষণা এবং ২০২৭ শিক্ষাবর্ষের নতুন বই বিতরণ করা হবে।",
    "নতুন শিক্ষাবর্ষে ৪+ থেকে ৫+ বয়সী শিশুদের এবং প্রথম শ্রেণি থেকে ৫ম শ্রেণির শিক্ষার্থীদের ভর্তি কার্যক্রম শুরু হয়েছে। আগ্রহী অভিভাবকদের প্রয়োজনীয় তথ্যের জন্য বিদ্যালয় অফিসে যোগাযোগ করার অনুরোধ করা হলো।",
    "সম্মানিত অভিভাবকদের জানানো যাচ্ছে যে, শিক্ষার্থীদের নিয়মিত বিদ্যালয়ে উপস্থিতি নিশ্চিত করতে বিশেষভাবে অনুরোধ করা হলো।",
    "শিক্ষার্থীদের পড়াশোনার অগ্রগতিতে অভিভাবকদের সহযোগিতা একান্ত কাম্য।",
    "সকল শিক্ষার্থীকে বিদ্যালয়ের নির্ধারিত পোশাক পরিধান করে যথাসময়ে বিদ্যালয়ে উপস্থিত হওয়ার জন্য নির্দেশনা দেওয়া হলো।",
    "শিক্ষার্থীদের লেখাপড়ার পাশাপাশি নৈতিক শিক্ষা, শৃঙ্খলা ও পরিচ্ছন্নতার প্রতি বিশেষ গুরুত্ব দেওয়ার জন্য সম্মানিত অভিভাবকদের অনুরোধ জানানো হলো।",
    "বিদ্যালয়ের যাবতীয় তথ্য, বিজ্ঞপ্তি ও গুরুত্বপূর্ণ ঘোষণা জানতে নিয়মিত বিদ্যালয়ের ওয়েবসাইট ভিজিট করুন।",
  ];

  return (
    <div className="flex items-center print:hidden bg-white dark:bg-gray-900 text-gray-900 dark:text-white border dark:border-gray-700 py-2 px-2 sm:px-4">

      {/* Label */}
      <span className="shrink-0 bg-blue-600 dark:bg-red-500 text-white px-2 sm:px-3 py-1 rounded text-xs sm:text-sm font-semibold">
        📢 ঘোষণা
      </span>

      {/* Marquee */}
      <div className="flex-1 min-w-0 ml-2 sm:ml-4 overflow-hidden">
        <Marquee
          speed={70}
          gradient={false}
          pauseOnHover
        >
          {messages.map((message, index) => (
            <span
              key={index}
              className="mx-4 sm:mx-8 whitespace-nowrap text-xs sm:text-sm md:text-base"
            >
              🔹 {message}
              <span className="mx-3 sm:mx-4 text-blue-500 dark:text-yellow-400">
                |
              </span>
            </span>
          ))}
        </Marquee>
      </div>

    </div>
  );
}