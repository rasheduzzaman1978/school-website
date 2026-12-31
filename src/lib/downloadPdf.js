// PDF ডাউনলোড helper — html-to-image + jsPDF।
// আগে html2pdf.js (html2canvas) ব্যবহার হতো, কিন্তু Tailwind CSS 4-এর
// oklch() রঙ html2canvas পড়তে পারে না বলে ডাউনলোড নীরবে ব্যর্থ হতো।
// html-to-image SVG foreignObject দিয়ে রেন্ডার করে, আধুনিক CSS চলবে।
export async function downloadElementAsPdf(element, { filename, orientation = "portrait", width = 794 } = {}) {
  if (!element) throw new Error("PDF তৈরির উপাদান পাওয়া যায়নি");
  const [{ toPng }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);
  const clone = element.cloneNode(true);
  clone.style.display = "block";
  clone.style.position = "absolute";
  clone.style.left = "-9999px";
  clone.style.top = "0";
  clone.style.width = `${width}px`;
  clone.style.maxWidth = "none";
  clone.style.background = "#ffffff";
  clone.style.color = "#000000";
  clone.style.overflow = "visible";
  document.body.appendChild(clone);
  try {
    // ছবিগুলো লোড হওয়া পর্যন্ত অপেক্ষা (লোগো, watermark, ছবি)
    await Promise.all(
      Array.from(clone.querySelectorAll("img")).map(
        (img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              })
      )
    );
    const dataUrl = await toPng(clone, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      cacheBust: false,
    });
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = dataUrl;
    });
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const ratio = Math.min(pageW / img.width, pageH / img.height);
    const imgW = img.width * ratio;
    const imgH = img.height * ratio;
    pdf.addImage(dataUrl, "PNG", (pageW - imgW) / 2, 0, imgW, imgH);
    pdf.save(filename);
  } finally {
    clone.remove();
  }
}
