// ব্রাউজারে ছবি ছোট করে data URI বানানো (প্রোফাইল ছবি ও স্বাক্ষর)।
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("ছবি পড়া যায়নি।"));
    };
    img.src = url;
  });
}

// প্রোফাইল ছবি: সর্বোচ্চ ৪০০px, JPEG
export async function photoToDataUri(file) {
  const img = await loadImage(file);
  const scale = Math.min(1, 400 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

// স্বাক্ষর: সাদা পটভূমিতে PNG, সর্বোচ্চ প্রস্থ ৬০০px
export async function signatureToDataUri(file) {
  const img = await loadImage(file);
  const scale = Math.min(1, 600 / img.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
