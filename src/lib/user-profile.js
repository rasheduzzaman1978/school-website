// শিক্ষক/Admin প্রোফাইলের ছবি ও স্বাক্ষর যাচাই (সার্ভারে)।
// ছবি প্রকাশ্য (শিক্ষক পেজ), স্বাক্ষর কখনোই প্রকাশ্য নয় — শুধু লগইন অবস্থায়।
export const PHOTO_MAX_CHARS = 450000; // ~330KB
export const SIGNATURE_MAX_CHARS = 650000; // ~480KB

const DATA_URI_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function validateProfileImage(value, kind) {
  if (value === null || value === "") return { value: null };
  if (typeof value !== "string" || !DATA_URI_RE.test(value)) {
    return {
      error:
        kind === "signature"
          ? "স্বাক্ষরের ছবি সঠিক নয়। JPG/PNG ছবি দিন।"
          : "ছবি সঠিক নয়। JPG/PNG ছবি দিন।",
    };
  }
  const max = kind === "signature" ? SIGNATURE_MAX_CHARS : PHOTO_MAX_CHARS;
  if (value.length > max) {
    return { error: "ছবিটি অনেক বড়। ছোট ছবি দিন।" };
  }
  return { value };
}

// নাম মেলানোর জন্য স্বাভাবিক রূপ (শিক্ষক পেজের তালিকার সঙ্গে)
export const normalizePersonName = (name) =>
  String(name || "")
    .replace(/[।.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
