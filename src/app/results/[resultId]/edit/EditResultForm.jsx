
"use client";

import {
  Button,
  Input,
  Label,
  Surface,
  TextField,
} from "@heroui/react";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  STUDENT_ID_TOO_LONG_MESSAGE,
  canonicalStudentId,
  formatStudentId,
  isStudentIdTooLong,
  normalizeDigits,
  toBengaliDigits,
  isValidStudentId,
} from "@/lib/studentId";
import {
  CLASS_OPTIONS,
  classLabel,
  normalizeGender,
} from "@/lib/classes";
import { ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { sanitizeDigits, sanitizeMark, isFailMark } from "@/lib/marks";

const EditResultForm = ({ result }) => {
  const router = useRouter();

  const [subjects, setSubjects] = useState({
    environment: Number(result?.subjects?.environment || 0),
    bangla: Number(result?.subjects?.bangla || 0),
    english: Number(result?.subjects?.english || 0),
    math: Number(result?.subjects?.math || 0),
    science: Number(result?.subjects?.science || 0),
    bawobi: Number(result?.subjects?.bawobi || 0),
    religion: Number(result?.subjects?.religion || 0),
    others: Number(result?.subjects?.others || 0),
  });

  const [selectedClass, setSelectedClass] = useState(
    classLabel(result?.class) || "প্রথম"
  );
  const [gender, setGender] = useState(normalizeGender(result?.gender));
  const [roll, setRoll] = useState(
    result?.roll == null ? "" : toBengaliDigits(result.roll)
  );

  // তৃতীয়-পঞ্চম শ্রেণিতে বিজ্ঞান ও বাংলাদেশ ও বিশ্বপরিচয় থাকে;
  // প্রাক-প্রাথমিক ও প্রথম-দ্বিতীয় শ্রেণিতে পরিবেশ পরিচিতি
  const hasUpperSubjects = ["তৃতীয়", "চতুর্থ", "পঞ্চম"].includes(selectedClass);

  const [loading, setLoading] = useState(false);
  const [studentIdValue, setStudentIdValue] = useState(
    formatStudentId(result?.studentId)
  );
  const studentIdWrapRef = useRef(null);
  const idTooLong = isStudentIdTooLong(studentIdValue);
  const idTooLongRef = useRef(false);
  idTooLongRef.current = idTooLong;

  const focusStudentId = () => {
    studentIdWrapRef.current?.querySelector("input")?.focus();
  };

  useEffect(() => {
    if (!idTooLong) return;
    const active = document.activeElement;
    const idInput = studentIdWrapRef.current?.querySelector("input");
    if (
      active &&
      active !== idInput &&
      ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName)
    ) {
      focusStudentId();
    }
  }, [idTooLong]);

  // আইডি দিলে/বদলালে লিঙ্গসহ নিবন্ধিত তথ্য বসে যাবে
  useEffect(() => {
    if (!isValidStudentId(studentIdValue)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        let res = await fetch(
          `https://goyhatta-gps-server.onrender.com/student-info/${encodeURIComponent(canonicalStudentId(studentIdValue))}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (res.status === 404) {
          res = await fetch(
            `https://goyhatta-gps-server.onrender.com/students/${encodeURIComponent(canonicalStudentId(studentIdValue))}`,
            { signal: controller.signal, cache: "no-store" }
          );
        }
        if (!res.ok) return;
        const data = await res.json();
        const student = data?.student || data;
        if (student?.gender) setGender(normalizeGender(student.gender));
      } catch {
        // লুকআপ ব্যর্থ হলে হাতে বেছে নেওয়া যাবে
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [studentIdValue]);

  // Automatic Total
  const total = Object.entries(subjects).reduce((sum, [subject, mark]) => {
    if (hasUpperSubjects && subject === "environment") return sum;
    if (!hasUpperSubjects && (subject === "science" || subject === "bawobi"))
      return sum;
    return sum + (Number(normalizeDigits(mark)) || 0);
  }, 0);

  // Subject Change
  const handleSubjectChange = (e) => {
    const { name, value } = e.target;
    // শুধু সংখ্যা ঢুকবে, সর্বোচ্চ ১০০
    setSubjects((prev) => ({
      ...prev,
      [name]: sanitizeMark(value),
    }));
  };

  const markInputProps = (subject) => ({
    className: isFailMark(subjects[subject])
      ? "font-extrabold text-red-600"
      : "",
    style: isFailMark(subjects[subject])
      ? { color: "#dc2626", fontWeight: 800 }
      : undefined,
  });

  // Submit Form
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (idTooLong) {
      focusStudentId();
      return;
    }

    setLoading(true);

    const form = Object.fromEntries(
      new FormData(e.currentTarget)
    );

    const payload = {
      studentId: canonicalStudentId(form.studentId),
      name: form.name,
      roll:
        normalizeDigits(roll) === ""
          ? undefined
          : Number(normalizeDigits(roll)),
      fatherName: String(form.fatherName || "").trim() || undefined,
      motherName: String(form.motherName || "").trim() || undefined,
      gender: gender || undefined,

      academicYear: Number(normalizeDigits(form.academicYear)),

      class: selectedClass,
      section: form.section,
      examName: form.examName,

      subjects: {
        bangla: Number(normalizeDigits(subjects.bangla) || 0),
        english: Number(normalizeDigits(subjects.english) || 0),
        math: Number(normalizeDigits(subjects.math) || 0),
        ...(hasUpperSubjects
          ? {
              science: Number(normalizeDigits(subjects.science) || 0),
              bawobi: Number(normalizeDigits(subjects.bawobi) || 0),
            }
          : { environment: Number(normalizeDigits(subjects.environment) || 0) }),
        religion: Number(normalizeDigits(subjects.religion) || 0),
        others: Number(normalizeDigits(subjects.others) || 0),
      },

      // Backend calculates total and position again
      total,

      attendance: form.attendance,
    };

    try {
      const res = await fetch(
        `https://goyhatta-gps-server.onrender.com/results/${result._id}`,
        {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Update failed"
        );
      }

      toastSuccess(
        `“${form.name}”-এর ফলাফল আপডেট হয়েছে! মোট: ${toBengaliDigits(data.total)}, অবস্থান: ${toBengaliDigits(data.position)}`
      );

      router.push("/results");
      router.refresh();

    } catch (error) {
      console.error(error);
      toastError(error.message || "আপডেট করতে সমস্যা হয়েছে!");

    } finally {
      setLoading(false);
    }
  };

  return (
    <Surface className="relative p-6 rounded-xl">
      <button
        type="button"
        aria-label="বন্ধ করুন"
        onClick={() => router.push("/results")}
        className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        ✕
      </button>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >

        <div ref={studentIdWrapRef}>
          <TextField
            name="studentId"
            value={studentIdValue}
            onChange={setStudentIdValue}
          >
            <Label>শিক্ষার্থী আইডি <span className="text-red-500">*</span></Label>
            <Input
              placeholder="যেমন: ২০২৬০০০১ (শর্টহ্যান্ড ২৬১-ও চলবে)"
              onBlur={() => {
                if (idTooLongRef.current) setTimeout(focusStudentId, 0);
              }}
              onKeyDown={(e) => {
                if (
                  idTooLongRef.current &&
                  (e.key === "Tab" || e.key === "Enter")
                ) {
                  e.preventDefault();
                  focusStudentId();
                }
              }}
            />
          </TextField>
          {idTooLong && (
            <p
              role="alert"
              className="mt-1 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
            >
              {STUDENT_ID_TOO_LONG_MESSAGE}
            </p>
          )}
        </div>

        <TextField name="name" defaultValue={result?.name}>
          <Label>নাম <span className="text-red-500">*</span></Label>
          <Input />
        </TextField>

        <TextField name="academicYear" defaultValue={result?.academicYear}>
          <Label>শিক্ষাবর্ষ <span className="text-red-500">*</span></Label>
          <Input type="text" inputMode="numeric" />
        </TextField>

        <TextField name="roll">
          <Label>রোল</Label>
          <Input
            type="text"
            inputMode="numeric"
            placeholder="রোল লিখুন"
            value={roll}
            onChange={(e) => setRoll(sanitizeDigits(e.target.value))}
          />
        </TextField>

        <TextField name="fatherName" defaultValue={result?.fatherName ?? ""}>
          <Label>পিতার নাম</Label>
          <Input placeholder="পিতার নাম লিখুন" />
        </TextField>

        <TextField name="motherName" defaultValue={result?.motherName ?? ""}>
          <Label>মাতার নাম</Label>
          <Input placeholder="মাতার নাম লিখুন" />
        </TextField>

        <div className="flex flex-col gap-2">
          <Label>লিঙ্গ</Label>
          <select
            name="gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-default-300 bg-white dark:bg-[#1f2937] text-gray-900 dark:text-white outline-none focus:border-blue-500"
          >
            <option value="">বেছে নিন</option>
            <option value="ছেলে">ছাত্র</option>
            <option value="মেয়ে">ছাত্রী</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label>শ্রেণি <span className="text-red-500">*</span></Label>
          <select
            name="class"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            required
            className="w-full h-10 px-3 rounded-lg border border-default-300 bg-white dark:bg-[#1f2937] text-gray-900 dark:text-white outline-none focus:border-blue-500"
          >
            {CLASS_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label>শাখা <span className="text-red-500">*</span></Label>
          <select
            name="section"
            defaultValue={result?.section || "প্রযোজ্য নয়"}
            required
            className="w-full h-10 px-3 rounded-lg border border-default-300 bg-white dark:bg-[#1f2937] text-gray-900 dark:text-white outline-none focus:border-blue-500"
          >
            {[...new Set(["ক", "খ", "প্রযোজ্য নয়", result?.section].filter(Boolean))].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <TextField name="examName" defaultValue={result?.examName}>
          <Label>পরীক্ষার নাম <span className="text-red-500">*</span></Label>
          <Input />
        </TextField>

        {!hasUpperSubjects && (
          <TextField name="environment">
            <Label>পরিবেশ পরিচিতি <span className="text-red-500">*</span></Label>
            <Input
              type="text" inputMode="numeric"
              name="environment"
              value={String(subjects.environment)}
              onChange={handleSubjectChange}
              {...markInputProps("environment")}
            />
          </TextField>
        )}

        <TextField name="bangla">
          <Label>বাংলা <span className="text-red-500">*</span></Label>
          <Input
            type="text" inputMode="numeric"
            name="bangla"
            value={String(subjects.bangla)}
            onChange={handleSubjectChange}
            {...markInputProps("bangla")}
          />
        </TextField>

        <TextField name="english">
          <Label>ইংরেজি <span className="text-red-500">*</span></Label>
          <Input
            type="text" inputMode="numeric"
            name="english"
            value={String(subjects.english)}
            onChange={handleSubjectChange}
            {...markInputProps("english")}
          />
        </TextField>

        <TextField name="math">
          <Label>গণিত <span className="text-red-500">*</span></Label>
          <Input
            type="text" inputMode="numeric"
            name="math"
            value={String(subjects.math)}
            onChange={handleSubjectChange}
            {...markInputProps("math")}
          />
        </TextField>

        {hasUpperSubjects && (
          <>
            <TextField name="science">
              <Label>বিজ্ঞান <span className="text-red-500">*</span></Label>
              <Input
                type="text" inputMode="numeric"
                name="science"
                value={String(subjects.science)}
                onChange={handleSubjectChange}
                {...markInputProps("science")}
              />
            </TextField>

            <TextField name="bawobi">
              <Label>বাংলাদেশ ও বিশ্বপরিচয় <span className="text-red-500">*</span></Label>
              <Input
                type="text" inputMode="numeric"
                name="bawobi"
                value={String(subjects.bawobi)}
                onChange={handleSubjectChange}
                {...markInputProps("bawobi")}
              />
            </TextField>
          </>
        )}

        <TextField name="religion">
          <Label>ধর্ম <span className="text-red-500">*</span></Label>
          <Input
            type="text" inputMode="numeric"
            name="religion"
            value={String(subjects.religion)}
            onChange={handleSubjectChange}
            {...markInputProps("religion")}
          />
        </TextField>

        <TextField name="others">
          <Label>অন্যান্য <span className="text-red-500">*</span></Label>
          <Input
            type="text" inputMode="numeric"
            name="others"
            value={String(subjects.others)}
            onChange={handleSubjectChange}
            {...markInputProps("others")}
          />
        </TextField>

        {/* Automatic Total */}
        <TextField>
          <Label>মোট নম্বর (Automatic)</Label>
          <Input
            type="text" inputMode="numeric"
            value={toBengaliDigits(total)}
            readOnly
          />
        </TextField>

        {/* Automatic Position */}
        <TextField>
          <Label>বর্তমান অবস্থান (Automatic)</Label>
          <Input
            type="text" inputMode="numeric"
            value={toBengaliDigits(result?.position ?? "")}
            readOnly
          />
        </TextField>

        <TextField name="attendance" defaultValue={result?.attendance}>
          <Label>উপস্থিতি <span className="text-red-500">*</span></Label>
          <Input />
        </TextField>

        <div className="md:col-span-2 flex justify-end">

          <Button
            type="submit"
            isDisabled={loading || idTooLong}
          >
            {loading ? <ButtonSpinner label="আপডেট হচ্ছে..." /> : "আপডেট করুন"}
          </Button>

        </div>

      </form>

    </Surface>
  );
};

export default EditResultForm;
