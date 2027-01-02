import Link from "next/link";
import { notFound } from "next/navigation";
import { notices } from "@/lib/notices";

export function generateStaticParams() {
  return notices.map((n) => ({ id: String(n.id) }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const notice = notices.find((n) => String(n.id) === id);
  return { title: notice ? notice.title : "নোটিশ" };
}

export default async function NoticeDetailPage({ params }) {
  const { id } = await params;
  const notice = notices.find((n) => String(n.id) === id);
  if (!notice) notFound();
  const date = new Date(notice.publishDate).toLocaleDateString("bn-BD", {
    year: "numeric", month: "long", day: "numeric",
  });
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-zinc-950 py-10 px-4">
      <article className="mx-auto max-w-4xl rounded-2xl bg-white dark:bg-zinc-900 shadow-md border border-slate-200 dark:border-zinc-800 p-6 md:p-10">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-full text-xs font-medium">{notice.category}</span>
          <span className="text-sm text-slate-500 dark:text-slate-400">প্রকাশ: {date}</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-slate-100 mb-6">{notice.title}</h1>
        <div className="whitespace-pre-line text-slate-700 dark:text-slate-300 leading-relaxed">{notice.content}</div>
        <Link href="/notices" className="inline-block mt-8 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-xl">← সব নোটিশ</Link>
      </article>
    </main>
  );
}
