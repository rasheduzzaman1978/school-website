"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ROLE_LABELS, ROLE_OPTIONS, GENERAL_ROLES } from "@/lib/roles";
import { toBengaliDigits, formatStudentId, normalizeStudentId } from "@/lib/studentId";
import { normalizeMobile, isValidMobile, mobileMatchesQuery } from "@/lib/mobile";
import PasswordInput from "@/components/PasswordInput";
import ProfileImageUpload from "@/components/ProfileImageUpload";
import PaginationControls, { paginate } from "@/components/PaginationControls";

const inputCls =
  "h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

// WhatsApp-এ পাঠানোর তৈরি মেসেজ (Admin চাইলে মডালে বদলে নিতে পারবেন)
// বিস্তারিত মেসেজ URL-এ বসালে wa.me লিংক অতিরিক্ত লম্বা হয়ে WhatsApp খোলে না,
// তাই WhatsApp বাটনে সংক্ষিপ্ত মেসেজ যায়; বিস্তারিতটি কপি করে পাঠানো যায়।
const WA_TEMP_PASSWORD_KEY = "goyhatta-wa-temp-password";
const WA_URL_MAX_LENGTH = 1900;
const buildShortWhatsAppMessage = (user, tempPassword) => `আসসালামু আলাইকুম, ${user?.name || ""}।
ওয়েবসাইট: https://goyhatta-mgps.vercel.app
Login → শিক্ষক/Admin
আইডি (মোবাইল): ${normalizeMobile(user?.mobile || "")}
অস্থায়ী পাসওয়ার্ড: ${tempPassword || "__________"}
প্রথম লগইনে নতুন পাসওয়ার্ড বসাতে হবে; শেয়ার করবেন না।
সমস্যা হলে জানাবেন।
ধন্যবাদান্তে, প্রধান শিক্ষক (ভারপ্রাপ্ত)`;
const buildFullWhatsAppMessage = (user, tempPassword) => `আসসালামু আলাইকুম, ${user?.name || ""}।

আলহামদুলিল্লাহ, আমাদের গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের ওয়েবসাইট তৈরি হয়েছে।

ওয়েবসাইটের ঠিকানা:
https://goyhatta-mgps.vercel.app

সাইটে নোটিশ, শিক্ষক ও শিক্ষার্থীদের তথ্য, ফলাফল, ভর্তি তথ্য, ছুটির তালিকা, পরীক্ষার সূচি, গ্যালারিসহ বিদ্যালয়ের প্রয়োজনীয় তথ্য পাওয়া যাবে।

শিক্ষকবৃন্দ লগইন করে শিক্ষার্থীদের তথ্য হালনাগাদ, ফলাফল এন্ট্রি, শিক্ষার্থী হাজিরা, বিষয়ভিত্তিক হাজিরা, ছুটির দরখাস্ত, শিশু জরিপসহ প্রয়োজনীয় কাজ করতে পারবেন। নিজের প্রোফাইলে ছবি ও স্বাক্ষর যুক্ত করা যাবে এবং নিজের তথ্য ও ক্লাস রুটিন হালনাগাদের জন্য পাঠানো যাবে। নতুন নোটিশ, ছুটির দরখাস্ত বা অন্য কোনো হালনাগাদ এলে উপরের ঘণ্টা আইকনে নোটিফিকেশন দেখা যাবে।

লগইনের নিয়ম:
১. ওয়েবসাইট খুলে উপরে Login বাটনে চাপুন।
২. “শিক্ষক / Admin” ট্যাব বেছে নিন।
৩. আইডি হিসেবে নিজের মোবাইল নম্বর দিন: ${toBengaliDigits(normalizeMobile(user?.mobile || ""))}
৪. অস্থায়ী পাসওয়ার্ড দিন: ${tempPassword || "__________"}
৫. “লগইন করুন” চাপুন।

প্রথমবার লগইন করলেই নতুন পাসওয়ার্ড বসাতে হবে। নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হবে। নিজের পাসওয়ার্ড কারও সঙ্গে শেয়ার করবেন না এবং অন্যের আইডি দিয়ে লগইন করবেন না।

পাসওয়ার্ড ভুলে গেলে বা লগইনে কোনো সমস্যা হলে আমাকে জানাবেন। ৩০ মিনিট ব্যবহার না করলে নিরাপত্তার জন্য নিজে থেকে লগআউট হয়ে যাবে; তখন আবার লগইন করলেই হবে।

শিক্ষার্থীদের অভিভাবকের মোবাইল নম্বর, জন্মতারিখ ও অন্যান্য ব্যক্তিগত তথ্য কারও কাছে প্রকাশ করবেন না।

আগামীকাল ৩ জানুয়ারি ২০২৭ থেকে নিয়মিত পাঠদান শুরু হবে, ইনশাআল্লাহ। শিক্ষার্থীদের ইউনিফর্ম, নতুন পাঠ্যবই ও শীতের পোশাকসহ বিদ্যালয়ে আসতে হবে।

সবার সহযোগিতায় আমাদের বিদ্যালয়ের ওয়েবসাইটটি আরও সমৃদ্ধ ও কার্যকর হবে, ইনশাআল্লাহ।

ধন্যবাদান্তে
মোঃ রাশেদুজ্জামান
প্রধান শিক্ষক (ভারপ্রাপ্ত)
গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
উল্লাপাড়া, সিরাজগঞ্জ`;

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: "", mobile: "", email: "", password: "", role: "teacher", studentId: "" });
  const [createLookup, setCreateLookup] = useState(null);
  const [pinSingle, setPinSingle] = useState({ studentId: "", pin: "" });
  const [bulk, setBulk] = useState({ mode: "missing", currentClass: "", currentSection: "" });
  const [generated, setGenerated] = useState([]);
  const [busy, setBusy] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [resetPw, setResetPw] = useState("");
  const [deleteUser, setDeleteUser] = useState(null);
  const [meId, setMeId] = useState(null);
  const [onlineIds, setOnlineIds] = useState(new Set());
  const [profileUser, setProfileUser] = useState(null);
  const [profileForm, setProfileForm] = useState({ name: "", photo: null, signature: null });
  const [roleUser, setRoleUser] = useState(null);
  const [roleForm, setRoleForm] = useState({ role: "pending", studentId: "" });
  const [lookup, setLookup] = useState(null);
  const [waUser, setWaUser] = useState(null);
  const [waPassword, setWaPassword] = useState("");
  const [waMode, setWaMode] = useState("short");
  const [waMessages, setWaMessages] = useState({ short: "", full: "" });
  const [waEdited, setWaEdited] = useState({ short: false, full: false });
  const [waPopupBlocked, setWaPopupBlocked] = useState(false);
  const [page, setPage] = useState(1);
  const [userSearch, setUserSearch] = useState("");
  const [pageSize, setPageSize] = useState("10");
  const adminCount = users.filter((u) => u.role === "admin").length;
  const shownUsers = users.filter((u) => {
    const q = userSearch.trim();
    if (!q) return true;
    return (
      String(u.name || "").includes(q) ||
      String(u.email || "").toLowerCase().includes(q.toLowerCase()) ||
      mobileMatchesQuery(u.mobile, q)
    );
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/users", { cache: "no-store" });
    if (res.status === 401) return router.replace("/login");
    if (res.status === 403) {
      toast.error("এই পেজ শুধু Admin-এর জন্য।");
      return router.replace("/dashboard");
    }
    const data = await res.json().catch(() => null);
    setUsers(data?.users || []);
    const me = await fetch("/api/me", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    setMeId(me?.user?.id || null);
    const presence = await fetch("/api/presence", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    setOnlineIds(new Set((presence?.online || []).map((o) => o.id)));
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const verifyCreateStudent = async () => {
    const id = normalizeStudentId(form.studentId);
    if (!id) return toast.error("সঠিক শিক্ষার্থী আইডি দিন।");
    const res = await fetch("/api/student-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId: id }) });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.student) setCreateLookup(data.student);
    else { setCreateLookup(null); toast.error(data?.message || "শিক্ষার্থী পাওয়া যায়নি।"); }
  };

  const createUser = async (e) => {
    e.preventDefault();
    const body = { ...form };
    if (form.role === "student") {
      const id = normalizeStudentId(form.studentId);
      if (!id || !createLookup || normalizeStudentId(createLookup.studentId) !== id)
        return toast.error("আগে শিক্ষার্থীর আইডি যাচাই করে নাম নিশ্চিত করুন।");
      body.linkedStudentId = id;
    }
    delete body.studentId;
    setBusy(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (res.ok) {
      toast.success(data.message);
      setForm({ name: "", mobile: "", email: "", password: "", role: "teacher", studentId: "" }); setCreateLookup(null);
      load();
    } else toast.error(data?.message || "তৈরি করা যায়নি।");
  };

  const patchUser = async (id, body, msg) => {
    const res = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) { toast.success(msg); load(); }
    else toast.error(data?.message || "হালনাগাদ করা যায়নি।");
  };

  const verifyStudent = async () => {
    const id = normalizeStudentId(roleForm.studentId);
    if (!id) return toast.error("সঠিক শিক্ষার্থী আইডি দিন।");
    const res = await fetch("/api/student-lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: id }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.student) setLookup(data.student);
    else { setLookup(null); toast.error(data?.message || "শিক্ষার্থী পাওয়া যায়নি।"); }
  };

  const saveRole = async (e) => {
    e.preventDefault();
    const body = { role: roleForm.role };
    if (roleForm.role === "student") {
      const id = normalizeStudentId(roleForm.studentId);
      if (!id) return toast.error("শিক্ষার্থীর আইডি দিন।");
      if (!lookup || normalizeStudentId(lookup.studentId) !== id)
        return toast.error("আগে আইডি যাচাই করে শিক্ষার্থীর নাম নিশ্চিত করুন।");
      body.linkedStudentId = id;
    }
    await patchUser(roleUser.id, body,
      roleForm.role === "student"
        ? "শিক্ষার্থী ভূমিকা যুক্ত হয়েছে। তিনি এখন শুধু ওই শিক্ষার্থীর তথ্যই দেখতে পাবেন।"
        : "ভূমিকা হালনাগাদ হয়েছে।");
    setRoleUser(null);
    setLookup(null);
  };

  const confirmDelete = async () => {
    if (!deleteUser) return;
    setBusy(true);
    const res = await fetch(`/api/users/${deleteUser.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (res.ok) {
      toast.success(data?.message || "অ্যাকাউন্ট মুছে ফেলা হয়েছে।");
      setDeleteUser(null);
      load();
    } else toast.error(data?.message || "মোছা যায়নি।");
  };

  const setSinglePin = async (e) => {
    e.preventDefault();
    const id = normalizeStudentId(pinSingle.studentId);
    if (!id) return toast.error("সঠিক শিক্ষার্থী আইডি দিন।");
    const res = await fetch(`/api/student-pin/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pinSingle.pin }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      toast.success("পিন বসানো হয়েছে। প্রথম লগইনে শিক্ষার্থী নিজে পিন বদলে নেবে।");
      setPinSingle({ studentId: "", pin: "" });
    } else toast.error(data?.message || "পিন বসানো যায়নি।");
  };

  const bulkGenerate = async () => {
    if (bulk.mode === "reset" &&
        !window.confirm("নির্বাচিত শিক্ষার্থীদের পুরনো পিন বাতিল হয়ে নতুন পিন হবে। নিশ্চিত?")) return;
    setBusy(true);
    const body = { mode: bulk.mode };
    if (bulk.currentClass) body.currentClass = bulk.currentClass;
    if (bulk.currentSection) body.currentSection = bulk.currentSection;
    const res = await fetch("/api/student-pin/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (res.ok) {
      setGenerated(data.generated || []);
      toast.success(`${toBengaliDigits(data.count ?? 0)} জন শিক্ষার্থীর পিন তৈরি হয়েছে। তালিকাটি প্রিন্ট করে রাখুন—পিন আর দেখা যাবে না।`);
    } else toast.error(data?.message || "পিন তৈরি করা যায়নি।");
  };

  const waMessage = waMessages[waMode] || "";
  const waMobile = normalizeMobile(waUser?.mobile || "");
  const waUrl = isValidMobile(waMobile)
    ? `https://wa.me/88${waMobile}?text=${encodeURIComponent(waMessages.short || "")}`
    : "";
  const waUrlTooLong = waUrl.length > WA_URL_MAX_LENGTH;

  const openWhatsApp = (user) => {
    // অস্থায়ী পাসওয়ার্ড শুধু এই ব্রাউজার সেশনে থাকে, সার্ভারে যায় না
    let saved = "";
    try { saved = sessionStorage.getItem(WA_TEMP_PASSWORD_KEY) || ""; } catch { saved = ""; }
    setWaUser(user);
    setWaPassword(saved);
    setWaMode("short");
    setWaMessages({
      short: buildShortWhatsAppMessage(user, saved),
      full: buildFullWhatsAppMessage(user, saved),
    });
    setWaEdited({ short: false, full: false });
    setWaPopupBlocked(false);
  };

  const changeWaPassword = (value) => {
    const previous = waPassword;
    setWaPassword(value);
    try {
      if (value) sessionStorage.setItem(WA_TEMP_PASSWORD_KEY, value);
      else sessionStorage.removeItem(WA_TEMP_PASSWORD_KEY);
    } catch { /* sessionStorage না থাকলেও মেসেজ তৈরি হবে */ }
    if (!waUser) return;
    setWaMessages((prev) => {
      const next = { ...prev };
      for (const mode of ["short", "full"]) {
        if (!waEdited[mode]) {
          next[mode] = mode === "short"
            ? buildShortWhatsAppMessage(waUser, value)
            : buildFullWhatsAppMessage(waUser, value);
        } else if (previous && prev[mode].includes(previous)) {
          next[mode] = prev[mode].split(previous).join(value || "__________");
        } else if (!previous && prev[mode].includes("__________")) {
          next[mode] = prev[mode].replace("__________", value || "__________");
        }
      }
      return next;
    });
  };

  const copyWaMessage = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      toast.success("মেসেজ কপি হয়েছে। WhatsApp-এ পেস্ট করে পাঠান।");
    } catch {
      toast.error("কপি করা যায়নি। মেসেজটি সিলেক্ট করে নিজে কপি করুন।");
    }
  };

  const openWaLink = () => {
    if (!isValidMobile(waMobile))
      return toast.error("মোবাইল নম্বরটি সঠিক নয়। আগে ১১ ডিজিটের সঠিক নম্বর বসান।");
    if (waUrlTooLong)
      return toast.error("মেসেজটি WhatsApp লিংকের জন্য বেশি লম্বা। সংক্ষিপ্ত মেসেজ ছোট করুন অথবা কপি করে পাঠান।");
    const opened = window.open(waUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      setWaPopupBlocked(true);
      toast.error("WhatsApp খোলা যায়নি। ব্রাউজারে পপআপ অনুমতি দিন অথবা নিচের সরাসরি লিংকে চাপুন।");
    } else {
      setWaPopupBlocked(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-600 to-teal-500 p-6 shadow-lg sm:p-8">
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">👥 ব্যবহারকারী ব্যবস্থাপনা</h1>
        <p className="mt-2 font-medium text-emerald-50">
          সব ভূমিকার অ্যাকাউন্ট তৈরি/বন্ধ, ভূমিকা বদল এবং শিক্ষার্থীদের পিন এখান থেকে হবে।
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <form onSubmit={createUser} className="rounded-2xl border-t-4 border-amber-400 bg-white p-5 shadow-md dark:bg-white/[0.04]">
          <h2 className="text-xl font-bold">👥 নতুন ব্যবহারকারীর অ্যাকাউন্ট</h2>
          <div className="mt-4 space-y-3">
            <input required placeholder="নাম *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            <input required inputMode="numeric" placeholder="মোবাইল নম্বর (লগইনের জন্য) *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className={inputCls} />
            <input type="email" placeholder="ইমেইল (ঐচ্ছিক)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
            <PasswordInput required placeholder="অস্থায়ী পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} />
            <label className="block text-sm font-semibold">ভূমিকা</label>
            <select value={form.role} onChange={(e) => { setForm({ ...form, role: e.target.value }); setCreateLookup(null); }} className={inputCls}>
              {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {GENERAL_ROLES.includes(form.role) && <p className="text-xs text-slate-500">এই ভূমিকায় সাধারণ অনুমতি থাকবে—ড্যাশবোর্ড, নিজের প্রোফাইল ও নোটিশ; শিক্ষক/Admin-এর ক্ষমতা নয়।</p>}
            {form.role === "student" && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input required placeholder="শিক্ষার্থীর আইডি (যেমন: ২৬১) *" value={form.studentId} onChange={(e) => { setForm({ ...form, studentId: e.target.value }); setCreateLookup(null); }} className={inputCls} />
                  <button type="button" onClick={verifyCreateStudent} className="shrink-0 rounded-lg bg-slate-700 px-4 font-semibold text-white">যাচাই করুন</button>
                </div>
                {createLookup && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">✅ {createLookup.name} · {createLookup.currentClass} শ্রেণি · শাখা {createLookup.currentSection === "প্রযোজ্য নয়" ? "—" : createLookup.currentSection} · রোল {toBengaliDigits(createLookup.currentRoll ?? "")} · আইডি {formatStudentId(createLookup.studentId)}</p>}
              </div>
            )}
            <button disabled={busy} className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">
              অ্যাকাউন্ট তৈরি করুন
            </button>
          </div>
        </form>

        <div className="rounded-2xl border-t-4 border-amber-400 bg-white p-5 shadow-md dark:bg-white/[0.04]">
          <h2 className="text-xl font-bold">📋 ব্যবহারকারীর তালিকা</h2>
          <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-zinc-300">
            মোট Admin {toBengaliDigits(adminCount)} জন
            {adminCount === 1 && " — ইনিই শেষ Admin, তাঁকে মোছা, বন্ধ বা ভূমিকা বদল করা যাবে না।"}
          </p>
          <input
            value={userSearch}
            onChange={(e) => { setUserSearch(e.target.value); setPage(1); }}
            placeholder="নাম, মোবাইল বা ইমেইল দিয়ে খুঁজুন"
            className={`${inputCls} mt-3`}
          />
          <ul className="mt-4 space-y-3">
            {paginate(shownUsers, page, pageSize).paged.map((u) => (
              <li key={u.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 dark:bg-white/[0.03] ${u.disabled ? "opacity-60 grayscale" : ""}`}>
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span
                      title={onlineIds.has(u.id) ? "এখন অনলাইনে" : "অফলাইন"}
                      className={`inline-block h-2.5 w-2.5 rounded-full ${onlineIds.has(u.id) ? "bg-emerald-500" : "bg-slate-300"}`}
                    />
                    {u.name}
                    {u.disabled && (
                      <span className="rounded-full bg-slate-500 px-2.5 py-0.5 text-xs font-bold text-white">
                        Inactive (বন্ধ)
                      </span>
                    )}
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${u.role === "admin" ? "bg-amber-500" : u.role === "teacher" ? "bg-emerald-600" : u.role === "student" ? "bg-sky-600" : u.role === "pending" ? "bg-orange-500" : "bg-teal-600"}`}>{ROLE_LABELS[u.role] || u.role}</span>
                    {u.id === meId && (
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">আপনি</span>
                    )}
                    {u.mustChangePassword && (
                      <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white">🔑 পাসওয়ার্ড বদল বাকি</span>
                    )}
                  </p>
                  <p className="text-sm text-slate-500">{[u.mobile ? `মোবাইল: ${toBengaliDigits(u.mobile)}` : null, u.email ? `ইমেইল: ${u.email}` : null].filter(Boolean).join(" · ") || "মোবাইল/ইমেইল দেওয়া হয়নি"} · {ROLE_LABELS[u.role] || u.role}{u.role === "student" && u.linkedStudentId ? ` · আইডি: ${formatStudentId(u.linkedStudentId)}` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                  {u.mobile && (
                    <button
                      onClick={() => openWhatsApp(u)}
                      className="rounded bg-[#1faa55] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#178a45]"
                    >💬 WhatsApp-এ পাঠান</button>
                  )}
                  <button
                    onClick={() => {
                      setProfileUser(u);
                      setProfileForm({ name: u.name || "", photo: u.photo || null, signature: u.signature || null });
                    }}
                    className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white"
                  >ছবি/স্বাক্ষর</button>
                  {u.id !== meId && (
                    <button
                      onClick={() => {
                        setRoleUser(u);
                        setRoleForm({ role: u.role || "pending", studentId: u.linkedStudentId || "" });
                        setLookup(null);
                      }}
                      className="rounded bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white"
                    >ভূমিকা</button>
                  )}
                  <button
                    onClick={() => {
                      const mobile = window.prompt("মোবাইল নম্বর (লগইনের জন্য):", u.mobile || "");
                      if (mobile) patchUser(u.id, { mobile }, "মোবাইল নম্বর বসানো হয়েছে। এখন মোবাইল দিয়েও লগইন করা যাবে।");
                    }}
                    className="rounded bg-slate-600 px-3 py-1.5 text-sm font-semibold text-white"
                  >মোবাইল বসান</button>
                  <button
                    onClick={() => { setResetUser(u); setResetPw(""); }}
                    className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white"
                  >পাসওয়ার্ড রিসেট</button>
                  <button
                    onClick={() => {
                      const next = !u.mustChangePassword;
                      const ok = window.confirm(next
                        ? `${u.name}-এর পরের লগইনে নিজের নতুন পাসওয়ার্ড বসানো বাধ্যতামূলক করবেন? নতুন পাসওয়ার্ড না বসালে তিনি সাইট ব্যবহার করতে পারবেন না।`
                        : `${u.name}-এর পাসওয়ার্ড বদলের শর্ত তুলে নেবেন? তাহলে তিনি বর্তমান পাসওয়ার্ড দিয়েই সাইট ব্যবহার করতে পারবেন।`);
                      if (!ok) return;
                      patchUser(u.id, { mustChangePassword: next }, next ? "পরের লগইনে পাসওয়ার্ড বদল বাধ্যতামূলক করা হয়েছে।" : "পাসওয়ার্ড বদলের শর্ত তুলে নেওয়া হয়েছে।");
                    }}
                    className={`rounded px-3 py-1.5 text-sm font-semibold text-white ${u.mustChangePassword ? "bg-slate-500" : "bg-orange-600"}`}
                  >{u.mustChangePassword ? "বদলের শর্ত তুলুন" : "পাসওয়ার্ড বদল বাধ্যতামূলক করুন"}</button>
                  <button
                    onClick={() => { if (!u.disabled && u.role === "admin" && adminCount <= 1) return toast.error("শেষ Admin-কে বন্ধ করা যাবে না। আগে আরেকজনকে Admin করুন।"); if (!u.disabled && !window.confirm(`${u.name}-এর অ্যাকাউন্ট বন্ধ করবেন? তিনি আর লগইন করতে পারবেন না।`)) return; patchUser(u.id, { disabled: !u.disabled }, u.disabled ? "অ্যাকাউন্ট চালু হয়েছে।" : "অ্যাকাউন্ট বন্ধ হয়েছে।"); }}
                    className={`rounded px-3 py-1.5 text-sm font-semibold text-white ${u.disabled ? "bg-emerald-600" : "bg-red-600"}`}
                  >{u.disabled ? "চালু করুন" : "বন্ধ করুন"}</button>
                  {u.id !== meId && (
                    <button
                      onClick={() => { if (u.role === "admin" && adminCount <= 1) return toast.error("শেষ Admin-কে মোছা যাবে না। আগে আরেকজনকে Admin করুন।"); setDeleteUser(u); }}
                      className="rounded border border-red-600 px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
                    >স্থায়ীভাবে মুছুন</button>
                  )}
                </div>
              </li>
            ))}
            {users.length === 0 && <li className="text-slate-500">লোড হচ্ছে…</li>}
          </ul>
          <PaginationControls total={shownUsers.length} shown={paginate(shownUsers, page, pageSize).paged.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} unit="জন" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border-t-4 border-amber-400 bg-white p-5 shadow-md dark:bg-white/[0.04]">
          <h2 className="text-xl font-bold">🔑 শিক্ষার্থীদের পিন একসঙ্গে তৈরি</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
            প্রতিটি শিক্ষার্থীর আলাদা এলোমেলো ৬ ডিজিট পিন হবে। পিন শুধু তৈরির সময়ই দেখা যাবে, তাই তালিকা প্রিন্ট করে শ্রেণি শিক্ষককে দিন। প্রথম লগইনে শিক্ষার্থী নিজে পিন বদলে নেবে।
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <select value={bulk.mode} onChange={(e) => setBulk({ ...bulk, mode: e.target.value })} className={inputCls}>
              <option value="missing">যাদের পিন নেই শুধু তাদের</option>
              <option value="reset">সবার নতুন পিন (রিসেট)</option>
            </select>
            <select value={bulk.currentClass} onChange={(e) => setBulk({ ...bulk, currentClass: e.target.value })} className={inputCls}>
              <option value="">সব শ্রেণি</option>
              {["প্রাক-প্রাথমিক ৪+", "প্রাক-প্রাথমিক ৫+", "প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম"].map((c) => (
                <option key={c} value={c}>{c} শ্রেণি</option>
              ))}
            </select>
            <select value={bulk.currentSection} onChange={(e) => setBulk({ ...bulk, currentSection: e.target.value })} className={inputCls}>
              <option value="">সব শাখা</option>
              {["ক", "খ", "গ", "ঘ"].map((s) => <option key={s} value={s}>{s} শাখা</option>)}
              <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
            </select>
          </div>
          <button disabled={busy} onClick={bulkGenerate} className="mt-4 rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">
            পিন তৈরি করুন
          </button>
        </div>

        <form onSubmit={setSinglePin} className="rounded-2xl border-t-4 border-amber-400 bg-white p-5 shadow-md dark:bg-white/[0.04]">
          <h2 className="text-xl font-bold">🎓 একজন শিক্ষার্থীর পিন বসানো/রিসেট</h2>
          <div className="mt-4 space-y-3">
            <input required placeholder="শিক্ষার্থীর আইডি (যেমন: ২৬১) *" value={pinSingle.studentId}
              onChange={(e) => setPinSingle({ ...pinSingle, studentId: e.target.value })} className={inputCls} />
            <PasswordInput required inputMode="numeric" maxLength={6} placeholder="৬ ডিজিট পিন *" label="পিন" value={pinSingle.pin}
              onChange={(e) => setPinSingle({ ...pinSingle, pin: e.target.value.replace(/[^0-9০-৯]/g, "") })} className={inputCls} />
            <button className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white">পিন বসান</button>
          </div>
        </form>
      </div>

      {generated.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 print:border-none print:shadow-none">
          <div className="flex items-center justify-between print:hidden">
            <h2 className="text-xl font-bold">তৈরি হওয়া পিনের তালিকা ({toBengaliDigits(generated.length)} জন)</h2>
            <button onClick={() => window.print()} className="rounded-lg bg-slate-800 px-4 py-2 font-semibold text-white">
              প্রিন্ট করুন
            </button>
          </div>
          <p className="mt-1 text-sm text-red-600 print:text-black">
            এই তালিকা আর দেখা যাবে না—প্রিন্ট করে শ্রেণি শিক্ষককে দিন, শিক্ষার্থীদের বিতরণের পর কপি নষ্ট করে ফেলুন।
          </p>
          <table className="mt-4 w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100">
                {["শ্রেণি", "শাখা", "রোল", "নাম", "আইডি", "পিন"].map((h) => (
                  <th key={h} className="border border-slate-300 px-2 py-1.5 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {generated.map((g) => (
                <tr key={g.studentId}>
                  <td className="border border-slate-300 px-2 py-1.5">{g.currentClass}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{g.currentSection === "প্রযোজ্য নয়" ? "—" : g.currentSection}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{toBengaliDigits(g.currentRoll ?? "")}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{g.name}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{formatStudentId(g.studentId)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 font-bold">{toBengaliDigits(g.pin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {roleUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="ভূমিকা বদল">
          <form onSubmit={saveRole} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
            <h2 className="text-xl font-bold">🎭 {roleUser.name}-এর ভূমিকা</h2>
            <p className="mt-1 text-sm text-slate-500">
              Google/ইমেইল অ্যাকাউন্টকে শিক্ষার্থী ভূমিকা দিলে তিনি শুধু যুক্ত শিক্ষার্থীর নিজের ছবি, নম্বরপত্র, হাজিরা ও ছুটির দরখাস্ত দেখতে পাবেন—শিক্ষক/Admin-এর কোনো ক্ষমতা নয়।
            </p>
            <div className="mt-4 space-y-3">
              <select value={roleForm.role} onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value })} className={inputCls}>
                {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.value === "pending" ? "অনুমোদনের অপেক্ষায় (কোনো ক্ষমতা নেই)" : o.label}</option>)}
              </select>
              {GENERAL_ROLES.includes(roleForm.role) && <p className="text-xs text-slate-500">এই ভূমিকায় সাধারণ অনুমতি থাকবে—ড্যাশবোর্ড, নিজের প্রোফাইল ও নোটিশ; শিক্ষক/Admin-এর ক্ষমতা নয়।</p>}
              {roleForm.role === "student" && (
                <>
                  <div className="flex gap-2">
                    <input required placeholder="শিক্ষার্থীর আইডি (যেমন: ২৬১) *" value={roleForm.studentId}
                      onChange={(e) => { setRoleForm({ ...roleForm, studentId: e.target.value }); setLookup(null); }}
                      className={inputCls} />
                    <button type="button" onClick={verifyStudent} className="shrink-0 rounded-lg bg-blue-600 px-4 font-semibold text-white">যাচাই করুন</button>
                  </div>
                  {lookup && (
                    <p className="rounded-lg bg-emerald-50 p-3 font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
                      ✅ {lookup.name} · {lookup.currentClass} শ্রেণি · শাখা {lookup.currentSection === "প্রযোজ্য নয়" ? "—" : lookup.currentSection} · রোল {toBengaliDigits(lookup.currentRoll ?? "")} · আইডি {formatStudentId(lookup.studentId)}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="mt-5 flex gap-2">
              <button className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white">সংরক্ষণ করুন</button>
              <button type="button" onClick={() => { setRoleUser(null); setLookup(null); }} className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold">বাতিল</button>
            </div>
          </form>
        </div>
      )}
      {profileUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="ছবি ও স্বাক্ষর">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await patchUser(profileUser.id, profileForm, "ছবি/স্বাক্ষর হালনাগাদ হয়েছে।");
              setProfileUser(null);
            }}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900"
          >
            <h2 className="text-xl font-bold">👤 {profileUser.name}-এর প্রোফাইল</h2>
            <p className="mt-1 text-sm text-slate-500">ছবি শিক্ষক পেজে দেখাবে; স্বাক্ষর শুধু লগইন অবস্থায় সনদপত্রে আসবে।</p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold">নাম</label>
                <input required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className={inputCls} />
              </div>
              <ProfileImageUpload label="ছবি" value={profileForm.photo} onChange={(photo) => setProfileForm({ ...profileForm, photo })} kind="photo" />
              <ProfileImageUpload label="স্বাক্ষর" hint="সাদা কাগজে স্বাক্ষর করে ছবি তুলে আপলোড করুন।" value={profileForm.signature} onChange={(signature) => setProfileForm({ ...profileForm, signature })} kind="signature" />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setProfileUser(null)} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">বাতিল</button>
              <button className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white">সংরক্ষণ করুন</button>
            </div>
          </form>
        </div>
      )}
      {deleteUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="ব্যবহারকারী মোছা নিশ্চিত করুন">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
            <h2 className="text-xl font-bold text-red-600">⚠️ স্থায়ীভাবে মুছে ফেলবেন?</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-300">
              <b>{deleteUser.name}</b>-এর অ্যাকাউন্ট স্থায়ীভাবে মুছে যাবে। তিনি আর লগইন করতে পারবেন না এবং এই কাজ ফেরানো যাবে না।
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteUser(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">বাতিল</button>
              <button type="button" disabled={busy} onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
                {busy ? "মোছা হচ্ছে…" : "হ্যাঁ, মুছে ফেলুন"}
              </button>
            </div>
          </div>
        </div>
      )}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="পাসওয়ার্ড রিসেট">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (resetPw.length < 8) return toast.error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
              await patchUser(resetUser.id, { password: resetPw }, "পাসওয়ার্ড রিসেট হয়েছে।");
              setResetUser(null); setResetPw("");
            }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900"
          >
            <h2 className="text-xl font-bold">🔑 পাসওয়ার্ড রিসেট</h2>
            <p className="mt-1 text-sm text-slate-500">{resetUser.name}-এর জন্য নতুন অস্থায়ী পাসওয়ার্ড বসান।</p>
            <div className="mt-4">
              <PasswordInput required autoFocus placeholder="নতুন অস্থায়ী পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *" value={resetPw}
                onChange={(e) => setResetPw(e.target.value)} className={inputCls} />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { setResetUser(null); setResetPw(""); }}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">বাতিল</button>
              <button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">রিসেট করুন</button>
            </div>
          </form>
        </div>
      )}
      {waUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 print:hidden" role="dialog" aria-modal="true" aria-label="WhatsApp-এ মেসেজ পাঠান">
          <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900 sm:p-6">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setWaUser(null)}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-white/10 dark:text-zinc-200"
            >✕</button>
            <h2 className="pr-10 text-xl font-bold">💬 WhatsApp-এ মেসেজ পাঠান</h2>
            <p className="mt-1 text-sm text-slate-500">
              প্রাপক: <b>{waUser.name}</b> · {ROLE_LABELS[waUser.role] || waUser.role} · মোবাইল: {toBengaliDigits(normalizeMobile(waUser.mobile || ""))}
            </p>
            {!isValidMobile(waUser.mobile || "") && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700 dark:bg-red-900/30 dark:text-red-200">
                ⚠️ এই মোবাইল নম্বরটি সঠিক নয় (১১ ডিজিট হতে হবে)। “মোবাইল বসান” বাটনে সঠিক নম্বর বসিয়ে আবার চেষ্টা করুন।
              </p>
            )}
            <div className="mt-4">
              <label className="mb-1 block text-sm font-semibold">অস্থায়ী পাসওয়ার্ড</label>
              <PasswordInput
                placeholder="শিক্ষককে যে অস্থায়ী পাসওয়ার্ড দেবেন"
                value={waPassword}
                onChange={(e) => changeWaPassword(e.target.value)}
                className={inputCls}
              />
              <p className="mt-1 text-xs text-slate-500">
                একবার লিখলেই এই সেশনে মনে থাকবে, পরের শিক্ষকের জন্য আবার লিখতে হবে না। পাসওয়ার্ড সার্ভারে সংরক্ষণ করা হয় না।
              </p>
            </div>
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap gap-2" role="tablist" aria-label="মেসেজের ধরন">
                <button type="button" role="tab" aria-selected={waMode === "short"} onClick={() => setWaMode("short")}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold ${waMode === "short" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-zinc-200"}`}>
                  সংক্ষিপ্ত মেসেজ (WhatsApp)
                </button>
                <button type="button" role="tab" aria-selected={waMode === "full"} onClick={() => setWaMode("full")}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold ${waMode === "full" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-zinc-200"}`}>
                  বিস্তারিত মেসেজ (কপি)
                </button>
              </div>
              <label className="mb-1 block text-sm font-semibold">মেসেজ (চাইলে বদলে নিতে পারবেন)</label>
              <textarea
                rows={waMode === "short" ? 9 : 14}
                value={waMessage}
                onChange={(e) => {
                  setWaMessages((prev) => ({ ...prev, [waMode]: e.target.value }));
                  setWaEdited((prev) => ({ ...prev, [waMode]: true }));
                }}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
            {waMode === "short" && waUrlTooLong && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                ⚠️ সংক্ষিপ্ত মেসেজটি এখনো WhatsApp লিংকের জন্য বেশি লম্বা। মেসেজ ছোট করুন অথবা “মেসেজ কপি করুন” দিয়ে পাঠান।
              </p>
            )}
            {waPopupBlocked && waUrl && !waUrlTooLong && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                WhatsApp খোলা যায়নি—ব্রাউজার পপআপ আটকে দিতে পারে। পপআপ অনুমতি দিন অথবা{" "}
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                  সরাসরি WhatsApp লিংকে চাপুন
                </a>
                ।
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">
              {waMode === "short"
                ? "“WhatsApp খুলুন” চাপলে সংক্ষিপ্ত মেসেজসহ WhatsApp খুলবে—সেখানে Send চাপলেই মেসেজ যাবে।"
                : "বিস্তারিত মেসেজ লিংকে বসালে WhatsApp খোলে না, তাই এটি “মেসেজ কপি করুন” দিয়ে কপি করে WhatsApp-এ পেস্ট করে পাঠান।"}
            </p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setWaUser(null)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold">বাতিল</button>
              <button type="button" onClick={copyWaMessage}
                className="rounded-lg bg-slate-700 px-4 py-2.5 font-semibold text-white">
                {waMode === "full" ? "বিস্তারিত মেসেজ কপি করুন" : "মেসেজ কপি করুন"}
              </button>
              <button type="button" disabled={!isValidMobile(waUser.mobile || "") || waUrlTooLong || waMode === "full"}
                title={waMode === "full" ? "বিস্তারিত মেসেজ কপি করে পাঠান; WhatsApp বাটন সংক্ষিপ্ত মেসেজের জন্য" : waUrlTooLong ? "সংক্ষিপ্ত মেসেজটি বেশি লম্বা; ছোট করুন অথবা কপি করে পাঠান" : undefined}
                onClick={openWaLink}
                className="rounded-lg bg-[#1faa55] px-5 py-2.5 font-semibold text-white transition hover:bg-[#178a45] disabled:cursor-not-allowed disabled:opacity-50">
                WhatsApp খুলুন
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
