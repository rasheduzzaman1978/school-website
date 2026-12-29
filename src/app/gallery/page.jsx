import Image from "next/image";
import GalleryAlbums from "@/components/GalleryAlbums";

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
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {galleryImages.map((image) => (
            <div
              key={image.id}
              className="group relative overflow-hidden rounded-2xl shadow-md transition-all duration-300 hover:shadow-xl"
            >
              <Image
                src={image.src}
                alt={image.title}
                width={400}
                height={300}
                className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <h3 className="text-lg font-bold text-white">{image.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
