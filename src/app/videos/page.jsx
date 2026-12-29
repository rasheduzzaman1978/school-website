import InfoPage, { OLD_SITE } from "@/components/InfoPage";

export const metadata = {
  title: "ভিডিও গ্যালারি | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const videos = [
  { title: "বিদ্যালয় ক্যাম্পাস", src: "video/school-campus-video.mp4" },
  { title: "প্রাক-প্রাথমিক শ্রেণি", src: "video/pre-primary-video.mp4" },
  { title: "প্রধান শিক্ষক কক্ষ", src: "video/ht-room-video.mp4" },
  { title: "সহকারী শিক্ষক কক্ষ", src: "video/assistant-teachers-video.mp4" },
  {
    title: "দৈনিক সমাবেশের ধারাবাহিক নিয়মাবলী",
    src: "video/দৈনিক সমাবেশের  ধারাবাহিক নিয়মাবলী.mp4",
  },
];

export default function VideosPage() {
  return (
    <InfoPage
      title="🖼️ ভিডিও গ্যালারি"
      subtitle="বিদ্যালয়ের বিভিন্ন কার্যক্রমের ভিডিও"
    >
      <div className="grid gap-6 md:grid-cols-2">
        {videos.map((video) => (
          <div
            key={video.src}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#04122d]"
          >
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video
              controls
              preload="none"
              src={`${OLD_SITE}/${encodeURI(video.src)}`}
              className="aspect-video w-full bg-black"
            >
              আপনার ব্রাউজার ভিডিও প্লেব্যাক সমর্থন করে না।
            </video>
            <div className="flex items-center justify-between gap-3 p-5">
              <h2 className="font-bold text-slate-800 dark:text-slate-100">
                {video.title}
              </h2>
              <a
                href={`${OLD_SITE}/${encodeURI(video.src)}`}
                download
                className="shrink-0 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                ⬇️ ডাউনলোড
              </a>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
        ভিডিও চালু হতে সময় লাগলে ডাউনলোড করে দেখতে পারেন।
      </p>
    </InfoPage>
  );
}
