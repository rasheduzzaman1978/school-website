import GalleryAlbums from "@/components/GalleryAlbums";

export const metadata = {
  title: "গ্যালারি | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};


export default function GalleryPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 transition-colors duration-300 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 p-8 text-white shadow-lg">
          <h1 className="text-3xl font-bold lg:text-4xl">📸 বিদ্যালয় গ্যালারি</h1>
          <p className="mt-2 text-white/90">
            আমাদের বিদ্যালয় কার্যক্রমের কিছু মুহূর্ত — অ্যালবাম বেছে ছবি দেখুন,
            বড় করে দেখতে ছবিতে ক্লিক করুন
          </p>
        </div>

        <GalleryAlbums />

      </div>
    </main>
  );
}
