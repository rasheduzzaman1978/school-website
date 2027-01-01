"use client";
import { useEffect, useRef, useState } from "react";

// ছবি/স্বাক্ষর এডিটর: ক্রপ বক্স টানা/সাইজ, জুম, ঘোরানো, প্রিভিউ — সব ব্রাউজারেই (canvas)
const PRESETS = {
  photo: [
    { key: "passport", label: "পাসপোর্ট (৩০×৩৮)", aspect: 30 / 38 },
    { key: "square", label: "বর্গাকার", aspect: 1 },
    { key: "free", label: "মুক্ত", aspect: null },
  ],
  signature: [
    { key: "wide", label: "চওড়া (স্বাক্ষর)", aspect: 3 },
    { key: "wider", label: "আরও চওড়া", aspect: 4.5 },
    { key: "free", label: "মুক্ত", aspect: null },
  ],
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function ImageEditorModal({ src, kind = "photo", onApply, onClose }) {
  const [imgSrc, setImgSrc] = useState(src);
  const [natural, setNatural] = useState(null);
  const [preset, setPreset] = useState(PRESETS[kind][0].key);
  const [crop, setCrop] = useState({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const boxRef = useRef(null);
  const dragRef = useRef(null);
  const aspect = PRESETS[kind].find((p) => p.key === preset)?.aspect ?? null;

  const fitCrop = (asp, nat, z = 1) => {
    if (!nat) return { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    const imgAspect = nat.w / nat.h;
    let w = 0.92, h = 0.92;
    if (asp) {
      // crop w/h in normalized coords: (w*nat.w)/(h*nat.h)=asp
      h = (w * imgAspect) / asp;
      if (h > 0.92) { h = 0.92; w = (h * asp) / imgAspect; }
    }
    w /= z; h /= z;
    return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
  };

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const nat = { w: img.naturalWidth, h: img.naturalHeight };
      setNatural(nat);
      setCrop(fitCrop(PRESETS[kind][0].aspect, nat));
    };
    img.src = imgSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgSrc]);

  const choosePreset = (key) => {
    setPreset(key);
    setZoom(1); setPan({ x: 0, y: 0 });
    setCrop(fitCrop(PRESETS[kind].find((p) => p.key === key)?.aspect, natural));
  };
  const changeZoom = (z) => {
    setZoom(z);
    if (z <= 1) setPan({ x: 0, y: 0 });
  };

  const pointer = (e, mode) => {
    e.preventDefault();
    dragRef.current = { mode, sx: e.clientX, sy: e.clientY, crop: { ...crop }, pan: { ...pan } };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const d = dragRef.current, box = boxRef.current;
    if (!d || !box) return;
    const r = box.getBoundingClientRect();
    const dx = (e.clientX - d.sx) / r.width / zoom, dy = (e.clientY - d.sy) / r.height / zoom;
    if (d.mode === "pan") {
      const lim = Math.max(0, (zoom - 1) / 2);
      setPan({ x: clamp(d.pan.x + dx * zoom, -lim, lim), y: clamp(d.pan.y + dy * zoom, -lim, lim) });
    } else if (d.mode === "move") {
      setCrop({ ...d.crop, x: clamp(d.crop.x + dx, 0, 1 - d.crop.w), y: clamp(d.crop.y + dy, 0, 1 - d.crop.h) });
    } else {
      let w = clamp(d.crop.w + dx, 0.08, 1 - d.crop.x);
      let h = clamp(d.crop.h + dy, 0.08, 1 - d.crop.y);
      if (aspect && natural) {
        const imgAspect = natural.w / natural.h;
        const wFromY = (d.crop.h + dy) * aspect / imgAspect;
        if (Math.abs(wFromY - d.crop.w) > Math.abs(w - d.crop.w)) w = wFromY;
        const minW = Math.max(0.05, 0.05 * aspect / imgAspect);
        const maxW = Math.min(1 - d.crop.x, (1 - d.crop.y) * aspect / imgAspect);
        w = clamp(w, Math.min(minW, maxW), maxW);
        h = (w * imgAspect) / aspect;
      }
      setCrop({ ...d.crop, w, h });
    }
  };

  const rotate = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalHeight; c.height = img.naturalWidth;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.translate(c.width / 2, c.height / 2); ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      setZoom(1); setPan({ x: 0, y: 0 }); setImgSrc(c.toDataURL("image/png"));
    };
    img.src = imgSrc;
  };

  const trimWhite = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4;
        if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
      if (maxX < 0) return;
      const pad = 8;
      minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
      maxX = Math.min(c.width - 1, maxX + pad); maxY = Math.min(c.height - 1, maxY + pad);
      setPreset("free"); setZoom(1); setPan({ x: 0, y: 0 });
      setCrop({ x: minX / c.width, y: minY / c.height, w: (maxX - minX) / c.width, h: (maxY - minY) / c.height });
    };
    img.src = imgSrc;
  };

  const apply = () => {
    const img = new Image();
    img.onload = () => {
      const sx = crop.x * img.naturalWidth, sy = crop.y * img.naturalHeight;
      const sw = crop.w * img.naturalWidth, sh = crop.h * img.naturalHeight;
      const max = kind === "signature" ? 600 : 400;
      const scale = Math.min(1, max / Math.max(sw, sh));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(sw * scale));
      c.height = Math.max(1, Math.round(sh * scale));
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      onApply(kind === "signature" ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.85));
    };
    img.src = imgSrc;
  };

  const previewAspect = natural ? (crop.w * natural.w) / (crop.h * natural.h) : 1;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-label="ছবি এডিট">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold">{kind === "signature" ? "স্বাক্ষর এডিট করুন" : "ছবি এডিট করুন"}</h3>
          <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="rounded-full px-2 text-xl">✕</button>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {PRESETS[kind].map((p) => (
            <button key={p.key} type="button" onClick={() => choosePreset(p.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${preset === p.key ? "bg-emerald-600 text-white" : "border border-slate-300"}`}>{p.label}</button>
          ))}
          <button type="button" onClick={rotate} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold">↻ ঘোরান</button>
          {kind === "signature" && (
            <button type="button" onClick={trimWhite} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold">সাদা কিনারা কাটুন</button>
          )}
        </div>
        <div ref={boxRef} className="relative mx-auto touch-none select-none overflow-hidden rounded-xl bg-slate-100"
          style={{ aspectRatio: natural ? `${natural.w}/${natural.h}` : "4/3", width: natural ? `min(520px, 100%, calc(52vh * ${natural.w / natural.h}))` : "min(520px, 100%)" }}
          onPointerMove={move} onPointerUp={() => (dragRef.current = null)} onPointerCancel={() => (dragRef.current = null)}>
          <div className="absolute inset-0" style={{ transform: `translate(${pan.x * 100}%, ${pan.y * 100}%) scale(${zoom})`, transformOrigin: "center" }}
            onPointerDown={(e) => { if (zoom > 1) pointer(e, "pan"); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
            <div className="absolute touch-none cursor-move border-2 border-emerald-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
              style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
              onPointerDown={(e) => { e.stopPropagation(); pointer(e, "move"); }}>
              <div className="absolute -bottom-3 -right-3 h-7 w-7 touch-none cursor-nwse-resize rounded-full border-2 border-white bg-emerald-600"
                onPointerDown={(e) => { e.stopPropagation(); pointer(e, "resize"); }} />
            </div>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500">সবুজ বক্সটি টেনে সরান, কোণের গোল বাটন টেনে ছোট-বড় করুন। জুম বাড়ালে ছবি টেনে সরানো যাবে।</p>
        <div className="mt-3 flex items-center gap-3">
          <label className="text-sm font-semibold">জুম</label>
          <input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(e) => changeZoom(Number(e.target.value))} className="flex-1" />
          <span className="text-sm">{zoom.toFixed(2)}×</span>
        </div>
        <div className="mt-3 flex items-end gap-4">
          <div>
            <p className="mb-1 text-sm font-semibold">প্রিভিউ</p>
            <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-white" style={{ width: Math.min(120, 160 * previewAspect), aspectRatio: `${previewAspect}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgSrc} alt="" className="absolute max-w-none"
                style={{ width: `${100 / crop.w}%`, height: `${100 / crop.h}%`, left: `${(-crop.x / crop.w) * 100}%`, top: `${(-crop.y / crop.h) * 100}%` }} />
            </div>
          </div>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">বাতিল</button>
            <button type="button" onClick={apply} className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700">প্রয়োগ করুন</button>
          </div>
        </div>
      </div>
    </div>
  );
}
