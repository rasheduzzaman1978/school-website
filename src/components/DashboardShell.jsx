"use client";

// লগইন করা ব্যবহারকারীদের জন্য বাম পাশে খাড়া ড্যাশবোর্ড মেনু।
// লগইন অবস্থায় সব পেজেই বামে ফিক্সড (sticky) থাকে; সাধারণ
// দর্শনার্থীর ক্ষেত্রে আসে না। প্রিন্টে কখনো আসে না।

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { ROLE_LABELS, GENERAL_ROLES } from "@/lib/roles";

const MENUS = {
  admin: [
    { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
    { name: "ব্যবহারকারী ব্যবস্থাপনা", path: "/users", icon: "👥" },
    { name: "শিক্ষার্থী তথ্য", path: "/student-info", icon: "🧑‍🎓" },
    { name: "শিশু জরিপ", path: "/child-survey", icon: "🧒" },
    { name: "ফলাফল এন্ট্রি", path: "/results", icon: "✏️" },
    { name: "ফলাফল প্রকাশ", path: "/results/publish", icon: "📢" },
    { heading: "সনদপত্র" },
    { name: "প্রশংসাপত্র", path: "/certificates/testimonial", icon: "🏅", indent: true },
    { name: "প্রত্যয়নপত্র", path: "/certificates/certificate", icon: "📜", indent: true },
    { name: "ছাড়পত্র", path: "/certificates/transfer", icon: "📄", indent: true },
    { name: "অনলাইন আবেদনের তালিকা", path: "/admissions/applications", icon: "📝" },
    { name: "প্রাপ্ত পরামর্শ বার্তা", path: "/advice/messages", icon: "💬" },
    { name: "ছুটির দরখাস্ত", path: "/leave", icon: "📝" },
    { name: "শিক্ষার্থী হাজিরা", path: "/attendance", icon: "✅" },
    { name: "শ্রেণি প্রমোশন", path: "/student-info/promotion", icon: "⬆️" },
    { name: "শিক্ষক তথ্য ব্যবস্থাপনা", path: "/teacher-profile", icon: "🧑‍🏫" },
    { name: "বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য", path: "/smc", icon: "🏫" },
    { name: "বিদ্যালয় সেটিংস", path: "/school-settings", icon: "🏫" },
    { name: "প্রোফাইল", path: "/profile", icon: "👤" },
  ],
  teacher: [
    { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
    { name: "ফলাফল এন্ট্রি", path: "/results", icon: "✏️" },
    { name: "শিক্ষার্থী তথ্য", path: "/student-info", icon: "🧑‍🎓" },
    { name: "শিশু জরিপ", path: "/child-survey", icon: "🧒" },
    { name: "ছুটির দরখাস্ত", path: "/leave", icon: "📝" },
    { name: "শিক্ষার্থী হাজিরা", path: "/attendance", icon: "✅" },
    { name: "আমার তথ্য ও রুটিন", path: "/teacher-profile", icon: "🧑‍🏫" },
    { name: "বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য", path: "/smc", icon: "🏫" },
    { name: "প্রোফাইল", path: "/profile", icon: "👤" },
  ],
  student: [
    { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
    { name: "আমার নম্বরপত্র / ফলাফল", path: "/results", icon: "📄" },
    { name: "পরীক্ষার সূচি", path: "/exam-routine", icon: "🗓️" },
    { name: "ছুটির তালিকা", path: "/holidays", icon: "🌴" },
    { name: "ছুটির দরখাস্ত", path: "/leave", icon: "📝" },
    { name: "আমার হাজিরা", path: "/attendance", icon: "✅" },
    { heading: "পড়াশোনা ও মজা" },
    { name: "ফলাফল চেক", path: "/results/check", icon: "🔎", indent: true },
    { name: "নোটিশ", path: "/notices", icon: "📢", indent: true },
    { name: "ভর্তি তথ্য", path: "/admissions", icon: "🎒", indent: true },
    { name: "ক্লাস রুটিন", path: "/teachers", icon: "🕘", indent: true },
    { name: "বর্ণমালা ও নামতা", path: "/learn/posters", icon: "🔤", indent: true },
  ],
  pending: [{ name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" }],
};
const GENERAL_MENU = [
  { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
  { name: "নোটিশ", path: "/notices", icon: "📢" },
  { name: "প্রোফাইল", path: "/profile", icon: "👤" },
];
// কর্মচারীরা (অফিস সহকারী/দপ্তরী কাম নৈশপ্রহরী/পিয়ন/অন্যান্য)
// ছুটির দরখাস্তও দিতে পারবেন; অভিভাবক পারবেন না।
const STAFF_MENU = [
  { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
  { name: "ছুটির দরখাস্ত", path: "/leave", icon: "📝" },
  { name: "নোটিশ", path: "/notices", icon: "📢" },
  { name: "প্রোফাইল", path: "/profile", icon: "👤" },
];
for (const r of GENERAL_ROLES)
  MENUS[r] = r === "guardian" ? GENERAL_MENU : STAFF_MENU;

// লগইন/পাসওয়ার্ড পেজ ছাড়া সব পেজেই sidebar থাকবে
const AUTH_PREFIXES = ["/login", "/signup", "/forgot-password", "/reset-password"];
const isInternalPath = (pathname) =>
  !AUTH_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = authClient.useSession();
  const [me, setMe] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [promotionEnabled, setPromotionEnabled] = useState(false);

  const internal = isInternalPath(pathname || "");

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!internal) return;
    let cancelled = false;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        setMe(d);
        if (d?.role === "admin" || d?.role === "teacher") {
          fetch("/api/promotion-settings", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((s) => { if (!cancelled) setPromotionEnabled(s?.enabled === true); })
            .catch(() => {});
        }
        if (d?.role === "student") {
          fetch("/api/student/me", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((s) => {
              if (!cancelled) setStudentProfile(s?.profile || null);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [internal, pathname]);

  const role = me?.role;
  const menu = MENUS[role];

  // সাধারণ পেজ, লগইন ছাড়া, বা বন্ধ অ্যাকাউন্ট — sidebar নয়
  if (!internal || !menu) return children;

  const name =
    role === "student"
      ? studentProfile?.name || "শিক্ষার্থী"
      : me?.user?.name || session.data?.user?.name || "";
  const photo =
    role === "student"
      ? studentProfile?.photo || null
      : session.data?.user?.image || null;
  const subtitle =
    role === "student" && studentProfile
      ? `${studentProfile.currentClass || ""} শ্রেণি${
          studentProfile.currentSection
            ? `, শাখা ${studentProfile.currentSection === "প্রযোজ্য নয়" ? "—" : studentProfile.currentSection}`
            : ""
        }`
      : ROLE_LABELS[role] || "";

  // সবচেয়ে লম্বা মিলে যাওয়া পথটাই সক্রিয় (যেমন প্রমোশন বনাম শিক্ষার্থী তথ্য)
  const activePath = menu
    .filter(
      (item) =>
        item.path &&
        (pathname === item.path || pathname.startsWith(item.path + "/"))
    )
    .sort((a, b) => b.path.length - a.path.length)[0]?.path;

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } catch {}
    await fetch("/api/student-pin/logout", { method: "POST" }).catch(() => {});
    setMe(null);
    setStudentProfile(null);
    router.replace("/login");
    router.refresh();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-emerald-800 via-emerald-900 to-teal-950 text-white shadow-xl ring-1 ring-amber-400/40">
      {/* ছবি, নাম ও ভূমিকা */}
      <div className="border-b border-white/10 bg-white/5 px-5 py-5 text-center">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt={name}
            className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-amber-400/80"
          />
        ) : (
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-700 text-4xl ring-4 ring-amber-400/80">
            👤
          </div>
        )}
        <p className="mt-3 break-words text-lg font-extrabold leading-snug">
          {name}
        </p>
        <span className="mt-1 inline-block rounded-full bg-amber-400 px-3 py-0.5 text-xs font-bold text-emerald-950">
          {subtitle}
        </span>
      </div>

      {/* মেনু */}
      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="ড্যাশবোর্ড মেনু">
        {menu.map((item, i) =>
          item.heading ? (
            <p
              key={i}
              className="px-3 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-amber-300/90"
            >
              {item.heading}
            </p>
          ) : (
            <Link
              key={item.path}
              href={item.path}
              className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition ${
                item.indent ? "ml-4" : ""
              } ${
                activePath === item.path
                  ? "bg-amber-400 text-emerald-950 shadow-md"
                  : "text-emerald-50 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span>{item.path === "/student-info/promotion" && !promotionEnabled ? `🔒 ${item.name}` : item.name}</span>
            </Link>
          )
        )}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/90 px-3 py-2.5 font-bold text-white transition hover:bg-red-500"
        >
          🚪 লগআউট
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-[1600px] items-start gap-4 px-2 sm:px-4 print:block print:max-w-none print:p-0">
      {/* ডেস্কটপ: বামে খাড়া sidebar */}
      <aside className="sticky top-24 my-4 hidden h-[calc(100vh-7rem)] w-64 shrink-0 lg:block print:hidden">
        {sidebarContent}
      </aside>

      <div className="min-w-0 flex-1 print:w-full">
        {/* মোবাইল: মেনু খোলার বাটন */}
        <div className="sticky top-[66px] z-40 -mx-1 bg-white/90 px-1 py-2 backdrop-blur dark:bg-[#04122d]/90 md:top-20 lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 font-bold text-white shadow-md ring-1 ring-amber-400/60"
            aria-label="ড্যাশবোর্ড মেনু খুলুন"
          >
            ☰ ড্যাশবোর্ড মেনু
          </button>
        </div>
        {children}
      </div>

      {/* মোবাইল drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden print:hidden">
          <button
            type="button"
            aria-label="মেনু বন্ধ করুন"
            className="absolute inset-0 bg-black/60"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] p-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="বন্ধ করুন"
              className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-lg font-bold text-white"
            >
              ✕
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}
    </div>
  );
}
