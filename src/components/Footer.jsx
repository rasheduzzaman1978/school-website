import Image from "next/image";
import Link from "next/link";
import {
  FaFacebookF,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaExternalLinkAlt,
  FaGlobe,
} from "react-icons/fa";
import { FaWhatsapp } from "react-icons/fa6";

export default function Footer() {
  const quickLinks = [
    { name: "বিদ্যালয়ের তথ্য", href: "/school-info" },
    { name: "শিক্ষকবৃন্দ", href: "/teachers" },
    { name: "শিক্ষার্থীবৃন্দ", href: "/students" },
    { name: "ফলাফল", href: "/results" },
    { name: "নোটিশ বোর্ড", href: "/notices" },
    { name: "ভর্তি তথ্য", href: "/admissions" },
  ];

  const portalLinks = [
    { name: "IPEMIS পোর্টাল", href: "https://login.ipemis.dpe.gov.bd/" },
    {
      name: "প্রাথমিক উপবৃত্তি",
      href: "https://pesp.finance.gov.bd/pesp/login/",
    },
    { name: "প্রভিডেন্ট ফান্ড চেক", href: "https://www.cafopfm.gov.bd" },
  ];

  // সাইট শেষ হালনাগাদের সময় — deploy/build-এর সময়, বাংলাদেশ সময়ে বাংলায়
  const lastUpdated = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());

  const currentYear = new Date().toLocaleDateString("bn-BD", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
  });

  return (
    <footer className="mt-12 print:hidden border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-[#04122d]">
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* ১. ব্র্যান্ড */}
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="https://rasheduzzaman1978.github.io/my-school-project/school_image/school-logo.png"
                alt="বিদ্যালয়ের লোগো"
                width={56}
                height={56}
                className="rounded-full border-2 border-yellow-400"
              />
              <h3 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">
                গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
              </h3>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300 md:text-base">
              শৃঙ্খলা, নৈতিকতা ও মানসম্মত প্রাথমিক শিক্ষার অঙ্গীকারে নিবেদিত
              একটি আদর্শ বিদ্যাপীঠ।
            </p>
            <p className="mt-3 flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
              <FaMapMarkerAlt className="mt-1 shrink-0 text-blue-600" />
              <span>
                গ্রামঃ পারকুল, ডাকঘরঃ গয়হাট্টা-৬৭৬২, উপজেলাঃ উল্লাপাড়া,
                জেলাঃ সিরাজগঞ্জ।
              </span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="tel:+8801716651946"
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                <FaPhoneAlt /> কল করুন
              </a>
              <a
                href="https://wa.me/8801716651946"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-green-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-green-700"
              >
                <FaWhatsapp /> WhatsApp
              </a>
              <a
                href="mailto:ggps1929@gmail.com"
                className="inline-flex items-center gap-2 rounded-full bg-slate-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                <FaEnvelope /> ই-মেইল
              </a>
            </div>
          </div>

          {/* ২. দ্রুত লিংক */}
          <div>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              দ্রুত লিংক
            </h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-slate-600 transition-colors duration-300 hover:text-blue-600 dark:text-slate-300"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ৩. যোগাযোগ ও সরকারি পোর্টাল */}
          <div>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              যোগাযোগ ও পোর্টাল
            </h3>
            <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <FaMapMarkerAlt className="mt-1 shrink-0 text-blue-600" />
                <span>গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ</span>
              </li>
              <li className="flex items-center gap-3">
                <FaPhoneAlt className="shrink-0 text-blue-600" />
                <a href="tel:+8801716651946" className="hover:text-blue-600">
                  +880 1716-651946
                </a>
              </li>
              <li className="flex items-center gap-3">
                <FaEnvelope className="shrink-0 text-blue-600" />
                <a
                  href="mailto:ggps1929@gmail.com"
                  className="break-all hover:text-blue-600"
                >
                  ggps1929@gmail.com
                </a>
              </li>
            </ul>
            <p className="mb-3 mt-5 font-semibold text-slate-800 dark:text-slate-100">
              সরকারি পোর্টাল
            </p>
            <ul className="space-y-3 text-sm">
              {portalLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-slate-600 transition-colors duration-300 hover:text-blue-600 dark:text-slate-300"
                  >
                    <FaGlobe className="shrink-0 text-blue-600" />
                    {link.name}
                    <FaExternalLinkAlt size={10} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* ৪. ডিজাইনার ও ডেভেলপার */}
          <div>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              ✦ ডিজাইনার ও ডেভেলপার
            </h3>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-white/5">
              <div className="flex items-center gap-3">
                {/* পুরনো সাইটের ছবি লিংক করা হয়েছে */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://rasheduzzaman1978.github.io/my-school-project/teachers-staff/rashed.jpg"
                  alt="Md. Rasheduzzaman"
                  className="h-14 w-14 rounded-full border-2 border-yellow-400 object-cover"
                  loading="lazy"
                />
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    Md. Rasheduzzaman
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    প্রধান শিক্ষক (ভারপ্রাপ্ত)
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়, উল্লাপাড়া, সিরাজগঞ্জ
              </p>
              <a
                href="https://www.facebook.com/md.rasheduzzaman.rashed.227094"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                <FaFacebookF /> ফেসবুকে যোগাযোগ করুন
                <FaExternalLinkAlt size={10} />
              </a>
            </div>
          </div>
        </div>

        {/* নিচের অংশ */}
        <div className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-700">
          <p className="text-center text-sm font-medium text-slate-600 dark:text-slate-300">
            🕒 সাইটটি শেষ হাল-নাগাদ করা হয়েছে: {lastUpdated}
          </p>
          <div className="mt-3 flex flex-col items-center justify-between gap-2 md:flex-row">
            <p className="text-center text-sm text-slate-500 dark:text-slate-400">
              © {currentYear} Goyhatta MGPS. সর্বস্বত্ব সংরক্ষিত।
            </p>
            <p className="text-center text-sm text-slate-500 dark:text-slate-400">
              🌹 প্রাথমিক বিদ্যালয়ের সাথে সংশ্লিষ্ট সবার জন্য নিবেদিত 🌹
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
