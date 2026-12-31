// PDF ডাউনলোড helper — html-to-image + jsPDF।
// সাদা পেজের কারণ ছিল: clone-কে left:-9999px-এ রাখা হতো, html-to-image
// computed style কপি করায় পুরো কনটেন্ট SVG ক্যানভাসের বাইরে চলে যেত।
// এখন clone পেজের উপরেই (left:0, z-index:-1) রেখে ছবি তোলা হয়।
export async function downloadElementAsPdf(element, { filename, orientation = "portrait", width = 794 } = {}) {
  if (!element) throw new Error("PDF তৈরির উপাদান পাওয়া যায়নি");
  const [{ toPng }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);
  const clone = element.cloneNode(true);
  clone.classList.remove("hidden");
  clone.removeAttribute("id");
  Object.assign(clone.style, {
    display: "block",
    position: "absolute",
    left: "0",
    top: "0",
    zIndex: "-1",
    visibility: "visible",
    opacity: "1",
    transform: "none",
    width: `${width}px`,
    maxWidth: "none",
    background: "#ffffff",
    color: "#000000",
    overflow: "visible",
    pointerEvents: "none",
  });
  // print:hidden / hidden ক্লাসের ভেতরের উপাদানও দৃশ্যমান করো নয়,
  // শুধু মূল clone-এর visibility নিশ্চিত করো
  document.body.appendChild(clone);
  try {
    if (document.fonts?.ready) await document.fonts.ready;
    await Promise.all(
      Array.from(clone.querySelectorAll("img")).map((img) =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
              setTimeout(resolve, 5000);
            })
      )
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const height = Math.max(clone.scrollHeight, clone.offsetHeight, 1);
    const dataUrl = await toPng(clone, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      cacheBust: false,
      width,
      height,
      style: { left: "0", top: "0", transform: "none", visibility: "visible" },
    });
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = dataUrl;
    });
    if (!img.width || !img.height) throw new Error("PDF-এর ছবি তৈরি হয়নি");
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
