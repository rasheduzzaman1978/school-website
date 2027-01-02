"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { FaBars, FaChevronDown, FaLock, FaTimes } from "react-icons/fa";
import { FiLogIn } from "react-icons/fi";

import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";

import {
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
} from "@heroui/navbar";

import { Avatar, Button } from "@heroui/react";
import { authClient } from "@/lib/auth-client";
import { permissionMessage, resolveRole, ROLE_LABELS, GENERAL_ROLES } from "@/lib/roles";
import { toBengaliDigits } from "@/lib/studentId";
import { PermissionModal } from "@/components/PermissionAlert";

export default function CustomNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpenMenu, setMobileOpenMenu] = useState(null);
  const [nestedOpen, setNestedOpen] = useState(null);
  const [mobileNestedOpen, setMobileNestedOpen] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  // Better Auth Session
  const session = authClient.useSession();

  const user = session.data?.user;
  const isPending = session.isPending;
  const role = resolveRole(user);
  // শিক্ষার্থীর পিন লগইন (কুকি) — মেনুতে ড্যাশবোর্ড দেখানোর জন্য
  const [studentSession, setStudentSession] = useState(false);
  const [studentProfile, setStudentProfile] = useState(null);
  const [viaAccount, setViaAccount] = useState(false);
  useEffect(() => {
    // শিক্ষক/Admin সেশনে শিক্ষার্থীর প্রোফাইল লাগে না; যুক্ত শিক্ষার্থী
    // অ্যাকাউন্ট ও পিন লগইনে নিজের ছবি/নাম আনা হয়
    if (user && role !== "student") return;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const isStudent = d?.role === "student";
        setViaAccount(!!d?.viaAccount);
        setStudentSession(isStudent);
        if (isStudent) {
          // নিজের ছবি/নাম শুধু নিজের সেশনেই আসে
          fetch("/api/student/me", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((s) => setStudentProfile(s?.profile || null))
            .catch(() => {});
        } else {
          setStudentProfile(null);
        }
      })
      .catch(() => {});
  }, [user, role, pathname]);

  const effectiveRole = role || (studentSession ? "student" : null);
  // অনুমতি না থাকলে লক করা মেনুতে ক্লিকে অ্যালার্ট বার্তা
  const [permissionAlert, setPermissionAlert] = useState(null);
  const showPermissionAlert = (allowedRoles) => {
    setOpenMenu(null);
    setMobileOpenMenu(null);
    setIsMenuOpen(false);
    setPermissionAlert({
      message: permissionMessage(effectiveRole, allowedRoles),
      needLogin: !effectiveRole,
    });
  };
  const isLocked = (sub) =>
    !!sub.roles && !sub.roles.includes(effectiveRole);

  // Navigation Links
  const navLinks = [
    { name: "হোম", path: "/" },
    { name: "শিক্ষক", path: "/teachers" },
    { name: "শিক্ষার্থী", path: "/students" },
    { name: "ফলাফল", path: "/results" },
    { name: "ভর্তি", path: "/admissions" },
    { name: "গ্যালারি", path: "/gallery" },
    { name: "নোটিশ", path: "/notices" },
  ];

  // ড্রপডাউন মেনুসমূহ (মূল পথ -> সাবমেনু)
  const dropdownLinks = {
    "/": [
      { name: "হোম পেজ", path: "/" },
      { name: "ড্যাশবোর্ড", path: "/dashboard", roles: ["admin", "teacher", "student", "pending", ...GENERAL_ROLES] },
      { name: "প্রোফাইল", path: "/profile", roles: ["admin", "teacher", ...GENERAL_ROLES] },
      { name: "বিদ্যালয়ের তথ্য সেটিংস", path: "/school-settings", roles: ["admin"] },
      { name: "ব্যবহারকারী ব্যবস্থাপনা", path: "/users", roles: ["admin"] },
    ],
    "/students": [
      { name: "শিক্ষার্থী সংখ্যা", path: "/students" },
      { name: "শিক্ষার্থী তথ্য", path: "/student-info", roles: ["admin", "teacher"] },
      { name: "শিশু জরিপ", path: "/child-survey", roles: ["admin", "teacher"] },
      { name: "প্রশংসাপত্র", path: "/certificates/testimonial", roles: ["admin"] },
      { name: "প্রত্যয়নপত্র", path: "/certificates/certificate", roles: ["admin"] },
      { name: "ছাড়পত্র", path: "/certificates/transfer", roles: ["admin"] },
      {
        name: "শিক্ষার্থীদের পাতা",
        children: [
          { name: "ছুটির তালিকা ২০২৭", path: "/holidays" },
          { name: "পরীক্ষার সূচি", path: "/exam-routine" },
          { name: "শপথ", path: "/oath" },
          { name: "সমাবেশের নিয়মাবলী", path: "/assembly-rules" },
          { name: "প্রাথমিকের গান", path: "/songs" },
        ],
      },
    ],
    "/results": [
      { name: "ফলাফল চেক করুন", path: "/results/check" },
      { name: "ফলাফলের আর্কাইভ", path: "/results/archive" },
      { name: "বৃত্তির ফলাফল", path: "/scholarship" },
    ],
    "/admissions": [
      { name: "ভর্তি তথ্য", path: "/admissions" },
      { name: "অনলাইন ভর্তি ফরম", path: "/admissions/apply" },
      { name: "অনলাইন আবেদনের তালিকা", path: "/admissions/applications", roles: ["admin"] },
    ],
    "/gallery": [
      { name: "ছবি", path: "/gallery" },
      { name: "ভিডিও", path: "/videos" },
    ],
  };

  // অন্যান্য মেনুর পেজসমূহ
  const othersLinks = [
    { name: "প্রধান শিক্ষকদের তালিকা", path: "/headteachers" },
    { name: "এসএমসি সভাপতিদের তালিকা", path: "/smc-chairmen" },
    { name: "ক্যাচমেন্ট এলাকার ম্যাপ", path: "/catchment-map" },
  ];
  const isOthersActive = othersLinks.some((link) => pathname === link.path);
  const isDropdownActive = (links) =>
    links.some(
      (link) =>
        pathname === link.path ||
        link.children?.some((child) => pathname === child.path)
    );

  // Results Menu Authentication
  const handleResultsClick = (e) => {
    e.preventDefault();

    if (isPending) return;

    setIsMenuOpen(false);

    if (user) {
      router.push("/results");
    } else {
      router.push("/login");
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await authClient.signOut();
      await fetch("/api/student-pin/logout", { method: "POST" }).catch(() => {});
      setProfileOpen(false);
      setStudentSession(false);
      setStudentProfile(null);
      setIsMenuOpen(false);
      router.refresh();
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  const displayName = effectiveRole === "student" ? studentProfile?.name || user?.name || "শিক্ষার্থী" : user?.name || studentProfile?.name || "শিক্ষার্থী";
  const displayPhoto = effectiveRole === "student" ? studentProfile?.photo || user?.image || undefined : user?.image || studentProfile?.photo || undefined;
  const profileSubtitle =
    effectiveRole === "student"
      ? studentProfile
        ? `${studentProfile.currentClass || ""} শ্রেণি, শাখা ${studentProfile.currentSection && studentProfile.currentSection !== "প্রযোজ্য নয়" ? studentProfile.currentSection : "—"}, রোল ${toBengaliDigits(studentProfile.currentRoll ?? "")}`
        : "শিক্ষার্থী"
      : ROLE_LABELS[effectiveRole] || "";
  const profileLinks =
    effectiveRole === "student"
      ? [
          { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
          ...(viaAccount ? [] : [{ name: "পিন বদল", path: "/dashboard#pin-change", icon: "🔑" }]),
        ]
      : [
          { name: "আমার প্রোফাইল", path: "/profile", icon: "👤" },
          { name: "ড্যাশবোর্ড", path: "/dashboard", icon: "🏠" },
          { name: "পাসওয়ার্ড বদল", path: "/profile#password", icon: "🔑" },
        ];

  return (
    <>
      <header className="sticky top-0 z-50 print:hidden bg-white dark:bg-[#04122d] shadow-md dark:shadow-lg">

        <Navbar
          maxWidth="full"
          className="bg-white dark:bg-[#04122d] text-slate-900 dark:text-white px-3 md:px-6 lg:px-10 h-16 md:h-[74px] transition-colors duration-300"
        >

          {/* Logo */}
          <NavbarContent justify="start" className="flex-1">
            <NavbarBrand>
              <Link href="/" className="flex items-center gap-2 md:gap-3">

                <Image
                  src="/logo.jpg"
                  alt="School Logo"
                  width={40}
                  height={40}
                  className="rounded-full border-2 border-yellow-400"
                />

                <div className="hidden lg:block leading-none">
                  <h1 className="text-slate-900 dark:text-white text-xl font-extrabold">
                    গয়হাট্টা মডেল
                  </h1>

                  <p className="text-blue-600 dark:text-sky-400 text-sm font-semibold mt-1">
                    সরকারি প্রাথমিক বিদ্যালয়
                  </p>
                </div>

              </Link>
            </NavbarBrand>
          </NavbarContent>

          {/* Desktop Menu */}
          <NavbarContent
            justify="center"
            className="hidden lg:flex flex-1 gap-1 items-center"
          >

            {navLinks.map((link) => {
              const isActive = pathname === link.path;

              if (dropdownLinks[link.path]) {
                const subLinks = dropdownLinks[link.path];
                const subOpen = openMenu === link.path;
                const setSubOpen = (value) =>
                  setOpenMenu(
                    typeof value === "function"
                      ? value(subOpen)
                        ? link.path
                        : null
                      : value
                        ? link.path
                        : null
                  );
                const subActive = isDropdownActive(subLinks);
                return (
                  <NavbarItem key={link.path}>
                    <div
                      className="relative"
                      onMouseEnter={() => setSubOpen(true)}
                      onMouseLeave={() => setSubOpen(false)}
                    >
                      <button
                        onClick={() => setSubOpen((value) => !value)}
                        className={`flex items-center gap-1 px-2 xl:px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-300 ${
                          subActive
                            ? "bg-blue-600 text-white shadow-md"
                            : "text-slate-700 dark:text-gray-100 hover:text-blue-600 dark:hover:text-sky-400"
                        }`}
                      >
                        {link.name}
                        <FaChevronDown
                          size={10}
                          className={`transition-transform duration-300 ${
                            subOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {subOpen && (
                        <div className="absolute left-0 top-full z-50 w-56 pt-2">
                          <div className="rounded-2xl border border-slate-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-[#04122d]">
                            {subLinks.map((sub) =>
                              sub.children ? (
                                <div
                                  key={sub.name}
                                  className="relative"
                                  onMouseEnter={() => setNestedOpen(sub.name)}
                                  onMouseLeave={() => setNestedOpen(null)}
                                >
                                  <button
                                    onClick={() =>
                                      setNestedOpen(
                                        nestedOpen === sub.name ? null : sub.name
                                      )
                                    }
                                    className={`flex w-full items-center justify-between px-5 py-2.5 text-sm transition ${
                                      sub.children.some(
                                        (child) => pathname === child.path
                                      )
                                        ? "bg-blue-50 font-bold text-blue-700 dark:bg-slate-800 dark:text-sky-300"
                                        : "text-slate-700 hover:bg-slate-50 hover:text-blue-700 dark:text-gray-100 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                                    }`}
                                  >
                                    {sub.name}
                                    <FaChevronDown size={10} className="-rotate-90" />
                                  </button>
                                  {nestedOpen === sub.name && (
                                    <div className="absolute left-full top-0 z-50 w-56 pl-1">
                                      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-[#04122d]">
                                        {sub.children.map((child) => (
                                          <Link
                                            key={child.path}
                                            href={child.path}
                                            onClick={() => {
                                              setNestedOpen(null);
                                              setSubOpen(false);
                                            }}
                                            className={`block px-5 py-2.5 text-sm transition ${
                                              pathname === child.path
                                                ? "bg-blue-50 font-bold text-blue-700 dark:bg-slate-800 dark:text-sky-300"
                                                : "text-slate-700 hover:bg-slate-50 hover:text-blue-700 dark:text-gray-100 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                                            }`}
                                          >
                                            {child.name}
                                          </Link>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : isLocked(sub) ? (
                              <button
                                key={sub.path}
                                onClick={() => showPermissionAlert(sub.roles)}
                                className="flex w-full items-center justify-between px-5 py-2.5 text-left text-sm text-slate-400 transition hover:bg-amber-50 hover:text-amber-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-amber-300"
                                title={permissionMessage(effectiveRole, sub.roles)}
                              >
                                {sub.name}
                                <FaLock size={11} className="shrink-0 text-amber-500" />
                              </button>
                              ) : (
                              <Link
                                key={sub.path}
                                href={sub.path}
                                onClick={(e) => {
                                  setSubOpen(false);
                                  if (sub.path === "/results")
                                    handleResultsClick(e);
                                }}
                                className={`block px-5 py-2.5 text-sm transition ${
                                  pathname === sub.path
                                    ? "bg-blue-50 font-bold text-blue-700 dark:bg-slate-800 dark:text-sky-300"
                                    : "text-slate-700 hover:bg-slate-50 hover:text-blue-700 dark:text-gray-100 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                                }`}
                              >
                                {sub.name}
                              </Link>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </NavbarItem>
                );
              }

              return (
                <NavbarItem key={link.path}>

                  <Link
                    href={link.path}
                    onClick={
                      link.path === "/results"
                        ? handleResultsClick
                        : undefined
                    }
                    className={`px-2 xl:px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-300 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-md"
                        : "text-slate-700 dark:text-gray-100 hover:text-blue-600 dark:hover:text-sky-400"
                    }`}
                  >
                    {link.name}
                  </Link>

                </NavbarItem>
              );
            })}

            {/* অন্যান্য ড্রপডাউন */}
            <NavbarItem>
              <div
                className="relative"
                onMouseEnter={() => setOpenMenu("others")}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  onClick={() => setOpenMenu(openMenu === "others" ? null : "others")}
                  className={`flex items-center gap-1 px-2 xl:px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-300 ${
                    isOthersActive
                      ? "bg-blue-600 text-white shadow-md"
                      : "text-slate-700 dark:text-gray-100 hover:text-blue-600 dark:hover:text-sky-400"
                  }`}
                >
                  অন্যান্য
                  <FaChevronDown
                    size={10}
                    className={`transition-transform duration-300 ${
                      openMenu === "others" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openMenu === "others" && (
                  <div className="absolute left-0 top-full z-50 w-64 pt-2">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-[#04122d]">
                      {othersLinks.map((link) => (
                        <Link
                          key={link.path}
                          href={link.path}
                          onClick={() => setOpenMenu(null)}
                          className={`block px-5 py-2.5 text-sm transition ${
                            pathname === link.path
                              ? "bg-blue-50 font-bold text-blue-700 dark:bg-slate-800 dark:text-sky-300"
                              : "text-slate-700 hover:bg-slate-50 hover:text-blue-700 dark:text-gray-100 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                          }`}
                        >
                          {link.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </NavbarItem>


          </NavbarContent>

          {/* Right Side */}
          <NavbarContent
            justify="end"
            className="flex-1 flex items-center justify-end gap-2 md:gap-3"
          >

            <ThemeToggle />

            {/* নোটিফিকেশন ঘণ্টা: লগইন ব্যক্তির বাম পাশে */}
            {(user || studentSession) && <NotificationBell />}

            {/* লগইন ব্যক্তি: ডেস্কটপে ছবি+নাম, মোবাইলে শুধু ছবি; হোভার/ক্লিকে প্রোফাইল মেনু */}
            {!user && !studentSession ? (
              <Link href="/login">
                <Button className="bg-[#39d353] hover:bg-[#32c84b] text-white font-bold text-base lg:text-lg px-3 h-10 rounded-md shadow-sm transition-all duration-300 flex items-center justify-center gap-2">
                  <FiLogIn size={20} className="text-white" />
                  <span className="hidden sm:inline">Login</span>
                </Button>
              </Link>
            ) : (
              <div
                className="group relative"
                onMouseEnter={() => setProfileOpen(true)}
                onMouseLeave={() => setProfileOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label={`${displayName} — প্রোফাইল মেনু`}
                  title={displayName}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1 transition hover:bg-slate-100 dark:hover:bg-white/10 lg:pr-3"
                >
                  <Avatar className="cursor-pointer ring-2 ring-green-500">
                    <Avatar.Image src={displayPhoto} alt={displayName} />
                    <Avatar.Fallback>{displayName?.charAt(0) || "শি"}</Avatar.Fallback>
                  </Avatar>
                  <span className="hidden max-w-[160px] truncate text-sm font-medium text-slate-900 dark:text-white lg:block">
                    {displayName}
                  </span>
                  <FaChevronDown size={10} className={`hidden text-slate-500 transition-transform duration-300 lg:block ${profileOpen ? "rotate-180" : ""}`} />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full z-[60] w-64 pt-2" role="menu">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0a1f45]">
                      <div className="flex items-center gap-3 border-b border-slate-100 bg-emerald-50 px-4 py-3 dark:border-white/10 dark:bg-white/5">
                        <Avatar className="shrink-0 ring-2 ring-emerald-500">
                          <Avatar.Image src={displayPhoto} alt={displayName} />
                          <Avatar.Fallback>{displayName?.charAt(0) || "শি"}</Avatar.Fallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900 dark:text-white">{displayName}</p>
                          <p className="truncate text-xs text-emerald-700 dark:text-emerald-300">{profileSubtitle}</p>
                        </div>
                      </div>
                      <div className="p-2">
                        {profileLinks.map((link) => (
                          <Link
                            key={link.path}
                            href={link.path}
                            onClick={() => { setProfileOpen(false); setIsMenuOpen(false); }}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800 dark:text-gray-100 dark:hover:bg-white/10"
                            role="menuitem"
                          >
                            <span>{link.icon}</span> {link.name}
                          </Link>
                        ))}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                          role="menuitem"
                        >
                          <span>🚪</span> লগআউট
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Toggle */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden text-slate-800 dark:text-white text-xl p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 transition"
              aria-label="Toggle Menu"
            >
              {isMenuOpen ? <FaTimes /> : <FaBars />}
            </button>

          </NavbarContent>

        </Navbar>

        {/* Bottom Border */}
        <div className="h-[2px] bg-cyan-400" />

      {/* Mobile Menu */}
      {isMenuOpen && (

        <div className="lg:hidden absolute left-0 right-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain bg-white dark:bg-[#04122d] text-slate-900 dark:text-white shadow-lg border-t border-slate-200 dark:border-slate-700">

          <div className="px-4 py-4 space-y-1">

            {/* Mobile Navigation Links */}
            {navLinks.map((link) => {
              const isActive = pathname === link.path;

              if (dropdownLinks[link.path]) {
                const subLinks = dropdownLinks[link.path];
                const subOpen = mobileOpenMenu === link.path;
                const setSubOpen = (value) =>
                  setMobileOpenMenu(
                    typeof value === "function"
                      ? value(subOpen)
                        ? link.path
                        : null
                      : value
                        ? link.path
                        : null
                  );
                const subActive = isDropdownActive(subLinks);
                return (
                  <div key={link.path}>
                    <button
                      onClick={() => setSubOpen((value) => !value)}
                      className={`flex w-full items-center justify-between px-4 py-2 rounded-lg text-sm transition-all ${
                        subActive
                          ? "bg-blue-600 text-white"
                          : "text-slate-700 dark:text-gray-100 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
                      }`}
                    >
                      {link.name}
                      <FaChevronDown
                        size={10}
                        className={`transition-transform duration-300 ${
                          subOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {subOpen &&
                      subLinks.map((sub) =>
                        sub.children ? (
                          <div key={sub.name}>
                            <button
                              onClick={() =>
                                setMobileNestedOpen(
                                  mobileNestedOpen === sub.name ? null : sub.name
                                )
                              }
                              className={`flex w-full items-center justify-between px-8 py-2 rounded-lg text-sm transition-all ${
                                sub.children.some(
                                  (child) => pathname === child.path
                                )
                                  ? "bg-blue-600 text-white"
                                  : "text-slate-600 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
                              }`}
                            >
                              {sub.name}
                              <FaChevronDown
                                size={10}
                                className={`transition-transform duration-300 ${
                                  mobileNestedOpen === sub.name ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                            {mobileNestedOpen === sub.name &&
                              sub.children.map((child) => (
                                <Link
                                  key={child.path}
                                  href={child.path}
                                  onClick={() => {
                                    setIsMenuOpen(false);
                                    setSubOpen(false);
                                    setMobileNestedOpen(null);
                                  }}
                                  className={`block px-12 py-2 rounded-lg text-sm transition-all ${
                                    pathname === child.path
                                      ? "bg-blue-600 text-white"
                                      : "text-slate-600 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
                                  }`}
                                >
                                  {child.name}
                                </Link>
                              ))}
                          </div>
                        ) : isLocked(sub) ? (
                        <button
                          key={sub.path}
                          onClick={() => showPermissionAlert(sub.roles)}
                          className="flex w-full items-center justify-between px-8 py-2 rounded-lg text-left text-sm text-slate-400 transition-all hover:bg-amber-50 hover:text-amber-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-amber-300"
                        >
                          {sub.name}
                          <FaLock size={11} className="shrink-0 text-amber-500" />
                        </button>
                        ) : (
                        <Link
                          key={sub.path}
                          href={sub.path}
                          onClick={(e) => {
                            setIsMenuOpen(false);
                            setSubOpen(false);
                            if (sub.path === "/results")
                              handleResultsClick(e);
                          }}
                          className={`block px-8 py-2 rounded-lg text-sm transition-all ${
                            pathname === sub.path
                              ? "bg-blue-600 text-white"
                              : "text-slate-600 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
                          }`}
                        >
                          {sub.name}
                        </Link>
                        )
                      )}
                  </div>
                );
              }

              return (

                <Link
                  key={link.path}
                  href={link.path}
                  onClick={(e) => {
                    if (link.path === "/results") {
                      handleResultsClick(e);
                    } else {
                      setIsMenuOpen(false);
                    }
                  }}
                  className={`block px-4 py-2 rounded-lg text-sm transition-all ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-700 dark:text-gray-100 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>

              );
            })}

            {/* মোবাইলে অন্যান্য মেনু */}
            <button
              onClick={() =>
                setMobileOpenMenu(
                  mobileOpenMenu === "others" ? null : "others"
                )
              }
              className={`flex w-full items-center justify-between px-4 py-2 rounded-lg text-sm transition-all ${
                isOthersActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-700 dark:text-gray-100 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
              }`}
            >
              অন্যান্য
              <FaChevronDown
                size={10}
                className={`transition-transform duration-300 ${
                  mobileOpenMenu === "others" ? "rotate-180" : ""
                }`}
              />
            </button>

            {mobileOpenMenu === "others" &&
              othersLinks.map((link) => (
                <Link
                  key={link.path}
                  href={link.path}
                  onClick={() => {
                    setIsMenuOpen(false);
                    setMobileOpenMenu(null);
                  }}
                  className={`block px-8 py-2 rounded-lg text-sm transition-all ${
                    pathname === link.path
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              ))}


          </div>

        </div>

      )}

      </header>

      <PermissionModal
        message={permissionAlert?.message}
        needLogin={permissionAlert?.needLogin}
        onClose={() => setPermissionAlert(null)}
      />
    </>
  );
}
