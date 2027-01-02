
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Button,
  Input,
  Label,
  Modal,
  Surface,
  TextField,
} from "@heroui/react";

import {
  STUDENT_ID_TOO_LONG_MESSAGE,
  canonicalStudentId,
  formatStudentId,
  isStudentIdTooLong,
  isValidStudentId,
  normalizeDigits,
  toBengaliDigits,
} from "@/lib/studentId";
import {
  CLASS_OPTIONS,
  classLabel,
  isPrePrimaryClass,
  normalizeGender,
} from "@/lib/classes";
import { Spinner, ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { mobileMatchesQuery } from "@/lib/mobile";
import { sanitizeDigits, sanitizeMark, isFailMark } from "@/lib/marks";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";

// ======================================
// SUBJECT CONFIGURATION
// ======================================

const subjectGroups = {
  lower: [
    { name: "bangla", label: "বাংলা" },
    { name: "english", label: "ইংরেজি" },
    { name: "math", label: "গণিত" },
    { name: "environment", label: "পরিবেশ পরিচিতি" },
    { name: "religion", label: "ধর্ম" },
    { name: "others", label: "অন্যান্য" },
  ],

  upper: [
    { name: "bangla", label: "বাংলা" },
    { name: "english", label: "ইংরেজি" },
    { name: "math", label: "গণিত" },
    { name: "science", label: "বিজ্ঞান" },
    { name: "bawobi", label: "বাংলাদেশ ও বিশ্বপরিচয়" },
    { name: "religion", label: "ধর্ম" },
    { name: "others", label: "অন্যান্য" },
  ],
};

// ======================================
// GET SUBJECTS
// ======================================

const getSubjects = (className) => {
  if (isPrePrimaryClass(className) || ["প্রথম", "দ্বিতীয়"].includes(className)) {
    return subjectGroups.lower;
  }

  return subjectGroups.upper;
};

// ======================================
// EMPTY SUBJECTS
// ======================================

const emptySubjects = {
  bangla: "",
  english: "",
  math: "",
  environment: "",
  science: "",
  bawobi: "",
  religion: "",
  others: "",
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://goyhatta-gps-server.onrender.com";

const normalizeName = (value) =>
  String(value || "").trim().replace(/\s+/g, " ");

// ======================================
// MAIN COMPONENT
// ======================================

const AddResultModal = ({ addResultAction }) => {
  const currentYear = useCurrentAcademicYear();
  const router = useRouter();

  const [selectedClass, setSelectedClass] =
    useState("প্রথম");

  const [studentId, setStudentId] =
    useState("");
  const [mobileQuery, setMobileQuery] = useState("");
  const [mobileMatches, setMobileMatches] = useState([]);
  const [mobileSearching, setMobileSearching] = useState(false);
  const searchByMobile = async () => {
    const q = mobileQuery.trim();
    if (!q) return;
    setMobileSearching(true);
    try {
      const res = await fetch("/api/student-info", { cache: "no-store" });
      const data = res.ok ? await res.json().catch(() => null) : null;
      const list = Array.isArray(data) ? data : data?.students || data?.data || [];
      setMobileMatches(
        list
          .filter(
            (s) =>
              mobileMatchesQuery(s.fatherMobile, q) ||
              mobileMatchesQuery(s.motherMobile, q)
          )
          .slice(0, 10)
      );
    } catch {
      setMobileMatches([]);
    } finally {
      setMobileSearching(false);
    }
  };

  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [gender, setGender] = useState("");
  const [section, setSection] = useState("ক");

  // আইডি যাচাই: idle | checking | found | not-found | error
  const [lookupStatus, setLookupStatus] = useState("idle");
  const [existingStudent, setExistingStudent] = useState(null);
  const [formError, setFormError] = useState("");
  const nameRef = useRef("");
  nameRef.current = name;
  const studentIdWrapRef = useRef(null);

  const [subjects, setSubjects] =
    useState({ ...emptySubjects });

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const currentSubjects = getSubjects(selectedClass);

  const hasIdConflict =
    lookupStatus === "found" &&
    existingStudent &&
    normalizeName(name) !== "" &&
    normalizeName(name) !== normalizeName(existingStudent.name);

  // ডুপ্লিকেট আইডি হলে কার্সর আইডির ঘরেই আটকে থাকবে:
  // অন্য ঘরে (input/select/textarea) যেতে চাইলে ফোকাস আইডির ঘরে ফিরে আসবে।
  // আইডির ঘর নিজে সম্পাদনা/মুছে ফেলা যাবে, বাতিল বোতামেও বাধা নেই।
  const idTooLong = isStudentIdTooLong(studentId);
  const idLocked = hasIdConflict || idTooLong;
  const hasIdConflictRef = useRef(false);
  hasIdConflictRef.current = idLocked;

  const focusStudentId = () => {
    studentIdWrapRef.current?.querySelector("input")?.focus();
  };

  useEffect(() => {
    if (!idLocked) return;
    const active = document.activeElement;
    const idInput = studentIdWrapRef.current?.querySelector("input");
    if (
      active &&
      active !== idInput &&
      ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName)
    ) {
      focusStudentId();
    }
  }, [idLocked]);

  const handleStudentIdBlur = () => {
    if (hasIdConflictRef.current) {
      // blur সম্পন্ন হওয়ার পর ফোকাস ফিরিয়ে আনা
      setTimeout(focusStudentId, 0);
    }
  };

  const handleStudentIdKeyDown = (e) => {
    if (
      hasIdConflictRef.current &&
      (e.key === "Tab" || e.key === "Enter")
    ) {
      e.preventDefault();
      focusStudentId();
    }
  };

  // ======================================
  // STUDENT ID LOOKUP (debounced)
  // ======================================

  useEffect(() => {
    const normalizedId = canonicalStudentId(studentId);

    if (!isValidStudentId(studentId)) {
      setLookupStatus("idle");
      setExistingStudent(null);
      return undefined;
    }

    setLookupStatus("checking");
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        // student-info-তে শ্রেণি/শাখা/রোল/লিঙ্গসহ সব থাকে; না পেলে registry
        let res = await fetch(
          `${API_URL}/student-info/${encodeURIComponent(normalizedId)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (res.status === 404) {
          res = await fetch(
            `${API_URL}/students/${encodeURIComponent(normalizedId)}`,
            { signal: controller.signal, cache: "no-store" }
          );
        }

        if (res.status === 404) {
          setExistingStudent(null);
          setLookupStatus("not-found");
          return;
        }

        if (!res.ok) throw new Error("lookup failed");

        const data = await res.json();
        const student = data?.student || data;

        if (!student?.name) throw new Error("lookup failed");

        setExistingStudent(student);
        setLookupStatus("found");

        // আইডি দিলেই নিবন্ধিত তথ্য (লিঙ্গসহ) বসে যাবে —
        // নাম আগে লেখা থাকলেও, নাম মিললে বা ঘর খালি থাকলে
        const typedName = normalizeName(nameRef.current);
        if (typedName === "" || typedName === normalizeName(student.name)) {
          if (typedName === "") setName(student.name || "");
          setFatherName((prev) => prev || student.fatherName || "");
          setMotherName((prev) => prev || student.motherName || "");
          // লিঙ্গ সবসময় আইডি অনুযায়ী বসবে
          setGender(normalizeGender(student.gender));
          if (student.currentClass)
            setSelectedClass(classLabel(student.currentClass));
          if (student.currentSection) setSection(student.currentSection);
          if (student.currentRoll != null)
            setRoll((prev) => prev || toBengaliDigits(student.currentRoll));
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          // সার্ভার এখনো তৈরি না থাকলে/যোগাযোগ ব্যর্থ হলে বাধা না দিয়ে এগিয়ে যান;
          // চূড়ান্ত যাচাই সার্ভারেই হবে (409)।
          setExistingStudent(null);
          setLookupStatus("error");
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [studentId]);

  // ======================================
  // AUTOMATIC TOTAL
  // ======================================

  const total = currentSubjects.reduce(
    (sum, subject) => {
      return (
        sum +
        (Number(normalizeDigits(subjects[subject.name])) || 0)
      );
    },
    0
  );

  // ======================================
  // CLASS CHANGE
  // ======================================

  const handleClassChange = (e) => {
    setSelectedClass(e.target.value);
    if (isPrePrimaryClass(e.target.value)) setSection("প্রযোজ্য নয়");

    setSubjects({ ...emptySubjects });
  };

  // ======================================
  // STUDENT ID CHANGE
  // ======================================

  const handleStudentIdChange = (e) => {
    setStudentId(e.target.value);
  };

  // ======================================
  // SUBJECT CHANGE
  // ======================================

  const handleSubjectChange = (e) => {
    const { name, value } = e.target;
    // শুধু সংখ্যা ঢুকবে, সর্বোচ্চ ১০০
    setSubjects((prev) => ({
      ...prev,
      [name]: sanitizeMark(value),
    }));
  };

  // ======================================
  // DROPDOWN STYLE
  // ======================================

  const selectStyle = `
    w-full h-10 px-3 rounded-lg
    border border-default-300
    bg-white dark:bg-[#1f2937]
    text-gray-900 dark:text-white
    outline-none focus:border-blue-500
  `;

  // ======================================
  // SUBMIT
  // ======================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting || hasIdConflict || idTooLong) return;

    setFormError("");
    setIsSubmitting(true);

    try {
      const form = e.currentTarget;

      const formData = new FormData(form);

      // Student ID
      formData.set(
        "studentId",
        canonicalStudentId(studentId)
      );

      formData.set("name", name.trim());
      formData.set("roll", normalizeDigits(roll));
      formData.set(
        "academicYear",
        normalizeDigits(formData.get("academicYear"))
      );
      formData.set("fatherName", fatherName.trim());
      formData.set("motherName", motherName.trim());
      formData.set("gender", gender);

      // Class
      formData.set(
        "class",
        selectedClass
      );

      // Selected subject marks
      currentSubjects.forEach((subject) => {
        formData.set(
          subject.name,
          normalizeDigits(subjects[subject.name])
        );
      });

      // Send to Server Action
      const response = await addResultAction(formData);

      if (!response?.success) {
        // সার্ভারের বার্তা (যেমন 409 আইডি-সংঘাত) ফর্মেই দেখান, মোডাল বন্ধ করবেন না
        setFormError(
          response?.message ||
          "ফলাফল সংরক্ষণ করা যায়নি।"
        );
        toastError(response?.message || "ফলাফল সংরক্ষণ করা যায়নি।");

        return;
      }

      toastSuccess(
        response.message ||
        `“${name.trim()}”-এর ফলাফল সফলভাবে সংরক্ষণ হয়েছে!`
      );

      // Reset
      form.reset();

      setStudentId("");
      setName("");
      setRoll("");
      setFatherName("");
      setMotherName("");
      setGender("");
      setLookupStatus("idle");
      setExistingStudent(null);
      setFormError("");
      setSelectedClass("প্রথম");
      setSubjects({ ...emptySubjects });

      router.refresh();

    } catch (error) {
      console.error("Submit Error:", error);

      setFormError(
        error.message ||
        "ফলাফল সংরক্ষণ করতে সমস্যা হয়েছে।"
      );

    } finally {
      setIsSubmitting(false);
    }
  };

  // ======================================
  // RETURN UI
  // ======================================

  return (
    <Modal>

      <Button variant="secondary">
        ফলাফল যোগ করুন
      </Button>

      <Modal.Backdrop>

        <Modal.Container placement="auto">

          <Modal.Dialog className="sm:max-w-2xl max-h-[90vh] overflow-hidden">

            <Modal.CloseTrigger
              aria-label="বন্ধ করুন"
              className="absolute right-4 top-4 z-10"
            />

            <Modal.Header>

              <Modal.Heading>
                শিক্ষার্থীর ফলাফল
              </Modal.Heading>

              <p className="mt-1 text-sm text-muted">
                শিক্ষার্থীর পরীক্ষার তথ্য প্রদান করুন
              </p>

            </Modal.Header>

            <Modal.Body className="overflow-y-auto p-6">

              <Surface className="p-4">

                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >

                  {/* অভিভাবকের মোবাইল দিয়ে শিক্ষার্থী খুঁজুন (শিক্ষক/Admin) */}
                  <div className="md:col-span-2">
                    <Label>অভিভাবকের মোবাইল দিয়ে খুঁজুন</Label>
                    <div className="mt-1 flex gap-2">
                      <Input
                        value={mobileQuery}
                        onChange={(e) => setMobileQuery(e.target.value)}
                        placeholder="যেমন: ০১৭১৬৬৫১৯৪৬"
                        disabled={isSubmitting}
                      />
                      <Button type="button" variant="secondary" onPress={searchByMobile} isDisabled={mobileSearching}>
                        {mobileSearching ? "খুঁজছি…" : "খুঁজুন"}
                      </Button>
                    </div>
                    {mobileMatches.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {mobileMatches.map((s) => (
                          <li key={s.studentId}>
                            <button
                              type="button"
                              className="w-full rounded-lg bg-emerald-50 px-3 py-2 text-left text-sm font-medium text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200"
                              onClick={() => {
                                setStudentId(String(s.studentId));
                                setName(s.name || "");
                                setMobileMatches([]);
                              }}
                            >
                              {s.name} · আইডি {formatStudentId(s.studentId)}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* STUDENT ID */}

                  <div ref={studentIdWrapRef}>

                  <TextField name="studentId" isRequired>

                    <Label>শিক্ষার্থী আইডি <span className="text-red-500">*</span></Label>

                    <Input
                      name="studentId"
                      value={studentId}
                      onChange={handleStudentIdChange}
                      onBlur={handleStudentIdBlur}
                      onKeyDown={handleStudentIdKeyDown}
                      placeholder="যেমন: ২০২৬০০০১ (শর্টহ্যান্ড ২৬১-ও চলবে)"
                      disabled={isSubmitting}
                      required
                    />

                  </TextField>

                  </div>

                  {isValidStudentId(studentId) &&
                    formatStudentId(studentId) !== studentId.trim() && (
                      <p className="md:col-span-2 -mt-2 text-sm text-slate-500 dark:text-slate-400">
                        সংরক্ষিত আইডি হবে:{" "}
                        {formatStudentId(studentId)} (
                        {canonicalStudentId(studentId)})
                      </p>
                    )}

                  {/* ID LOOKUP NOTE */}

                  {lookupStatus === "checking" && (
                    <p className="md:col-span-2 -mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <Spinner className="h-4 w-4" /> আইডি যাচাই করা হচ্ছে...
                    </p>
                  )}

                  {lookupStatus === "found" && existingStudent && !hasIdConflict && (
                    <p className="md:col-span-2 -mt-2 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm font-medium text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300">
                      আইডিটি {existingStudent.name}-এর নামে নিবন্ধিত
                    </p>
                  )}

                  {idTooLong && (
                    <p
                      role="alert"
                      className="md:col-span-2 -mt-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
                    >
                      {STUDENT_ID_TOO_LONG_MESSAGE}
                    </p>
                  )}

                  {hasIdConflict && (
                    <p
                      role="alert"
                      className="md:col-span-2 -mt-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
                    >
                      এই আইডিটি {existingStudent.name}-এর জন্য ব্যবহৃত হয়েছে, অন্য আইডি দিন
                    </p>
                  )}

                  {lookupStatus === "not-found" && (
                    <p className="md:col-span-2 -mt-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300">
                      নতুন শিক্ষার্থী হিসেবে নিবন্ধিত হবে
                    </p>
                  )}

                  {lookupStatus === "error" && (
                    <p className="md:col-span-2 -mt-2 text-sm text-slate-500 dark:text-slate-400">
                      এই মুহূর্তে আইডি যাচাই করা যাচ্ছে না; সংরক্ষণের সময় সার্ভার যাচাই করবে।
                    </p>
                  )}

                  {/* NAME */}

                  <TextField name="name" isRequired>

                    <Label>শিক্ষার্থীর নাম <span className="text-red-500">*</span></Label>

                    <Input
                      name="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="নাম লিখুন"
                      required
                      disabled={isSubmitting}
                    />

                  </TextField>

                  {/* ROLL */}

                  <TextField name="roll">

                    <Label>রোল</Label>

                    <Input
                      name="roll"
                      type="text"
                      inputMode="numeric"
                      value={roll}
                      onChange={(e) => setRoll(sanitizeDigits(e.target.value))}
                      placeholder="রোল লিখুন"
                      disabled={isSubmitting}
                    />

                  </TextField>

                  {/* GENDER */}

                  <div className="flex flex-col gap-2">

                    <Label>লিঙ্গ</Label>

                    <select
                      name="gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      disabled={isSubmitting}
                      className={selectStyle}
                    >

                      <option value="">বেছে নিন</option>
                      <option value="ছেলে">ছাত্র</option>
                      <option value="মেয়ে">ছাত্রী</option>

                    </select>

                  </div>

                  {/* FATHER NAME */}

                  <TextField name="fatherName">

                    <Label>পিতার নাম</Label>

                    <Input
                      name="fatherName"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      placeholder="পিতার নাম লিখুন"
                      disabled={isSubmitting}
                    />

                  </TextField>

                  {/* MOTHER NAME */}

                  <TextField name="motherName">

                    <Label>মাতার নাম</Label>

                    <Input
                      name="motherName"
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                      placeholder="মাতার নাম লিখুন"
                      disabled={isSubmitting}
                    />

                  </TextField>

                  {/* ACADEMIC YEAR */}

                  <TextField
                    name="academicYear"
                    isRequired
                  >

                    <Label>শিক্ষাবর্ষ <span className="text-red-500">*</span></Label>

                    <Input
                      name="academicYear"
                      type="text"
                      inputMode="numeric"
                      key={currentYear}
                      defaultValue={currentYear}
                      required
                      disabled={isSubmitting}
                    />

                  </TextField>

                  {/* CLASS */}

                  <div className="flex flex-col gap-2">

                    <Label>শ্রেণি <span className="text-red-500">*</span></Label>

                    <select
                      name="class"
                      value={selectedClass}
                      onChange={handleClassChange}
                      required
                      disabled={isSubmitting}
                      className={selectStyle}
                    >

                      {CLASS_OPTIONS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}

                    </select>

                  </div>

                  {/* SECTION */}

                  <div className="flex flex-col gap-2">

                    <Label>শাখা <span className="text-red-500">*</span></Label>

                    <select
                      name="section"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      required
                      disabled={isSubmitting}
                      className={selectStyle}
                    >

                      <option value="ক">ক</option>
                      <option value="খ">খ</option>
                      <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
                      <option value="গ">গ</option>

                    </select>

                  </div>

                  {/* EXAM */}

                  <div className="flex flex-col gap-2">

                    <Label>পরীক্ষার নাম <span className="text-red-500">*</span></Label>

                    <select
                      name="examName"
                      defaultValue="১ম প্রান্তিক মূল্যায়ন"
                      required
                      disabled={isSubmitting}
                      className={selectStyle}
                    >

                      <option value="১ম প্রান্তিক মূল্যায়ন">
                        ১ম প্রান্তিক মূল্যায়ন
                      </option>

                      <option value="২য় প্রান্তিক মূল্যায়ন">
                        ২য় প্রান্তিক মূল্যায়ন
                      </option>

                      <option value="বার্ষিক মূল্যায়ন">
                        বার্ষিক মূল্যায়ন
                      </option>

                      <option value="চূড়ান্ত মূল্যায়ন">
                        চূড়ান্ত মূল্যায়ন
                      </option>

                    </select>

                  </div>

                  {/* DYNAMIC SUBJECTS */}

                  {currentSubjects.map((subject) => (

                    <TextField
                      key={subject.name}
                      name={subject.name}
                      isRequired
                    >

                      <Label>
                        {subject.label} <span className="text-red-500">*</span>
                      </Label>

                      <Input
                        name={subject.name}
                        type="text"
                        inputMode="numeric"
                        value={String(
                          subjects[subject.name]
                        )}
                        onChange={handleSubjectChange}
                        placeholder="নম্বর লিখুন (সর্বোচ্চ ১০০)"
                        required
                        disabled={isSubmitting}
                        className={
                          isFailMark(subjects[subject.name])
                            ? "font-extrabold text-red-600"
                            : ""
                        }
                        style={
                          isFailMark(subjects[subject.name])
                            ? { color: "#dc2626", fontWeight: 800 }
                            : undefined
                        }
                      />
                      {isFailMark(subjects[subject.name]) && (
                        <p className="text-xs font-semibold text-red-600">
                          ৩৩-এর কম নম্বর
                        </p>
                      )}

                    </TextField>

                  ))}

                  {/* AUTOMATIC TOTAL */}

                  <TextField>

                    <Label>
                      মোট নম্বর (Automatic)
                    </Label>

                    <Input
                      type="text"
                      value={toBengaliDigits(total)}
                      readOnly
                    />

                  </TextField>

                  {/* ATTENDANCE */}

                  <div className="flex flex-col gap-2">

                    <Label>উপস্থিতি <span className="text-red-500">*</span></Label>

                    <select
                      name="attendance"
                      defaultValue="উপস্থিত"
                      required
                      disabled={isSubmitting}
                      className={selectStyle}
                    >

                      <option value="উপস্থিত">
                        উপস্থিত
                      </option>

                      <option value="অনুপস্থিত">
                        অনুপস্থিত
                      </option>

                    </select>

                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="md:col-span-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
                    >
                      {formError}
                    </p>
                  )}

                  {/* BUTTONS */}

                  <div className="md:col-span-2 flex justify-end gap-3 mt-5">

                    <Button
                      slot="close"
                      type="button"
                      variant="secondary"
                      isDisabled={isSubmitting}
                    >
                      বাতিল
                    </Button>

                    <Button
                      type="submit"
                      isDisabled={isSubmitting || hasIdConflict || idTooLong}
                      className="bg-green-600 text-white hover:bg-green-700"
                    >

                      {isSubmitting ? (
                        <ButtonSpinner label="সংরক্ষণ হচ্ছে..." />
                      ) : (
                        "সংরক্ষণ করুন"
                      )}

                    </Button>

                  </div>

                </form>

              </Surface>

            </Modal.Body>

          </Modal.Dialog>

        </Modal.Container>

      </Modal.Backdrop>

    </Modal>
  );
};

export default AddResultModal;
