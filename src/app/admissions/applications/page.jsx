"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import AdmissionFormPrint from "@/components/AdmissionFormPrint";
import { classDisplayLabel } from "@/lib/classes";
import { toBengaliDigits } from "@/lib/studentId";
import { formatDobBn } from "@/lib/bengaliDateWords";
import PaginationControls, { paginate } from "@/components/PaginationControls";
import { mobileAccountsText } from "@/lib/mobileAccounts";
import { mobileMatchesQuery } from "@/lib/mobile";

const STATUS = {
  pending: { label: "অপেক্ষমাণ", cls: "bg-amber-100 text-amber-800" },
  approved: { label: "অনুমোদিত", cls: "bg-green-100 text-green-800" },
  rejected: { label: "বাতিল", cls: "bg-red-100 text-red-800" },
};

export default function AdmissionApplicationsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("10");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admission-applications", { cache: "no-store" });
      const data = await res.json().catch(() => []);
      if (!res.ok) throw new Error(data.message || "আবেদনের তালিকা আনা যায়নি");
      setApps(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user) load();
    else if (!isPending) setLoading(false);
  }, [session, isPending, load]);

  const setStatus = async (app, status) => {
    try {
      const res = await fetch(`/api/admission-applications/${app._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "হালনাগাদ করা যায়নি");
      toast.success(
        status === "approved" && data.studentId
          ? `${app.studentNameBn}-এর আবেদন অনুমোদিত হয়েছে। শিক্ষার্থীর আইডি: ${toBengaliDigits(data.studentId)}`
          : `${app.studentNameBn}-এর আবেদন ${STATUS[status].label} করা হয়েছে`
      );
      load();
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (app) => {
    if (!window.confirm(`${app.studentNameBn}-এর আবেদনটি মুছে ফেলবেন?`)) return;
    try {
      const res = await fetch(`/api/admission-applications/${app._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "মুছে ফেলা যায়নি");
      toast.success("আবেদনটি মুছে ফেলা হয়েছে");
      if (selected?._id === app._id) setSelected(null);
      load();
    } catch (e) { toast.error(e.message); }
  };

  if (isPending || loading) {
    return <main className="px-4 py-16 text-center text-slate-600 dark:text-slate-300">তথ্য লোড হচ্ছে…</main>;
  }
  if (!session?.user) {
    return (
      <main className="px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">ভর্তি আবেদন দেখতে আগে লগইন করুন।</p>
        <Link href="/login" className="mt-4 inline-block rounded-xl bg-green-700 px-6 py-3 font-bold text-white">লগইন করুন</Link>
      </main>
    );
  }

  const shown = apps.filter((a) => {
    if (filter && a.status !== filter) return false;
    const q = search.trim();
    if (!q) return true;
    return (
      String(a.studentNameBn || "").includes(q) ||
      String(a.fatherName || "").includes(q) ||
      String(a.motherName || "").includes(q) ||
      String(a.referenceNo || "").includes(q) ||
      mobileMatchesQuery(a.motherMobile, q) ||
      mobileMatchesQuery(a.fatherMobile, q)
    );
  });
  const { paged: pagedApps } = paginate(shown, page, pageSize);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-[#020817]">
      <div className="mx-auto max-w-6xl">
        <div className="print:hidden">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">অনলাইন ভর্তি আবেদনসমূহ</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">মোট {toBengaliDigits(apps.length)}টি আবেদন। অনুমোদন করলে শিক্ষার্থীর তথ্যে অটো আইডিসহ এন্ট্রি তৈরি হবে। আবেদনে ক্লিক করলে বিস্তারিত ফরম দেখা ও প্রিন্ট করা যাবে।</p>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="নাম বা মা/বাবার মোবাইল নম্বর দিয়ে খুঁজুন"
            className="mt-4 w-full max-w-md rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            {[["", "সবগুলো"], ["pending", "অপেক্ষমাণ"], ["approved", "অনুমোদিত"], ["rejected", "বাতিল"]].map(([v, l]) => (
              <button key={v} onClick={() => { setFilter(v); setPage(1); }}
                className={`rounded-full px-4 py-2 text-sm font-bold ${filter === v ? "bg-green-700 text-white" : "bg-white text-slate-700 border border-slate-300 dark:bg-slate-900 dark:text-slate-200"}`}>{l}</button>
            ))}
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>{["আবেদন নম্বর", "শিক্ষার্থীর নাম", "শ্রেণি", "পিতার নাম", "মোবাইল", "জমার তারিখ", "অবস্থা", "শিক্ষার্থী আইডি", "কার্যক্রম"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-bold text-slate-700 dark:text-slate-200">{h}</th>))}</tr>
              </thead>
              <tbody>
                {pagedApps.map((a) => (
                  <tr key={a._id} className="border-t border-slate-100 hover:bg-green-50 dark:border-slate-800 dark:hover:bg-slate-800">
                    <td className="px-3 py-2.5">{toBengaliDigits(a.referenceNo || "—")}</td>
                    <td className="px-3 py-2.5 font-semibold">
                      <button onClick={() => setSelected(a)} className="text-green-800 underline dark:text-green-300">{a.studentNameBn}</button>
                    </td>
                    <td className="px-3 py-2.5">{classDisplayLabel(a.classApplying)}</td>
                    <td className="px-3 py-2.5">{a.fatherName}</td>
                    <td className="px-3 py-2.5">
                      {a.motherMobile && (
                        <div>মা: {toBengaliDigits(a.motherMobile)}
                          {mobileAccountsText(a.motherMobileAccounts) && (
                            <span className="text-slate-500"> ({mobileAccountsText(a.motherMobileAccounts)})</span>
                          )}
                        </div>
                      )}
                      {a.fatherMobile && (
                        <div>বাবা: {toBengaliDigits(a.fatherMobile)}
                          {mobileAccountsText(a.fatherMobileAccounts) && (
                            <span className="text-slate-500"> ({mobileAccountsText(a.fatherMobileAccounts)})</span>
                          )}
                        </div>
                      )}
                      {!a.motherMobile && !a.fatherMobile && "—"}
                    </td>
                    <td className="px-3 py-2.5">{a.createdAt ? formatDobBn((() => { const dt = new Date(a.createdAt); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`; })()) : "—"}</td>
                    <td className="px-3 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[a.status]?.cls || ""}`}>{STATUS[a.status]?.label || a.status}</span></td>
                    <td className="px-3 py-2.5 font-semibold">{a.studentId ? toBengaliDigits(a.studentId) : "—"}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button onClick={() => setStatus(a, "approved")} className="rounded-lg bg-green-700 px-2.5 py-1 text-xs font-bold text-white">অনুমোদন</button>
                        <button onClick={() => setStatus(a, "rejected")} className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-bold text-white">বাতিল</button>
                        <button onClick={() => remove(a)} className="rounded-lg bg-red-700 px-2.5 py-1 text-xs font-bold text-white">মুছুন</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-500">কোনো আবেদন নেই।</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls total={shown.length} shown={pagedApps.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </div>

        {selected && (
          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between print:hidden">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{selected.studentNameBn}-এর আবেদন ফরম</h2>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="rounded-xl bg-blue-700 px-5 py-2.5 font-bold text-white">🖨️ প্রিন্ট করুন</button>
                <button onClick={() => setSelected(null)} aria-label="বন্ধ করুন" className="rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-700 dark:border-slate-600 dark:text-slate-200">✕</button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-300 shadow-sm">
              <AdmissionFormPrint data={selected} referenceNo={selected.referenceNo} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
