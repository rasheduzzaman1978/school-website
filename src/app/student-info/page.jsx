"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SCHOOL_BANNER } from "@/lib/schoolBanner";

import { authClient } from "@/lib/auth-client";
import { isAdmin } from "@/lib/roles";
import StudentExcelTools from "@/components/StudentExcelTools";
import AuditHistoryModal from "@/components/AuditHistoryModal";
import { lastUpdatedText } from "@/lib/audit";
import { PageLoader, Spinner, ButtonSpinner } from "@/components/Loader";
import { mobileMatchesQuery } from "@/lib/mobile";
import { toastSuccess, toastError } from "@/lib/toast";
import {
  CLASS_OPTIONS,
  CLASSES,
  classIndex,
  GENDER_OPTIONS,
  SECTIONS,
  SECTION_NA,
  sectionDisplay,
  isPrePrimaryClass,
  STATUSES,
  STUDENT_ID_TOO_LONG_MESSAGE,
  apiFetch,
  canonicalStudentId,
  classDisplayLabel,
  classLabel,
  extractStudent,
  extractStudents,
  formatStudentId,
  isStudentIdTooLong,
  isValidStudentId,
  normalizeDigits,
  mobileError,
  normalizeMobile,
  sortStudents,
  statusLabel,
  normalizeStatus,
  isCurrentStatus,
  toBengaliDigits,
} from "./shared";
import { formatDobBn, toIsoDate } from "@/lib/bengaliDateWords";
import DateInput from "@/components/DateInput";
import VillageSelect from "@/components/VillageSelect";
import { sanitizeDigits } from "@/lib/marks";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";

const emptyForm = (year = DEFAULT_ACADEMIC_YEAR) => ({
  studentId: "",
  name: "",
  gender: "",
  fatherName: "",
  fatherMobile: "",
  motherName: "",
  motherMobile: "",
  village: "",
  photo: "",
  remarks: "",
  dateOfBirth: "",
  currentClass: "প্রথম",
  currentSection: "ক",
  currentRoll: "",
  status: "active",
  academicYear: toBengaliDigits(year),
  admissionYear: toBengaliDigits(year),
});

// ভর্তির শিক্ষাবর্ষের অপশন: আগের বছর থেকে আগামী কয়েক বছর পর্যন্ত,
// যাতে ডিসেম্বরে এন্ট্রি দিয়েও আগামী শিক্ষাবর্ষ বাছা যায়
const ADMISSION_YEARS = (() => {
  const start = Math.min(2026, DEFAULT_ACADEMIC_YEAR - 1);
  const end = Math.max(2030, DEFAULT_ACADEMIC_YEAR + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
})();

// ছবি ছোট করে (সর্বোচ্চ 400px, JPEG) base64 বানানো — সার্ভারে হালকা থাকে
function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 400 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("ছবি পড়া যায়নি"));
    };
    img.src = url;
  });
}

