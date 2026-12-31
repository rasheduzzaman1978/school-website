import GalleryAlbums from "@/components/GalleryAlbums";
import ExtraGallery from "@/components/ExtraGallery";

export const metadata = {
  title: "গ্যালারি | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const galleryImages = [
  { id: 1, title: "বিদ্যালয় প্রাঙ্গণ", src: "/images/school-1.jpg" },
  { id: 2, title: "শ্রেণীকক্ষ", src: "/images/school-2.jpg" },
  { id: 3, title: "ক্রীড়া প্রতিযোগিতা", src: "/images/school-3.jpg" },
  { id: 4, title: "সাংস্কৃতিক অনুষ্ঠান", src: "/images/school-4.jpg" },
  { id: 5, title: "কম্পিউটার ল্যাব", src: "/images/school-5.jpg" },
  { id: 6, title: "পুরস্কার বিতরণী", src: "/images/school-6.jpg" },
  { id: 7, title: "বিদ্যালয়ের দৃশ্য", src: "/images/school-7.jpg" },
];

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

        <h2 className="mb-6 mt-14 text-2xl font-bold text-slate-800 dark:text-slate-100">
          আরও ছবি
        </h2>
        <ExtraGallery images={galleryImages} />
      </div>
    </main>
  );
}
