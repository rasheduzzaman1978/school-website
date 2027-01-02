"use client";

// বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য — শুধু Admin ও শিক্ষকদের জন্য।
// মোবাইল নম্বরে কল করা যাবে; Admin সদস্যদের তথ্য বদলাতে পারবেন।

import { useCallback, useEffect, useState } from "react";
import { PageLoader, ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { toBengaliDigits } from "@/lib/studentId";
import { mobileError, mobileMatchesQuery } from "@/lib/mobile";
import { permissionMessage } from "@/lib/roles";
import VillageSelect from "@/components/VillageSelect";

const bn = (v) => toBengaliDigits(v ?? "");
const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";
const btnCls =
  "rounded-xl bg-green-700 px-4 py-2 font-bold text-white disabled:opacity-50";
const ghostCls =
  "rounded-xl bg-white px-4 py-2 font-bold text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600";

const emptyMember = () => ({
  name: "",
  fatherOrHusband: "",
  address: "",
  mobile: "",
  category: "",
  designation: "সদস্য",
});

export default function SmcPage() {
  const [role, setRole] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [term, setTerm] = useState(null);
  const [members, setMembers] = useState([]);
  const [editing, setEditing] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [draft, setDraft] = useState([]);
  const [draftTerm, setDraftTerm] = useState({ start: "", end: "", label: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const meRes = await fetch("/api/me", { cache: "no-store" });
      const me = meRes.ok ? await meRes.json() : null;
      setRole(me?.role || null);
      if (!["admin", "teacher"].includes(me?.role)) return;
      const res = await fetch("/api/smc", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success)
        throw new Error(data.message || "তথ্য আনা যায়নি।");
      setTerm(data.term);
      setMembers(data.members || []);
    } catch (e) {
      setError(e.message || "তথ্য আনা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = () => {
    setDraft(members.map((m) => ({ ...m })));
    setDraftTerm({ ...(term || { start: "", end: "", label: "" }) });
    setEditing(true);
  };

  const setField = (i, key, value) =>
    setDraft((prev) =>
      prev.map((m, idx) => (idx === i ? { ...m, [key]: value } : m))
    );

  const move = (i, dir) =>
    setDraft((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const save = async () => {
    for (let i = 0; i < draft.length; i++) {
      if (!draft[i].name.trim()) {
        toastError(`${bn(i + 1)} নম্বর সারিতে সদস্যের নাম দিন।`);
        return;
      }
      const err = mobileError(draft[i].mobile);
      if (err) {
        toastError(`${draft[i].name}: ${err}`);
        return;
      }
    }
    setSaving(true);
    try {
      const res = await fetch("/api/smc", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ term: draftTerm, members: draft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success)
        throw new Error(data.message || "সংরক্ষণ করা যায়নি।");
      setTerm(data.term);
      setMembers(data.members || []);
      setEditing(false);
      toastSuccess(data.message || "তথ্য হালনাগাদ হয়েছে।");
    } catch (e) {
      toastError(e.message || "সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  };

  if (loading && role === undefined) return <PageLoader />;
  if (!["admin", "teacher"].includes(role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl bg-white p-8 shadow dark:bg-slate-800">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-3 text-xl font-bold">
            বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            {permissionMessage(role, ["admin", "teacher"])}
          </p>
          {!role && (
            <a href="/login" className={`${btnCls} mt-5 inline-block`}>
              লগইন করুন
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 p-6 text-white shadow-lg ring-1 ring-amber-400/50">
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          🏫 বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য
        </h1>
        <p className="mt-2 text-emerald-50">
          নবগঠিত ম্যানেজিং কমিটি — গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়,
          উল্লাপাড়া, সিরাজগঞ্জ
        </p>
        {term && (
          <p className="mt-3 inline-block rounded-full bg-amber-400 px-4 py-1 font-bold text-emerald-950">
            মেয়াদ: {term.label}
          </p>
        )}
        <p className="mt-3 text-sm text-emerald-100">
          মোট সদস্য: {bn(members.length)} জন (শূন্যপদসহ) · মোবাইল নম্বর শুধু
          Admin ও শিক্ষকদের জন্য
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl bg-red-50 p-5 text-center dark:bg-red-950/40">
          <p className="font-semibold text-red-700 dark:text-red-300">{error}</p>
          <button className={`${btnCls} mt-3`} onClick={load}>
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {role === "admin" && !editing && (
        <div className="mt-6 flex justify-end">
          <button className={btnCls} onClick={startEdit}>
            ✏️ সদস্যদের তথ্য সম্পাদনা করুন
          </button>
        </div>
      )}

      {!editing && (
        <input
          value={memberSearch}
          onChange={(e) => setMemberSearch(e.target.value)}
          placeholder="নাম বা মোবাইল নম্বর দিয়ে সদস্য খুঁজুন"
          className="mt-6 w-full max-w-md rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900"
        />
      )}
      {!editing ? (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="bg-emerald-800 text-white">
                <th className="px-4 py-3">ক্রমিক</th>
                <th className="px-4 py-3">সদস্যের নাম</th>
                <th className="px-4 py-3">পিতা/স্বামীর নাম</th>
                <th className="px-4 py-3">ঠিকানা</th>
                <th className="px-4 py-3">মোবাইল নম্বর</th>
                <th className="px-4 py-3">সদস্যের ক্যাটাগরি</th>
                <th className="px-4 py-3">পদবি</th>
              </tr>
            </thead>
            <tbody>
              {members
                .filter((m) => {
                  const q = memberSearch.trim();
                  if (!q) return true;
                  return String(m.name || "").includes(q) || mobileMatchesQuery(m.mobile, q);
                })
                .map((m, i) => (
                <tr
                  key={i}
                  className={
                    i % 2
                      ? "bg-emerald-50/60 dark:bg-white/5"
                      : "bg-white dark:bg-transparent"
                  }
                >
                  <td className="px-4 py-3 font-bold">{bn(i + 1)}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                    {m.name}
                  </td>
                  <td className="px-4 py-3">{m.fatherOrHusband || "—"}</td>
                  <td className="px-4 py-3">{m.address || "—"}</td>
                  <td className="px-4 py-3">
                    {m.mobile ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{bn(m.mobile)}</span>
                        <a
                          href={`tel:+88${m.mobile}`}
                          className="rounded-full bg-green-700 px-3 py-1 text-sm font-bold text-white hover:bg-green-800"
                        >
                          📞 কল করুন
                        </a>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">{m.category || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${
                        ["সভাপতি", "সহ-সভাপতি", "সদস্য সচিব"].includes(
                          m.designation
                        )
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {m.designation || "—"}
                    </span>
                  </td>
                </tr>
              ))}
              {!members.length && !loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    এখনো কোনো সদস্যের তথ্য নেই।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 rounded-3xl bg-white p-5 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <h2 className="text-lg font-extrabold">সদস্যদের তথ্য সম্পাদনা</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>মেয়াদ শুরু</label>
              <input
                className={inputCls}
                value={draftTerm.start}
                onChange={(e) =>
                  setDraftTerm((t) => ({ ...t, start: e.target.value }))
                }
              />
            </div>
            <div>
              <label className={labelCls}>মেয়াদ শেষ</label>
              <input
                className={inputCls}
                value={draftTerm.end}
                onChange={(e) =>
                  setDraftTerm((t) => ({ ...t, end: e.target.value }))
                }
              />
            </div>
            <div>
              <label className={labelCls}>মেয়াদের লেখা</label>
              <input
                className={inputCls}
                value={draftTerm.label}
                onChange={(e) =>
                  setDraftTerm((t) => ({ ...t, label: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {draft.map((m, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold">ক্রমিক {bn(i + 1)}</p>
                  <div className="flex gap-2">
                    <button className={ghostCls} onClick={() => move(i, -1)}>
                      ↑ উপরে
                    </button>
                    <button className={ghostCls} onClick={() => move(i, 1)}>
                      ↓ নিচে
                    </button>
                    <button
                      className="rounded-xl bg-red-600 px-4 py-2 font-bold text-white"
                      onClick={() => {
                        if (
                          window.confirm(
                            `${m.name || "এই সদস্য"}-কে তালিকা থেকে মুছে ফেলবেন? সংরক্ষণ করলেই এটি কার্যকর হবে।`
                          )
                        )
                          setDraft((prev) =>
                            prev.filter((_, idx) => idx !== i)
                          );
                      }}
                    >
                      মুছুন
                    </button>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className={labelCls}>
                      সদস্যের নাম <span className="text-red-600">*</span>
                    </label>
                    <input
                      className={inputCls}
                      value={m.name}
                      onChange={(e) => setField(i, "name", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>পিতা/স্বামীর নাম</label>
                    <input
                      className={inputCls}
                      value={m.fatherOrHusband}
                      onChange={(e) =>
                        setField(i, "fatherOrHusband", e.target.value)
                      }
                    />
                  </div>
                  <VillageSelect
                    label="ঠিকানা (গ্রাম)"
                    labelCls={labelCls}
                    inputCls={inputCls}
                    placeholder="গ্রাম বেছে নিন"
                    customPlaceholder="ঠিকানা লিখুন"
                    value={m.address}
                    onChange={(v) => setField(i, "address", v)}
                  />
                  <div>
                    <label className={labelCls}>মোবাইল নম্বর</label>
                    <input
                      className={inputCls}
                      inputMode="tel"
                      value={m.mobile}
                      onChange={(e) => setField(i, "mobile", e.target.value)}
                    />
                    {mobileError(m.mobile) && (
                      <p className="mt-1 text-sm font-semibold text-red-600">
                        {mobileError(m.mobile)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>সদস্যের ক্যাটাগরি</label>
                    <input
                      className={inputCls}
                      value={m.category}
                      onChange={(e) => setField(i, "category", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>পদবি</label>
                    <input
                      className={inputCls}
                      value={m.designation}
                      onChange={(e) =>
                        setField(i, "designation", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className={ghostCls}
              onClick={() => setDraft((prev) => [...prev, emptyMember()])}
            >
              ➕ নতুন সদস্য যোগ করুন
            </button>
            <button className={btnCls} onClick={save} disabled={saving}>
              {saving ? <ButtonSpinner /> : "সংরক্ষণ করুন"}
            </button>
            <button
              className={ghostCls}
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              বাতিল
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
