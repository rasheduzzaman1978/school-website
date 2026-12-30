"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import StudentExcelTools from "@/components/StudentExcelTools";
import {
  CLASSES,
  GENDERS,
  SECTIONS,
  STATUSES,
  STUDENT_ID_TOO_LONG_MESSAGE,
  apiFetch,
  canonicalStudentId,
  classLabel,
  extractStudent,
  extractStudents,
  formatStudentId,
  isStudentIdTooLong,
  isValidStudentId,
  normalizeDigits,
  normalizeMobile,
  sortStudents,
  statusLabel,
  toBengaliDigits,
} from "./shared";

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";

const emptyForm = () => ({
  studentId: "",
  name: "",
  gender: "",
  fatherName: "",
  fatherMobile: "",
  motherName: "",
  motherMobile: "",
  village: "",
  remarks: "",
  currentClass: "প্রথম",
  currentSection: "ক",
  currentRoll: "",
  status: "active",
  academicYear: toBengaliDigits(new Date().getFullYear()),
});

function StudentFields({
  form,
  setForm,
  idReadOnly = false,
  idInputRef = null,
  duplicate = null,
  idTooLong = false,
}) {
  const idLocked = Boolean(duplicate) || idTooLong;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const sectionOptions = SECTIONS.includes(form.currentSection)
    ? SECTIONS
    : [...SECTIONS, form.currentSection].filter(Boolean);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label className={labelCls}>
          শিক্ষার্থীর আইডি <span className="text-red-500">*</span>
        </label>
        <input
          ref={idInputRef}
          className={inputCls}
          value={form.studentId}
          onChange={set("studentId")}
          onBlur={() => {
            // ডুপ্লিকেট আইডি হলে কার্সর এই ঘরেই থাকবে, পরের ঘরে যাবে না
            if (idLocked) setTimeout(() => idInputRef?.current?.focus(), 0);
          }}
          onKeyDown={(e) => {
            if (idLocked && (e.key === "Tab" || e.key === "Enter")) {
              e.preventDefault();
              idInputRef?.current?.focus();
            }
          }}
          readOnly={idReadOnly}
          placeholder="যেমন: ২০২৬০০০১"
        />
        {!idReadOnly && !duplicate && !idTooLong && (
          <p className="mt-1 text-xs text-slate-500">
            বাংলা বা ইংরেজি সংখ্যায় লেখা যাবে; শর্টহ্যান্ড (যেমন: ২৬১) ও
            পুরনো হাইফেনসহ আইডিও চলবে।
          </p>
        )}
        {duplicate && (
          <p
            role="alert"
            className="mt-1 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200"
          >
            এই আইডিটি {duplicate.name}-এর জন্য ব্যবহৃত হয়েছে, অন্য আইডি দিন
          </p>
        )}
        {idTooLong && (
          <p
            role="alert"
            className="mt-1 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200"
          >
            {STUDENT_ID_TOO_LONG_MESSAGE}
          </p>
        )}
      </div>
      <div>
        <label className={labelCls}>
          নাম <span className="text-red-500">*</span>
        </label>
        <input className={inputCls} value={form.name} onChange={set("name")} />
      </div>
      <div>
        <label className={labelCls}>
          শ্রেণি <span className="text-red-500">*</span>
        </label>
        <select
          className={inputCls}
          value={form.currentClass}
          onChange={set("currentClass")}
        >
          {CLASSES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>শাখা</label>
          <select
            className={inputCls}
            value={form.currentSection}
            onChange={set("currentSection")}
          >
            {sectionOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>রোল</label>
          <input
            className={inputCls}
            value={form.currentRoll}
            onChange={set("currentRoll")}
            placeholder="যেমন: ৫"
          />
        </div>
      </div>
      <div>
        <label className={labelCls}>লিঙ্গ</label>
        <select className={inputCls} value={form.gender} onChange={set("gender")}>
          <option value="">নির্বাচন করুন</option>
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls}>অবস্থা</label>
        <select className={inputCls} value={form.status} onChange={set("status")}>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls}>পিতার নাম</label>
        <input
          className={inputCls}
          value={form.fatherName}
          onChange={set("fatherName")}
        />
      </div>
      <div>
        <label className={labelCls}>পিতার মোবাইল</label>
        <input
          className={inputCls}
          value={form.fatherMobile}
          onChange={set("fatherMobile")}
          placeholder="যেমন: ০১৭xxxxxxxx"
        />
      </div>
      <div>
        <label className={labelCls}>মাতার নাম</label>
        <input
          className={inputCls}
          value={form.motherName}
          onChange={set("motherName")}
        />
      </div>
      <div>
        <label className={labelCls}>মাতার মোবাইল</label>
        <input
          className={inputCls}
          value={form.motherMobile}
          onChange={set("motherMobile")}
          placeholder="যেমন: ০১৮xxxxxxxx"
        />
      </div>
      <div>
        <label className={labelCls}>গ্রাম</label>
        <input className={inputCls} value={form.village} onChange={set("village")} />
      </div>
      <div>
        <label className={labelCls}>শিক্ষাবর্ষ</label>
        <input
          className={inputCls}
          value={form.academicYear}
          onChange={set("academicYear")}
          placeholder="যেমন: ২০২৬"
        />
      </div>
      <div className="sm:col-span-2">
        <label className={labelCls}>মন্তব্য</label>
        <textarea
          className={inputCls}
          rows={2}
          value={form.remarks}
          onChange={set("remarks")}
        />
      </div>
    </div>
  );
}

