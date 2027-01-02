import { notFound } from "next/navigation";
import { FiBell, FiCalendar } from "react-icons/fi";
import { activeNotices } from "@/lib/notices";
import NoticeDetailActions from "@/components/NoticeDetailActions";

export function generateStaticParams() {
  return activeNotices.map((n) => ({ id: String(n.id) }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const notice = activeNotices.find((n) => String(n.id) === id);
  return { title: notice ? notice.title : "নোটিশ" };
}

export default async function NoticeDetailPage({ params }) {
  const { id } = await params;
  const notice = activeNotices.find((n) => String(n.id) === id);
  if (!notice) notFound();
  const date = new Date(notice.publishDate).toLocaleDateString("bn-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return (
    <main className="min-h-screen bg-gradient-to-b from-emerald-50 via-slate-50 to-slate-50 px-4 py-10 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-950">
      <article className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 px-6 py-8 text-white md:px-10">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {notice.isImportant && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950">
                <FiBell size={12} /> গুরুত্বপূর্ণ
              </span>
            )}
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">
              {notice.category}
            </span>
            <span className="inline-flex items-center gap-1 text-sm text-white/90">
              <FiCalendar size={14} /> প্রকাশ: {date}
            </span>
          </div>
          <h1 className="text-2xl font-bold leading-snug md:text-3xl">
            {notice.title}
          </h1>
          <p className="mt-3 text-sm text-white/85">
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়, উল্লাপাড়া, সিরাজগঞ্জ
          </p>
        </div>
        <div className="px-6 py-8 md:px-10">
          <div className="whitespace-pre-line text-justify leading-loose text-slate-700 dark:text-slate-300">
            {notice.content}
          </div>
          <NoticeDetailActions noticeId={notice.id} />
        </div>
      </article>
    </main>
  );
}