function StudentFields({
  form,
  setForm,
  idReadOnly = false,
  idInputRef = null,
  duplicate = null,
  idTooLong = false,
  autoId = false,
  onIdManualEdit = null,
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
          onChange={(e) => {
            onIdManualEdit?.();
            setForm({ ...form, studentId: e.target.value });
          }}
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
            {autoId
              ? "অটো আইডি বসানো হয়েছে (ভর্তির বছর + ক্রমিক)। চাইলে বদলে লেখা যাবে; ফাঁকা রাখলেও সংরক্ষণের সময় অটো আইডি তৈরি হবে।"
              : "বাংলা বা ইংরেজি সংখ্যায় লেখা যাবে; শর্টহ্যান্ড (যেমন: ২৬১) ও পুরনো হাইফেনসহ আইডিও চলবে।"}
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
          onChange={(e) =>
            setForm({
              ...form,
              currentClass: e.target.value,
              currentSection: isPrePrimaryClass(e.target.value)
                ? SECTION_NA
                : form.currentSection,
            })
          }
        >
          {CLASS_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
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
            inputMode="numeric"
            value={form.currentRoll}
            onChange={(e) =>
              setForm({ ...form, currentRoll: sanitizeDigits(e.target.value) })
            }
            placeholder="যেমন: ৫"
          />
        </div>
      </div>
      <div>
        <label className={labelCls}>লিঙ্গ</label>
        <select className={inputCls} value={form.gender} onChange={set("gender")}>
          <option value="">নির্বাচন করুন</option>
          {GENDER_OPTIONS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls}>বর্তমান অবস্থা</label>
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
          className={`${inputCls} ${mobileError(form.fatherMobile) ? "border-red-500 focus:border-red-500" : ""}`}
          value={form.fatherMobile}
          onChange={set("fatherMobile")}
          placeholder="যেমন: ০১৭১৬৬৫১৯৪৬"
          inputMode="tel"
          maxLength={15}
        />
        {mobileError(form.fatherMobile) && (
          <p className="mt-1 text-xs font-semibold text-red-600">{mobileError(form.fatherMobile)}</p>
        )}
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
          className={`${inputCls} ${mobileError(form.motherMobile) ? "border-red-500 focus:border-red-500" : ""}`}
          value={form.motherMobile}
          onChange={set("motherMobile")}
          placeholder="যেমন: ০১৮xxxxxxxx"
          inputMode="tel"
          maxLength={15}
        />
        {mobileError(form.motherMobile) && (
          <p className="mt-1 text-xs font-semibold text-red-600">{mobileError(form.motherMobile)}</p>
        )}
      </div>
      <VillageSelect
        label="গ্রাম"
        labelCls={labelCls}
        inputCls={inputCls}
        value={form.village}
        onChange={(v) => setForm({ ...form, village: v })}
      />
      <div className="sm:col-span-2">
        <label className={labelCls}>শিক্ষার্থীর ছবি</label>
        <div className="flex items-center gap-4">
          {form.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.photo}
              alt="শিক্ষার্থীর ছবি"
              className="h-20 w-20 rounded-xl border border-slate-300 object-cover dark:border-slate-600"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 text-3xl dark:border-slate-600" aria-hidden="true">
              👤
            </div>
          )}
          <div className="flex flex-col gap-2">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="text-sm"
              aria-label="ছবি বেছে নিন"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  const dataUrl = await compressPhoto(file);
                  setForm((prev) => ({ ...prev, photo: dataUrl }));
                } catch {
                  toastError("ছবিটি পড়া যায়নি, অন্য ছবি দিন।");
                }
              }}
            />
            {form.photo && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, photo: "" }))}
                className="self-start rounded-lg border border-red-300 px-3 py-1 text-sm font-bold text-red-700 hover:bg-red-50 dark:border-red-700 dark:text-red-300"
              >
                ছবি মুছুন
              </button>
            )}
          </div>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          ছবি নিজে নিজে ছোট হয়ে সংরক্ষিত হবে; এই ছবি প্রকাশ্যে দেখা যাবে না,
          শুধু লগইন অবস্থায় ও প্রিন্টে আসবে। Excel-এ ছবি থাকে না।
        </p>
      </div>
      {form.admissionYear !== undefined && !idReadOnly && (
        <div>
          <label className={labelCls}>
            ভর্তির শিক্ষাবর্ষ <span className="text-red-500">*</span>
          </label>
          <select
            className={inputCls}
            value={form.admissionYear}
            onChange={(e) =>
              setForm({
                ...form,
                admissionYear: e.target.value,
                academicYear: e.target.value,
              })
            }
          >
            {ADMISSION_YEARS.map((y) => (
              <option key={y} value={toBengaliDigits(y)}>
                {toBengaliDigits(y)}
                {y === DEFAULT_ACADEMIC_YEAR + 1
                  ? " (আগামী শিক্ষাবর্ষ)"
                  : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            এন্ট্রির তারিখ যাই হোক, যে শিক্ষাবর্ষে ভর্তি সেই বছর বাছুন
            (যেমন ডিসেম্বরে এন্ট্রি দিয়ে আগামী শিক্ষাবর্ষ)। আইডি হবে
            ভর্তির শিক্ষাবর্ষ + ক্রমিক; বছর বদলালে অটো আইডিও বদলে যাবে।
          </p>
        </div>
      )}
      <div>
        <label className={labelCls}>শিক্ষাবর্ষ</label>
        <input
          className={inputCls}
          value={form.academicYear}
          onChange={set("academicYear")}
          readOnly={form.admissionYear !== undefined && !idReadOnly}
          placeholder="যেমন: ২০২৬"
        />
        {form.admissionYear !== undefined && !idReadOnly && (
          <p className="mt-1 text-xs text-slate-500">
            ভর্তির শিক্ষাবর্ষ অনুযায়ী নিজে থেকে বসবে।
          </p>
        )}
      </div>
      <div>
        <label className={labelCls}>জন্ম তারিখ</label>
        <DateInput
          className={inputCls}
          value={form.dateOfBirth}
          onChange={set("dateOfBirth")}
        />
        <p className="mt-1 text-xs text-slate-500">
          সনদপত্রে কথায়সহ আসবে; এই তথ্য প্রকাশ্যে দেখা যাবে না।
        </p>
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
  // "" পাঠালে ছবি মুছে যাবে; ছবি থাকলে data URI যাবে
  photo: form.photo || "",
  remarks: form.remarks.trim() || undefined,
  dateOfBirth: toIsoDate(form.dateOfBirth) || undefined,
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
  admissionYear:
    form.admissionYear === undefined ||
    normalizeDigits(form.admissionYear) === ""
      ? undefined
      : Number(normalizeDigits(form.admissionYear)),
});


// ID and name columns stay frozen while scrolling sideways.
const TABLE_HEADERS = [
  "শিক্ষার্থীর আইডি",
  "নাম",
  "শ্রেণি",
  "রোল",
  "শাখা",
  "পিতার নাম",
  "মোবাইল",
  "মাতার নাম",
  "মোবাইল",
  "গ্রাম",
  "ছবি",
];

function MobileLink({ value }) {
  const digits = normalizeMobile(value || "");
  if (!digits) return "—";
  const tel = digits.startsWith("+")
    ? digits
    : digits.startsWith("880")
      ? `+${digits}`
      : `+88${digits}`;
  return (
    <a
      href={`tel:${tel}`}
      className="font-semibold text-green-700 underline-offset-2 hover:underline dark:text-green-400"
      title="কল করুন"
    >
      📞 {toBengaliDigits(digits)}
    </a>
  );
}

const studentYear = (s) => Number(s.academicYear ?? s.year ?? 2026);

export default function StudentInfoPage() {
  const currentYear = useCurrentAcademicYear();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [students, setStudents] = useState([]);
  const [yearStudents, setYearStudents] = useState(null);
  const [historyMeta, setHistoryMeta] = useState(null);
  const effectiveYearRef = useRef(String(DEFAULT_ACADEMIC_YEAR));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [pageSize, setPageSize] = useState("20");
  const [page, setPage] = useState(1);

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
  const [promotionEnabled, setPromotionEnabled] = useState(false);
  useEffect(() => {
    fetch("/api/promotion-settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPromotionEnabled(d?.enabled === true))
      .catch(() => {});
  }, []);
  const [promoting, setPromoting] = useState(null);
  const [promoteForm, setPromoteForm] = useState(null);
  const [promoteError, setPromoteError] = useState("");
  const [photoView, setPhotoView] = useState(null);
  const [showAudit, setShowAudit] = useState(false);
  const studentsRef = useRef([]);
  studentsRef.current = students;
  const addIdInputRef = useRef(null);
  const addIdManualRef = useRef(false);
  const [addAutoId, setAddAutoId] = useState(false);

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
      try {
        const hist = await apiFetch(`/year-history?year=${effectiveYearRef.current}`);
        if (hist.ok) {
          setYearStudents(sortStudents(extractStudents(hist.data)));
          setHistoryMeta(hist.data);
        } else {
          setYearStudents(null);
          setHistoryMeta(null);
        }
      } catch {
        setYearStudents(null);
        setHistoryMeta(null);
      }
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

  // নতুন শিক্ষার্থীর অটো আইডি: ভর্তির বছর অনুযায়ী পরের ক্রমিক বসিয়ে দেওয়া
  // (হাতে বদলালে আর নিজে থেকে বদলাবে না)
  useEffect(() => {
    if (!showAdd || addIdManualRef.current) return undefined;
    const year = Number(normalizeDigits(addForm.admissionYear || ""));
    if (!year || year < 2015 || year > 2099) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { ok, data } = await apiFetch(`/next-id?year=${year}`);
        if (!cancelled && ok && data?.studentId && !addIdManualRef.current) {
          setAddForm((prev) => ({
            ...prev,
            studentId: toBengaliDigits(data.studentId),
          }));
          setAddAutoId(true);
        }
      } catch {
        // অটো আইডি না এলেও সংরক্ষণের সময় সার্ভার বসিয়ে দেবে
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showAdd, addForm.admissionYear]);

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

  const years = useMemo(() => {
    const present = students.map(studentYear).filter(Boolean);
    const start = Math.min(2026, ...(present.length ? present : [2026]));
    const end = Math.max(2030, currentYear + 2, ...present);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [students, currentYear]);
  // ডিফল্ট শিক্ষাবর্ষ = Admin-এর সেট করা বর্তমান শিক্ষাবর্ষ (২০২৬);
  // নতুন ভর্তির শিক্ষার্থী থাকলেও প্রমোশনের আগে তালিকা বদলাবে না
  const effectiveYear = filterYear || String(currentYear);
  effectiveYearRef.current = effectiveYear;
  const isHistoricalYear = Number(effectiveYear) !== Number(currentYear);
  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveYear]);

  const filtered = useMemo(() => {
    const query = search.trim();
    const queryId = canonicalStudentId(query);
    const queryDigits = normalizeDigits(query).replace(/[-–—\s]/g, "");
    return (yearStudents ?? students).filter((s) => {
      if (filterClass && classLabel(s.currentClass) !== filterClass)
        return false;
      if (filterSection && s.currentSection !== filterSection) return false;
      if (filterStatus && normalizeStatus(s.status) !== filterStatus) return false;
      if (!filterStatus && !isCurrentStatus(normalizeStatus(s.status))) return false;
      if (studentYear(s) !== Number(effectiveYear)) return false;
      if (!query) return true;
      if (String(s.name || "").includes(query)) return true;
      if (mobileMatchesQuery(s.fatherMobile, query) || mobileMatchesQuery(s.motherMobile, query)) return true;
      if (canonicalStudentId(s.studentId) === queryId) return true;
      const idDigits = normalizeDigits(s.studentId).replace(/[-–—\s]/g, "");
      return queryDigits !== "" && idDigits.includes(queryDigits);
    });
  }, [students, yearStudents, search, filterClass, filterSection, filterStatus, effectiveYear]);

  const totalPages =
    pageSize === "all"
      ? 1
      : Math.max(1, Math.ceil(filtered.length / Number(pageSize)));
  const safePage = Math.min(page, totalPages);
  const paged =
    pageSize === "all"
      ? filtered
      : filtered.slice(
          (safePage - 1) * Number(pageSize),
          safePage * Number(pageSize)
        );

  useEffect(() => {
    setPage(1);
  }, [search, filterClass, filterSection, filterStatus, filterYear, pageSize]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setAddError("");
    if (addForm.studentId.trim() && !isValidStudentId(addForm.studentId)) {
      setAddError("সঠিক আইডি দিন (যেমন: ২০২৬০০০১), অথবা ফাঁকা রাখুন অটো আইডির জন্য।");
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
    if (addForm.dateOfBirth && !toIsoDate(addForm.dateOfBirth)) {
      toastError("জন্ম তারিখ সঠিকভাবে লিখুন (যেমন: ১২-০৬-২০১৬)");
      return;
    }
    const addMobileErr = mobileError(addForm.fatherMobile) || mobileError(addForm.motherMobile);
    if (addMobileErr) {
      setAddError(addMobileErr);
      toastError(addMobileErr);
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
        toastError(data?.message || "শিক্ষার্থী যোগ করা যায়নি।");
        return;
      }
      const assignedId = data?.student?.studentId;
      toastSuccess(
        assignedId
          ? `“${addForm.name.trim()}”-এর তথ্য যোগ করা হয়েছে। আইডি: ${toBengaliDigits(assignedId)}`
          : `“${addForm.name.trim()}”-এর তথ্য যোগ করা হয়েছে।`
      );
      addIdManualRef.current = false;
      setAddAutoId(false);
      setAddForm(emptyForm(currentYear));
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
      photo: student.photo || "",
      remarks: student.remarks || "",
      dateOfBirth: toIsoDate(student.dateOfBirth),
      currentClass: classLabel(student.currentClass) || "প্রথম",
      currentSection: student.currentSection || SECTION_NA,
      currentRoll:
        student.currentRoll == null
          ? ""
          : toBengaliDigits(student.currentRoll),
      status: normalizeStatus(student.status),
      academicYear:
        student.academicYear ?? student.year
          ? toBengaliDigits(student.academicYear ?? student.year)
          : toBengaliDigits(currentYear),
    });
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setEditError("");
    if (!editForm.name.trim()) {
      setEditError("শিক্ষার্থীর নাম দিন।");
      return;
    }
    if (editForm.dateOfBirth && !toIsoDate(editForm.dateOfBirth)) {
      toastError("জন্ম তারিখ সঠিকভাবে লিখুন (যেমন: ১২-০৬-২০১৬)");
      return;
    }
    const editMobileErr = mobileError(editForm.fatherMobile) || mobileError(editForm.motherMobile);
    if (editMobileErr) {
      setEditError(editMobileErr);
      toastError(editMobileErr);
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
        toastError(data?.message || "তথ্য হালনাগাদ করা যায়নি।");
        return;
      }
      toastSuccess(`“${editForm.name.trim()}”-এর তথ্য হালনাগাদ করা হয়েছে।`);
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
        toastError(data?.message || "তথ্য মুছে ফেলা যায়নি।");
        return;
      }
      toastSuccess(`“${deleting.name}”-এর তথ্য মুছে ফেলা হয়েছে।`);
      setDeleting(null);
      await load();
    } catch {
      toastError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  };

  if (isPending || (user && loading && students.length === 0 && !loadError)) {
    return <PageLoader title="শিক্ষার্থীর তথ্য লোড হচ্ছে…" />;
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


  const openPromote = (student) => {
    const idx = classIndex(student.currentClass);
    const isLast = idx >= CLASSES.length - 1;
    const newClass = isLast
      ? classLabel(student.currentClass)
      : CLASSES[Math.max(idx, 0) + 1];
    const newYear = (Number(student.academicYear) || currentYear) + 1;
    const section = student.currentSection || SECTION_NA;
    const taken = students
      .filter(
        (x) =>
          x.studentId !== student.studentId &&
          Number(x.academicYear) === newYear &&
          classLabel(x.currentClass) === newClass &&
          x.currentSection === section &&
          isCurrentStatus(x.status)
      )
      .map((x) => Number(x.currentRoll) || 0);
    setPromoting(student);
    setPromoteError("");
    setPromoteForm({
      newClass,
      newSection: section,
      newRoll: isLast ? "" : toBengaliDigits(Math.max(0, ...taken) + 1),
      newYear: toBengaliDigits(newYear),
      status: isLast ? "completed" : "promoted",
    });
  };

  const promoteDuplicate =
    promoting && promoteForm && isCurrentStatus(promoteForm.status)
      ? students.find(
          (x) =>
            x.studentId !== promoting.studentId &&
            Number(x.academicYear) ===
              Number(normalizeDigits(promoteForm.newYear)) &&
            classLabel(x.currentClass) === promoteForm.newClass &&
            x.currentSection === promoteForm.newSection &&
            Number(x.currentRoll) ===
              Number(normalizeDigits(promoteForm.newRoll)) &&
            isCurrentStatus(x.status)
        )
      : null;

  const handlePromote = async (e) => {
    e.preventDefault();
    if (!promoting || !promoteForm) return;
    const year = Number(normalizeDigits(promoteForm.newYear));
    if (!/^\d{4}$/.test(String(year))) {
      setPromoteError("শিক্ষাবর্ষ ঠিকমতো দিন (যেমন ২০২৭)।");
      return;
    }
    if (
      isCurrentStatus(promoteForm.status) &&
      normalizeDigits(promoteForm.newRoll) === ""
    ) {
      setPromoteError("নতুন রোল দিন।");
      return;
    }
    if (promoteDuplicate) {
      setPromoteError(
        `এই শ্রেণি-শাখায় এই রোল ${promoteDuplicate.name}-এর জন্য ব্যবহৃত হয়েছে, অন্য রোল দিন।`
      );
      return;
    }
    setSaving(true);
    setPromoteError("");
    try {
      const { ok, data } = await apiFetch("/promote", {
        method: "POST",
        body: JSON.stringify({
          fromYear: Number(promoting.academicYear) || year - 1,
          toYear: year,
          mode: "single",
          scope: promoting.name,
          changes: [
            {
              studentId: promoting.studentId,
              currentClass: promoteForm.newClass,
              currentSection: promoteForm.newSection,
              currentRoll:
                normalizeDigits(promoteForm.newRoll) === ""
                  ? null
                  : Number(normalizeDigits(promoteForm.newRoll)),
              status: promoteForm.status,
            },
          ],
        }),
      });
      if (!ok) {
        setPromoteError(data?.message || "প্রমোশন দেওয়া যায়নি।");
        toastError(data?.message || "প্রমোশন দেওয়া যায়নি।");
        return;
      }
      toastSuccess(`${promoting.name}-এর প্রমোশন সম্পন্ন হয়েছে।`);
      setPromoting(null);
      setPromoteForm(null);
      await load();
    } catch {
      setPromoteError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <main className="mx-auto max-w-[1400px] px-4 py-8 print:hidden md:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">
            শিক্ষার্থীর তথ্য
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            শিক্ষাবর্ষ {toBengaliDigits(effectiveYear)}:{" "}
            {toBengaliDigits(filtered.length)} জন শিক্ষার্থী
            {isHistoricalYear && " (ঐ শিক্ষাবর্ষের তালিকা)"}
            {historyMeta?.reconstructedCount > 0 &&
              ` — ${toBengaliDigits(historyMeta.reconstructedCount)} জনের তথ্য আগের রেকর্ড থেকে পুনর্গঠিত`}
          </p>
        </div>
        <div className="flex gap-2">
          {isAdmin(user) && (
          <button onClick={() => setShowAudit(true)} className="rounded-xl border border-green-700 px-4 py-2.5 font-bold text-green-700 hover:bg-green-50 dark:text-green-400">🕘 হালনাগাদের ইতিহাস</button>
          )}
          {isAdmin(user) && (
          <Link
            href="/student-info/promotion"
            className="rounded-xl border border-green-700 px-4 py-2.5 font-bold text-green-700 hover:bg-green-50 dark:text-green-400"
          >
            {promotionEnabled ? "শ্রেণি প্রমোশন" : "🔒 শ্রেণি প্রমোশন"}
          </Link>
          )}
          <button
            onClick={() => {
              if (!showAdd) {
                addIdManualRef.current = false;
                setAddAutoId(false);
                setAddForm(emptyForm(currentYear));
              }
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
          className="relative mb-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={() => setShowAdd(false)}
            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            ✕
          </button>
          <h2 className="mb-4 text-lg font-bold">নতুন শিক্ষার্থী যোগ করুন</h2>
          <StudentFields
            form={addForm}
            setForm={setAddForm}
            idInputRef={addIdInputRef}
            duplicate={duplicate}
            idTooLong={addIdTooLong}
            autoId={addAutoId}
            onIdManualEdit={() => {
              addIdManualRef.current = true;
              setAddAutoId(false);
            }}
          />
          {checkingId && (
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Spinner className="h-4 w-4" /> আইডি যাচাই হচ্ছে…</p>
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
              {saving ? <ButtonSpinner label="সংরক্ষণ হচ্ছে…" /> : "সংরক্ষণ করুন"}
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
        exportStudents={filtered}
        onImported={load}
        setNotice={setNotice}
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <input
          className={inputCls}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="নাম, আইডি বা অভিভাবকের মোবাইল দিয়ে খুঁজুন"
        />
        <select
          className={inputCls}
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
        >
          <option value="">সব শ্রেণি</option>
          {CLASS_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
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
        <select className={inputCls} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">সব অবস্থা</option>
          {STATUSES.map((st) => (<option key={st.value} value={st.value}>{st.label}</option>))}
        </select>
        <label className="block">
          <span className={labelCls}>শিক্ষাবর্ষ</span>
          <select
            className={inputCls}
            value={effectiveYear}
            onChange={(e) => setFilterYear(e.target.value)}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {toBengaliDigits(y)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>প্রতি পৃষ্ঠায়</span>
          <select
            className={inputCls}
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value)}
          >
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {toBengaliDigits(n)}
              </option>
            ))}
            <option value="all">সব</option>
          </select>
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full rounded-xl border border-green-700 px-4 py-2 font-bold text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20"
          >
            🖨️ প্রিন্ট করুন
          </button>
        </div>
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
          {toBengaliDigits(effectiveYear)} শিক্ষাবর্ষে খোঁজার শর্তে কোনো
          শিক্ষার্থী পাওয়া যায়নি।
        </p>
      ) : (
        <>
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <table className="w-full min-w-[1420px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                {TABLE_HEADERS.map((h, i) => (
                  <th
                    key={`${h}-${i}`}
                    className={
                      i === 0
                        ? "sticky left-0 z-30 w-[132px] min-w-[132px] whitespace-nowrap bg-slate-50 px-3 py-3 font-bold dark:bg-slate-800"
                        : i === 1
                          ? "sticky left-[132px] z-30 w-[190px] min-w-[190px] whitespace-nowrap bg-slate-50 px-3 py-3 font-bold shadow-[8px_0_12px_-8px_rgba(0,0,0,0.25)] dark:bg-slate-800"
                          : "whitespace-nowrap px-3 py-3 font-bold"
                    }
                  >
                    {h}
                  </th>
                ))}
                <th className="sticky right-0 whitespace-nowrap bg-slate-50 px-3 py-3 font-bold shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.25)] dark:bg-slate-800">
                  কাজ
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.map((s) => (
                <tr
                  key={s.studentId}
                  className="group border-b border-slate-100 last:border-0 hover:bg-green-50/50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                >
                  <td className="sticky left-0 z-20 w-[132px] min-w-[132px] whitespace-nowrap bg-white px-3 py-3 font-semibold group-hover:bg-green-50 dark:bg-slate-900 dark:group-hover:bg-slate-800">
                    {formatStudentId(s.studentId)}
                  </td>
                  <td className="sticky left-[132px] z-20 w-[190px] min-w-[190px] whitespace-nowrap bg-white px-3 py-3 font-medium shadow-[8px_0_12px_-8px_rgba(0,0,0,0.25)] group-hover:bg-green-50 dark:bg-slate-900 dark:group-hover:bg-slate-800">{s.name}{s.historyReconstructed && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800" title="আগের রেকর্ড থেকে পুনর্গঠিত">পুনর্গঠিত</span>}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {classDisplayLabel(s.currentClass)}
                  </td>
                  <td className="px-3 py-3">
                    {s.currentRoll == null
                      ? "—"
                      : toBengaliDigits(s.currentRoll)}
                  </td>
                  <td className="px-3 py-3">{sectionDisplay(s.currentSection)}</td>
                  <td className="min-w-[180px] whitespace-nowrap px-3 py-3">{s.fatherName || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <MobileLink value={s.fatherMobile} />
                  </td>
                  <td className="min-w-[180px] whitespace-nowrap px-3 py-3">{s.motherName || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <MobileLink value={s.motherMobile} />
                  </td>
                  <td className="px-3 py-3">{s.village || "—"}</td>
                  <td className="px-3 py-2">
                    {s.photo ? (
                      <button
                        type="button"
                        onClick={() => setPhotoView(s)}
                        aria-label={`${s.name}-এর ছবি বড় করে দেখুন`}
                        className="block"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={s.photo}
                          alt={`${s.name}-এর ছবি`}
                          className="h-12 w-12 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                        />
                      </button>
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xl dark:border-slate-600" aria-hidden="true">
                        👤
                      </span>
                    )}
                  </td>
                  <td className="sticky right-0 whitespace-nowrap bg-white px-3 py-3 shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.25)] dark:bg-slate-900">
                    <div className="flex gap-2">
                      {isHistoricalYear ? (
                        <span className="px-2 py-1.5 text-sm font-semibold text-slate-500">ইতিহাস</span>
                      ) : (<>
                      <button
                        onClick={() => openEdit(s)}
                        className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-blue-800"
                      >
                        সম্পাদনা
                      </button>
                      {isAdmin(user) && (
                      <button
                        onClick={() => promotionEnabled ? openPromote(s) : toastError("🔒 প্রমোশন বার্ষিক পরীক্ষার পর চালু হবে")}
                        title={promotionEnabled ? "প্রমোশন দিন" : "প্রমোশন বার্ষিক পরীক্ষার পর চালু হবে"}
                        className={`rounded-lg px-3 py-1.5 text-sm font-bold text-white ${promotionEnabled ? "bg-green-700 hover:bg-green-800" : "cursor-not-allowed bg-slate-400"}`}
                      >
                        {promotionEnabled ? "শ্রেণি প্রমোশন" : "🔒 শ্রেণি প্রমোশন"}
                      </button>
                      )}
                      {isAdmin(user) && (
                      <button
                        onClick={() => setDeleting(s)}
                        className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-red-800"
                      >
                        মুছুন
                      </button>
                      )}
                      </>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            মোট {toBengaliDigits(filtered.length)} জনের মধ্যে{" "}
            {toBengaliDigits(paged.length)} জন দেখানো হচ্ছে
            {pageSize !== "all" &&
              ` — পৃষ্ঠা ${toBengaliDigits(safePage)} / ${toBengaliDigits(totalPages)}`}
          </p>
          {totalPages > 1 && (
            <nav
              className="flex flex-wrap items-center gap-1.5"
              aria-label="পেজিনেশন"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-bold disabled:opacity-40 dark:border-slate-600"
              >
                ← আগের
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (n) =>
                    n === 1 ||
                    n === totalPages ||
                    Math.abs(n - safePage) <= 2
                )
                .map((n, i, arr) => (
                  <span key={n} className="flex items-center gap-1.5">
                    {i > 0 && arr[i - 1] < n - 1 && (
                      <span className="px-1 text-slate-400">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(n)}
                      aria-current={n === safePage ? "page" : undefined}
                      className={
                        n === safePage
                          ? "rounded-lg bg-green-700 px-3 py-1.5 font-bold text-white"
                          : "rounded-lg border border-slate-300 px-3 py-1.5 font-bold hover:bg-green-50 dark:border-slate-600 dark:hover:bg-slate-800"
                      }
                    >
                      {toBengaliDigits(n)}
                    </button>
                  </span>
                ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-bold disabled:opacity-40 dark:border-slate-600"
              >
                পরের →
              </button>
            </nav>
          )}
        </div>
        </>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={handleEdit}
            className="relative my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setEditing(null)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ✕
            </button>
            <h2 className="mb-1 pr-10 text-lg font-bold">
              তথ্য সম্পাদনা: {editing.name}
            </h2>
            <p className="mb-4 text-sm text-slate-500">{lastUpdatedText(editing) || "শেষ হালনাগাদের তথ্য এখনো নেই (এখন থেকে প্রতিটি হালনাগাদে নাম, তারিখ ও সময় থাকবে)।"}</p>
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
                {saving ? <ButtonSpinner label="সংরক্ষণ হচ্ছে…" /> : "সংরক্ষণ করুন"}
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

      {showAudit && <AuditHistoryModal onClose={() => setShowAudit(false)} />}

      {photoView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPhotoView(null)}
        >
          <div className="relative max-w-sm rounded-3xl bg-white p-4 shadow-xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setPhotoView(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-xl font-bold text-slate-600 shadow hover:bg-white"
            >
              ✕
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoView.photo}
              alt={`${photoView.name}-এর ছবি`}
              className="max-h-[70vh] w-full rounded-2xl object-contain"
            />
            <p className="mt-3 text-center font-bold">
              {photoView.name} (আইডি: {formatStudentId(photoView.studentId)})
            </p>
          </div>
        </div>
      )}

      
      {promoting && promoteForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handlePromote} className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <button type="button" aria-label="বন্ধ করুন" onClick={() => setPromoting(null)} className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
            <h2 className="mb-1 pr-10 text-lg font-bold">প্রমোশন: {promoting.name}</h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              বর্তমান: {classDisplayLabel(promoting.currentClass)}, শাখা {sectionDisplay(promoting.currentSection)}, রোল {promoting.currentRoll == null ? "—" : toBengaliDigits(promoting.currentRoll)}, শিক্ষাবর্ষ {toBengaliDigits(promoting.academicYear || "—")}
            </p>
            <div className="space-y-3">
              <div>
                <label className={labelCls}>নতুন শ্রেণি <span className="text-red-500">*</span></label>
                <select className={inputCls} value={promoteForm.newClass} onChange={(e) => { const nc = e.target.value; const oi = classIndex(promoting.currentClass); const ni = classIndex(nc); setPromoteForm({ ...promoteForm, newClass: nc, status: ni > oi ? "promoted" : ni === oi ? "repeat" : promoteForm.status }); }}>
                  {CLASS_OPTIONS.map((c) => (<option key={c.value} value={c.value}>{c.label}{c.value === classLabel(promoting.currentClass) ? " (একই শ্রেণি)" : ""}</option>))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>নতুন শাখা</label>
                  <select className={inputCls} value={promoteForm.newSection} onChange={(e) => setPromoteForm({ ...promoteForm, newSection: e.target.value })}>
                    {SECTIONS.map((sec) => (<option key={sec} value={sec}>{sec}</option>))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>নতুন রোল {isCurrentStatus(promoteForm.status) && <span className="text-red-500">*</span>}</label>
                  <input className={inputCls} value={promoteForm.newRoll} inputMode="numeric" onChange={(e) => setPromoteForm({ ...promoteForm, newRoll: sanitizeDigits(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>শিক্ষাবর্ষ <span className="text-red-500">*</span></label>
                  <input className={inputCls} value={promoteForm.newYear} inputMode="numeric" onChange={(e) => setPromoteForm({ ...promoteForm, newYear: sanitizeDigits(e.target.value) })} />
                </div>
                <div>
                  <label className={labelCls}>বর্তমান অবস্থা</label>
                  <select className={inputCls} value={promoteForm.status} onChange={(e) => setPromoteForm({ ...promoteForm, status: e.target.value })}>
                    {STATUSES.map((st) => (<option key={st.value} value={st.value}>{st.label}</option>))}
                  </select>
                </div>
              </div>
            </div>
            {promoteDuplicate && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
                এই রোল {promoteDuplicate.name}-এর জন্য ব্যবহৃত হয়েছে, অন্য রোল দিন।
              </p>
            )}
            {promoteError && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">{promoteError}</p>
            )}
            <p className="mt-3 text-sm text-slate-500">প্রমোশনের পরেও সম্পাদনা করে শ্রেণি/শাখা/রোল/শিক্ষাবর্ষ/বর্তমান অবস্থা বদলানো যাবে; শেষ ব্যাচ প্রমোশন পেজ থেকে বাতিলও করা যাবে।</p>
            <div className="mt-5 flex gap-2">
              <button type="submit" disabled={saving || !!promoteDuplicate} className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800 disabled:opacity-50">
                {saving ? <ButtonSpinner label="প্রমোশন হচ্ছে…" /> : "প্রমোশন দিন"}
              </button>
              <button type="button" onClick={() => setPromoting(null)} className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600">বাতিল</button>
            </div>
          </form>
        </div>
      )}

{deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setDeleting(null)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ✕
            </button>
            <h2 className="mb-3 pr-10 text-lg font-bold">তথ্য মুছে ফেলবেন?</h2>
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
                {saving ? <ButtonSpinner label="মোছা হচ্ছে…" /> : "হ্যাঁ, মুছুন"}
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

    {/* প্রিন্টের জন্য: বর্তমান ফিল্টারের সব শিক্ষার্থী */}
    <section className="student-info-print hidden bg-white px-[10mm] py-[8mm] text-black print:block">
      <style>{`@media print { @page { size: A4 landscape; margin: 0; } html, body { background: #fff !important; } body * { visibility: hidden; } .student-info-print, .student-info-print * { visibility: visible; } .student-info-print { position: absolute; left: 0; top: 0; width: 100%; } thead { display: table-header-group; } tr { page-break-inside: avoid; } }`}</style>
      {/* হেডার: মাঝে লোগো, বিদ্যালয়ের নাম ও ঠিকানা */}
      <div className="mb-3 border-b-2 border-[#1a7a4a] pb-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SCHOOL_BANNER} alt="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" className="mx-auto w-full max-w-[900px] object-contain bg-white [print-color-adjust:exact]" />
      </div>
      <h2 className="mb-3 text-center text-lg font-bold">
        শিক্ষার্থীদের তথ্য — শিক্ষাবর্ষ {toBengaliDigits(effectiveYear)}
        {filterClass && `, ${classDisplayLabel(filterClass)}`}
        {filterSection && `, শাখা ${sectionDisplay(filterSection)}`} (মোট{" "}
        {toBengaliDigits(filtered.length)} জন)
      </h2>
      <table className="w-full table-fixed border-collapse text-[10.5px]">
        <colgroup>
          <col style={{ width: "10%" }} />
          <col style={{ width: "13.5%" }} />
          <col style={{ width: "8.5%" }} />
          <col style={{ width: "4%" }} />
          <col style={{ width: "4%" }} />
          <col style={{ width: "14.5%" }} />
          <col style={{ width: "9.5%" }} />
          <col style={{ width: "14.5%" }} />
          <col style={{ width: "9.5%" }} />
          <col style={{ width: "6%" }} />
          <col style={{ width: "6%" }} />
        </colgroup>
        <thead>
          <tr>
            {TABLE_HEADERS.map((h, i) => (
              <th
                key={`${h}-${i}`}
                className="whitespace-nowrap border border-slate-400 px-1 py-1 text-left font-bold"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((s) => (
            <tr key={s.studentId}>
              <td className="whitespace-nowrap border border-slate-300 px-1 py-1">
                {formatStudentId(s.studentId)}
              </td>
              <td className="whitespace-nowrap border border-slate-300 px-1 py-1">{s.name}</td>
              <td className="border border-slate-300 px-1 py-1">
                {classDisplayLabel(s.currentClass)}
              </td>
              <td className="border border-slate-300 px-1 py-1">
                {s.currentRoll == null ? "—" : toBengaliDigits(s.currentRoll)}
              </td>
              <td className="border border-slate-300 px-1 py-1">
                {sectionDisplay(s.currentSection)}
              </td>
              <td className="whitespace-nowrap border border-slate-300 px-1 py-1">
                {s.fatherName || "—"}
              </td>
              <td className="whitespace-nowrap border border-slate-300 px-1 py-1">
                {s.fatherMobile ? toBengaliDigits(normalizeMobile(s.fatherMobile)) : "—"}
              </td>
              <td className="whitespace-nowrap border border-slate-300 px-1 py-1">
                {s.motherName || "—"}
              </td>
              <td className="whitespace-nowrap border border-slate-300 px-1 py-1">
                {s.motherMobile ? toBengaliDigits(normalizeMobile(s.motherMobile)) : "—"}
              </td>
              <td className="border border-slate-300 px-1 py-1">
                {s.village || "—"}
              </td>
              <td className="border border-slate-300 px-1 py-1 text-center">
                {s.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.photo}
                    alt={`${s.name}-এর ছবি`}
                    className="mx-auto h-11 w-11 object-cover"
                    style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
                  />
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    </>
  );
}
