import InfoPage, { OLD_SITE } from "@/components/InfoPage";

export const metadata = {
  title: "গান | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const songs = [
  { title: "জাতীয় সঙ্গীত", audio: "primary-song/amar-sonar-bangla.mp4", lyrics: "primary-song-pdf/jatio-songit.jpg" },
  { title: "আমার ভাইয়ের রক্তে রাঙানো একুশে ফেব্রুয়ারি", audio: "primary-song/amar-vaiyer-rokte-rangano.mp3", lyrics: "primary-song-pdf/amar-vaiyer-rokte.jpg" },
  { title: "আমরা করবো জয় একদিন", audio: "primary-song/amra-korbo-joy.mp3", lyrics: "primary-song-pdf/amra-korbo-joy.jpg" },
  { title: "আমরা সবাই রাজা", audio: "primary-song/amra-sobai-raza.mp3", lyrics: "primary-song-pdf/amra-sobai-raja.jpg" },
  { title: "চল চল চল ঊর্ধ্ব গগনে বাজে মাদল", audio: "primary-song/chal-chal-chal.mp3", lyrics: "primary-song-pdf/chol-chol-chol.jpg" },
  { title: "এই সুন্দর ফুল সুন্দর ফল", audio: "primary-song/ei-sundor-ful.mp3", lyrics: "primary-song-pdf/ei-sundor-ful.jpg" },
  { title: "নিজের হাতে কাজ করো", audio: "primary-song/nizer-hate-kaj-koro.mp3", lyrics: "primary-song-pdf/nijer-hate.jpg" },
  { title: "প্রজাপতি প্রজাপতি কোথায় পেলে ভাই", audio: "primary-song/projapoti-projapoti.mp3", lyrics: "primary-song-pdf/projapoti.jpg" },
  { title: "রক্ত দিয়ে নাম লিখেছি বাংলাদেশের নাম", audio: "primary-song/rokto-diye-nam-likhechi.mp3", lyrics: "primary-song-pdf/rokto-diye-nam.jpg" },
  { title: "আনন্দলোকে মঙ্গলালোকে", audio: "primary-song/anondoloke-mongolaloke.mp3", lyrics: "primary-song-pdf/anondoloke.jpg" },
  { title: "ধন ধান্যে পুষ্পে ভরা আমাদের", audio: "primary-song/dhonodhane-pushpevora.mp3", lyrics: "primary-song-pdf/dhonodhanne.jpg" },
  { title: "আল্লাহ মেঘ দেন", audio: "primary-song/allah-megh-den.MP3", lyrics: "primary-song-pdf/allah-megh-den.jpg" },
];

const bn = (n) => String(n).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

export default function SongsPage() {
  return (
    <InfoPage
      title="🎵 প্রাথমিকের ১২টি গান"
      subtitle="পাঠ্যসূচির গান শুনুন ও গানের কথা দেখুন"
    >
      <div className="grid gap-5 md:grid-cols-2">
        {songs.map((song, i) => (
          <div
            key={song.audio}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#04122d]"
          >
            <p className="text-sm font-semibold text-green-700 dark:text-green-300">
              গান {bn(i + 1)}
            </p>
            <h2 className="mb-4 mt-1 text-lg font-bold text-slate-800 dark:text-slate-100">
              {song.title}
            </h2>
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <audio
              controls
              preload="none"
              src={`${OLD_SITE}/${song.audio}`}
              className="w-full"
            >
              আপনার ব্রাউজার অডিও ট্যাগ সাপোর্ট করে না।
            </audio>
            <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
              <a
                href={`${OLD_SITE}/${song.lyrics}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-green-600 px-4 py-2 text-white transition hover:bg-green-700"
              >
                📄 গানের কথা
              </a>
              <a
                href={`${OLD_SITE}/${song.audio}`}
                download
                className="rounded-full bg-slate-100 px-4 py-2 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                ⬇️ ডাউনলোড
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#04122d]">
        <h2 className="mb-2 text-lg font-bold text-slate-800 dark:text-slate-100">
          আরও গানের কথা
        </h2>
        <p className="mb-4 text-slate-600 dark:text-slate-300">
          প্রিয় ফুল শাপলা গানের কথা (ছবি আকারে)।
        </p>
        <a
          href={`${OLD_SITE}/primary-song-pdf/prio-ful-shapla.jpg`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700"
        >
          📄 প্রিয় ফুল শাপলা — গানের কথা
        </a>
      </div>
    </InfoPage>
  );
}
