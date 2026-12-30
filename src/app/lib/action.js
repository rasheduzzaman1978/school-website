
"use server";

import { revalidatePath } from "next/cache";

import { normalizeStudentId } from "@/lib/studentId";

const API_URL =
  process.env.SERVER_API_URL ||
  "https://goyhatta-gps-server.onrender.com";

// ====================================
// FORM DATA TO RESULT OBJECT
// ====================================

const formToResult = (formData) => {
  const form = Object.fromEntries(
    formData.entries()
  );

  const subjectKeys = [
    "environment",
    "bangla",
    "english",
    "math",
    "religion",
    "others",
    "science",
    "bawobi",
  ];

  const subjects = {};

  subjectKeys.forEach((key) => {
    if (
      form[key] !== undefined &&
      form[key] !== ""
    ) {
      const mark = Number(
        String(form[key]).replace(/[০-৯]/g, (digit) =>
          "০১২৩৪৫৬৭৮৯".indexOf(digit)
        )
      );

      if (!Number.isFinite(mark) || mark < 0) {
        throw new Error(
          `${key} বিষয়ের নম্বর সঠিক নয়।`
        );
      }

      subjects[key] = mark;
    }
  });

  const rollValue = String(form.roll || "")
    .trim()
    .replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit));
  const roll = rollValue === "" ? undefined : Number(rollValue);
  if (roll !== undefined && (!Number.isFinite(roll) || roll < 0)) {
    throw new Error("রোল সঠিক নয়।");
  }

  return {
    // শর্টহ্যান্ড/পুরনো হাইফেনসহ আইডি canonical (হাইফেন ছাড়া) রূপে যাবে
    studentId:
      normalizeStudentId(form.studentId) ??
      String(form.studentId || "").trim(),
    name: String(form.name || "").trim(),
    roll,
    fatherName: String(form.fatherName || "").trim() || undefined,
    motherName: String(form.motherName || "").trim() || undefined,
    gender: String(form.gender || "").trim() || undefined,
    academicYear: Number(
      String(form.academicYear || "").replace(/[০-৯]/g, (digit) =>
        "০১২৩৪৫৬৭৮৯".indexOf(digit)
      )
    ),
    class: form.class,
    section: form.section,
    examName: form.examName,
    subjects,
    attendance: form.attendance,
  };
};

// ====================================
// API RESPONSE
// ====================================

const getResponse = async (res) => {
  const data = await res.json();

  if (!res.ok) {
    return {
      success: false,
      message:
        data.message || "কাজটি সম্পন্ন করা যায়নি।",
    };
  }

  return {
    success: true,
    message: data.message,
    data,
  };
};

// ====================================
// ADD RESULT
// ====================================

export const addResult = async (formData) => {
  try {
    const newResult = formToResult(formData);

    const res = await fetch(
      `${API_URL}/results`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify(newResult),
      }
    );

    const response = await getResponse(res);

    if (!response.success) {
      return response;
    }

    revalidatePath("/results");

    return {
      success: true,
      message: response.message,
    };

  } catch (error) {
    console.error("Add Result Error:", error);

    return {
      success: false,
      message:
        error.message ||
        "ফলাফল সংরক্ষণ করা যায়নি।",
    };
  }
};

// ====================================
// UPDATE RESULT
// ====================================

export const updateResult = async (
  resultId,
  formData
) => {
  try {
    const updatedResult = formToResult(formData);

    const res = await fetch(
      `${API_URL}/results/${resultId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify(updatedResult),
      }
    );

    const response = await getResponse(res);

    if (!response.success) {
      return response;
    }

    revalidatePath("/results");
    revalidatePath(`/results/${resultId}`);
    revalidatePath(`/results/${resultId}/edit`);

    return {
      success: true,
      message: response.message,
      data: response.data,
    };

  } catch (error) {
    console.error("Update Result Error:", error);

    return {
      success: false,
      message:
        error.message ||
        "ফলাফল আপডেট করা যায়নি।",
    };
  }
};

// ====================================
// DELETE RESULT
// ====================================

export const deleteResult = async (resultId) => {
  try {
    const res = await fetch(
      `${API_URL}/results/${resultId}`,
      {
        method: "DELETE",
        cache: "no-store",
      }
    );

    const response = await getResponse(res);

    if (!response.success) {
      return response;
    }

    revalidatePath("/results");

    return {
      success: true,
      message: response.message,
    };

  } catch (error) {
    console.error("Delete Result Error:", error);

    return {
      success: false,
      message:
        error.message ||
        "ফলাফল মুছে ফেলা যায়নি।",
    };
  }
};