const formToPayload = (form) => ({
  studentId: canonicalStudentId(form.studentId),
  name: form.name.trim(),
  gender: form.gender || undefined,
  fatherName: form.fatherName.trim() || undefined,
  fatherMobile: normalizeMobile(form.fatherMobile) || undefined,
  motherName: form.motherName.trim() || undefined,
  motherMobile: normalizeMobile(form.motherMobile) || undefined,
  village: form.village.trim() || undefined,
  remarks: form.remarks.trim() || undefined,
  currentClass: form.currentClass,
  currentSection: form.currentSection,
  currentRoll:
    normalizeDigits(form.currentRoll) === ""
      ? undefined
      : Number(normalizeDigits(form.currentRoll)),
  status: form.status,
  academicYear:
    normalizeDigits(form.academicYear) === ""
      ? undefined
      : Number(normalizeDigits(form.academicYear)),
});

export default function StudentInfoPage() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(emptyForm);
  const [duplicate, setDuplicate] = useState(null);
  const [checkingId, setCheckingId] = useState(false);
  const [addError, setAddError] = useState("");
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editError, setEditError] = useState("");

  const [deleting, setDeleting] = useState(null);
  const studentsRef = useRef([]);
  studentsRef.current = students;
  const addIdInputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const { ok, status, data } = await apiFetch("");
      if (status === 401) {
        setLoadError("unauthorized");
        return;
      }
      if (!ok) {
        setLoadError(
          data?.message ||
            "তথ্য লোড করা যায়নি। সার্ভার ঘুমিয়ে থাকলে একটু পরে আবার চেষ্টা করুন।"
        );
        return;
      }
      setStudents(sortStudents(extractStudents(data)));
    } catch {
      setLoadError(
        "সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন।"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
    else if (!isPending) setLoading(false);
  }, [user, isPending, load]);

  // নতুন শিক্ষার্থীর আইডি আগেই ব্যবহৃত কিনা যাচাই
  useEffect(() => {
    if (!showAdd || !isValidStudentId(addForm.studentId)) {
      setDuplicate(null);
      setCheckingId(false);
      return undefined;
    }
    const id = canonicalStudentId(addForm.studentId);
    const local = studentsRef.current.find(
      (s) => canonicalStudentId(s.studentId) === id
    );
    if (local) {
      setDuplicate(local);
      return undefined;
    }
    setCheckingId(true);
    const timer = setTimeout(async () => {
      try {
        const { ok, status, data } = await apiFetch(
          `/${encodeURIComponent(id)}`
        );
        if (ok) {
          const found = extractStudent(data);
          setDuplicate(found?.name ? found : null);
        } else if (status === 404) {
          setDuplicate(null);
        }
      } catch {
        // যাচাই ব্যর্থ হলে চূড়ান্ত যাচাই সার্ভারেই হবে
      } finally {
        setCheckingId(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [showAdd, addForm.studentId]);

  // ডুপ্লিকেট ধরা পড়লে (যাচাই শেষে) কার্সর আইডির ঘরে ফিরিয়ে আনা,
  // যাতে অন্য ঘরে গিয়ে এগোনো না যায়; আইডি বদলানো/মোছা যাবে।
  useEffect(() => {
    if (!showAdd || !duplicate) return;
    const active = document.activeElement;
    if (
      active &&
      active !== addIdInputRef.current &&
      ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName)
    ) {
      addIdInputRef.current?.focus();
    }
  }, [showAdd, duplicate]);

  const addIdTooLong = showAdd && isStudentIdTooLong(addForm.studentId);

  useEffect(() => {
    if (!addIdTooLong) return;
    const active = document.activeElement;
    if (
      active &&
      active !== addIdInputRef.current &&
      ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName)
    ) {
      addIdInputRef.current?.focus();
    }
  }, [addIdTooLong]);

  const filtered = useMemo(() => {
    const query = search.trim();
    const queryId = canonicalStudentId(query);
    const queryDigits = normalizeDigits(query).replace(/[-–—\s]/g, "");
    return students.filter((s) => {
      if (filterClass && classLabel(s.currentClass) !== filterClass)
        return false;
      if (filterSection && s.currentSection !== filterSection) return false;
      if (filterStatus && (s.status || "active") !== filterStatus)
        return false;
      if (!query) return true;
      if (String(s.name || "").includes(query)) return true;
      if (canonicalStudentId(s.studentId) === queryId) return true;
      const idDigits = normalizeDigits(s.studentId).replace(/[-–—\s]/g, "");
      return queryDigits !== "" && idDigits.includes(queryDigits);
    });
  }, [students, search, filterClass, filterSection, filterStatus]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setAddError("");
    if (!isValidStudentId(addForm.studentId)) {
      setAddError("সঠিক আইডি দিন (যেমন: ২০২৬০০০১)।");
      return;
    }
    if (duplicate || addIdTooLong) {
      addIdInputRef.current?.focus();
      return;
    }
    if (!addForm.name.trim()) {
      setAddError("শিক্ষার্থীর নাম দিন।");
      return;
    }
    setSaving(true);
    try {
      const { ok, data } = await apiFetch("", {
        method: "POST",
        body: JSON.stringify(formToPayload(addForm)),
      });
      if (!ok) {
        setAddError(data?.message || "শিক্ষার্থী যোগ করা যায়নি।");
        return;
      }
      setNotice(`“${addForm.name.trim()}”-এর তথ্য যোগ করা হয়েছে।`);
      setAddForm(emptyForm());
      setShowAdd(false);
      await load();
    } catch {
      setAddError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (student) => {
    setEditing(student);
    setEditError("");
    setEditForm({
      studentId: formatStudentId(student.studentId),
      name: student.name || "",
      gender: student.gender || "",
      fatherName: student.fatherName || "",
      fatherMobile: toBengaliDigits(student.fatherMobile || ""),
      motherName: student.motherName || "",
      motherMobile: toBengaliDigits(student.motherMobile || ""),
      village: student.village || "",
      remarks: student.remarks || "",
      currentClass: classLabel(student.currentClass) || "প্রথম",
      currentSection: student.currentSection || "ক",
      currentRoll:
        student.currentRoll == null
          ? ""
          : toBengaliDigits(student.currentRoll),
      status: student.status || "active",
      academicYear:
        student.academicYear ?? student.year
          ? toBengaliDigits(student.academicYear ?? student.year)
          : toBengaliDigits(new Date().getFullYear()),
    });
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setEditError("");
    if (!editForm.name.trim()) {
      setEditError("শিক্ষার্থীর নাম দিন।");
      return;
    }
    setSaving(true);
    try {
      const payload = formToPayload(editForm);
      delete payload.studentId;
      const { ok, data } = await apiFetch(
        `/${encodeURIComponent(editing.studentId)}`,
        { method: "PATCH", body: JSON.stringify(payload) }
      );
      if (!ok) {
        setEditError(data?.message || "তথ্য হালনাগাদ করা যায়নি।");
        return;
      }
      setNotice(`“${editForm.name.trim()}”-এর তথ্য হালনাগাদ করা হয়েছে।`);
      setEditing(null);
      await load();
    } catch {
      setEditError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const { ok, data } = await apiFetch(
        `/${encodeURIComponent(deleting.studentId)}`,
        { method: "DELETE" }
      );
      if (!ok) {
        setNotice(data?.message || "তথ্য মুছে ফেলা যায়নি।");
        return;
      }
      setNotice(`“${deleting.name}”-এর তথ্য মুছে ফেলা হয়েছে।`);
      setDeleting(null);
      await load();
    } catch {
      setNotice("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  };

  if (isPending || (user && loading && students.length === 0 && !loadError)) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="animate-pulse text-slate-500">
          তথ্য লোড হচ্ছে… সার্ভার ঘুমিয়ে থাকলে একটু সময় লাগতে পারে।
        </p>
      </main>
    );
  }

  if (!user || loadError === "unauthorized") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="mb-3 text-2xl font-bold">শিক্ষার্থীর তথ্য</h1>
        <p className="mb-6 text-slate-600 dark:text-slate-300">
          এই পেজটি শুধু লগইন করা ব্যবহারকারীদের জন্য। শিক্ষার্থীর তথ্য দেখতে
          বা পরিবর্তন করতে আগে লগইন করুন।
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800"
        >
          লগইন করুন
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">
            শিক্ষার্থীর তথ্য
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            মোট {toBengaliDigits(students.length)} জন শিক্ষার্থী
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/student-info/promotion"
            className="rounded-xl border border-green-700 px-4 py-2.5 font-bold text-green-700 hover:bg-green-50 dark:text-green-400"
          >
            শ্রেণি উত্তীর্ণ (প্রমোশন)
          </Link>
          <button
            onClick={() => {
              setShowAdd(!showAdd);
              setAddError("");
            }}
            className="rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white hover:bg-green-800"
          >
            + নতুন শিক্ষার্থী
          </button>
        </div>
      </div>

      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 font-medium text-green-800 dark:bg-green-900/30 dark:text-green-200">
          {notice}
        </p>
      )}

      {loadError && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-red-800 dark:bg-red-900/30 dark:text-red-200">
          <p>{loadError}</p>
          <button
            onClick={load}
            className="mt-2 rounded-lg bg-red-700 px-4 py-1.5 font-bold text-white"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mb-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <h2 className="mb-4 text-lg font-bold">নতুন শিক্ষার্থী যোগ করুন</h2>
          <StudentFields
            form={addForm}
            setForm={setAddForm}
            idInputRef={addIdInputRef}
            duplicate={duplicate}
            idTooLong={addIdTooLong}
          />
          {checkingId && (
            <p className="mt-3 text-sm text-slate-500">আইডি যাচাই হচ্ছে…</p>
          )}
          {addError && (
            <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
              {addError}
            </p>
          )}
          <div className="mt-5 flex gap-2">
            <button
              type="submit"
              disabled={saving || Boolean(duplicate) || addIdTooLong}
              className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600"
            >
              বাতিল
            </button>
          </div>
        </form>
      )}

      <StudentExcelTools
        students={students}
        onImported={load}
        setNotice={setNotice}
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className={inputCls}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="নাম বা আইডি দিয়ে খুঁজুন (যেমন: ২২১ বা ২০২২০০০১)"
        />
        <select
          className={inputCls}
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
        >
          <option value="">সব শ্রেণি</option>
          {CLASSES.map((c) => (
            <option key={c} value={c}>
              {c} শ্রেণি
            </option>
          ))}
        </select>
        <select
          className={inputCls}
          value={filterSection}
          onChange={(e) => setFilterSection(e.target.value)}
        >
          <option value="">সব শাখা</option>
          {SECTIONS.map((s) => (
            <option key={s} value={s}>
              শাখা {s}
            </option>
          ))}
        </select>
        <select
          className={inputCls}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">সব অবস্থা</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {!loadError && students.length === 0 && !loading ? (
        <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-600">
          <p className="text-lg font-semibold">এখনো কোনো শিক্ষার্থীর তথ্য নেই</p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            পুরনো তথ্য আমদানি (import) এখনো করা হয়নি, অথবা তালিকা খালি।
            “নতুন শিক্ষার্থী” বোতাম দিয়ে একজন করে যোগ করা যাবে।
          </p>
        </div>
      ) : filtered.length === 0 && !loading ? (
        <p className="py-10 text-center text-slate-500">
          খোঁজার শর্তে কোনো শিক্ষার্থী পাওয়া যায়নি।
        </p>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                {["আইডি", "নাম", "শ্রেণি", "শাখা", "রোল", "লিঙ্গ", "অবস্থা", "কাজ"].map(
                  (h) => (
                    <th key={h} className="px-4 py-3 font-bold">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr
                  key={s.studentId}
                  className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                >
                  <td className="px-4 py-3 font-semibold">
                    {formatStudentId(s.studentId)}
                  </td>
                  <td className="px-4 py-3">{s.name}</td>
                  <td className="px-4 py-3">{classLabel(s.currentClass)}</td>
                  <td className="px-4 py-3">{s.currentSection || "—"}</td>
                  <td className="px-4 py-3">
                    {s.currentRoll == null
                      ? "—"
                      : toBengaliDigits(s.currentRoll)}
                  </td>
                  <td className="px-4 py-3">{s.gender || "—"}</td>
                  <td className="px-4 py-3">
                    {statusLabel(s.status || "active")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEdit(s)}
                        className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-blue-800"
                      >
                        সম্পাদনা
                      </button>
                      <button
                        onClick={() => setDeleting(s)}
                        className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-red-800"
                      >
                        মুছুন
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={handleEdit}
            className="my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h2 className="mb-4 text-lg font-bold">
              তথ্য সম্পাদনা: {editing.name}
            </h2>
            <StudentFields form={editForm} setForm={setEditForm} idReadOnly />
            {editError && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
                {editError}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600"
              >
                বাতিল
              </button>
            </div>
          </form>
        </div>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h2 className="mb-3 text-lg font-bold">তথ্য মুছে ফেলবেন?</h2>
            <p className="text-slate-600 dark:text-slate-300">
              “{deleting.name}” (আইডি: {formatStudentId(deleting.studentId)})
              -এর শিক্ষার্থী-তথ্য মুছে ফেলা হবে। তবে তার প্রকাশিত ফলাফল
              মুছবে না — ফলাফল আগের মতোই থাকবে।
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={handleDelete}
                disabled={saving}
                className="rounded-xl bg-red-700 px-6 py-2.5 font-bold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {saving ? "মোছা হচ্ছে…" : "হ্যাঁ, মুছুন"}
              </button>
              <button
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600"
              >
                বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
