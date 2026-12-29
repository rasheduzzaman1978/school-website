export const OLD_SITE =
  "https://rasheduzzaman1978.github.io/my-school-project";

export default function InfoPage({ title, subtitle, children }) {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#020817]">
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-green-600 text-white">
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-yellow-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 py-14 text-center md:px-6 md:py-20">
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-blue-50 md:text-lg">
              {subtitle}
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
        {children}
      </section>
    </main>
  );
}

export function InfoImage({ src, alt }) {
  const url = `${OLD_SITE}/${src}`;
  return (
    <figure className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
      <a href={url} target="_blank" rel="noopener noreferrer">
        {/* পুরনো সাইট থেকে সরাসরি ছবি; বড় করে দেখতে ক্লিক করুন */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} className="w-full" loading="lazy" />
      </a>
      <figcaption className="px-5 py-3 text-center text-sm text-slate-500 dark:text-slate-400">
        🔍 বড় করে দেখতে ছবিতে ক্লিক করুন
      </figcaption>
    </figure>
  );
}
