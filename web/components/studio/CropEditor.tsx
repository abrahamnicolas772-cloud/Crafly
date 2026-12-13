"use client";

import type { StudioLayer } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import { useEffect, useRef, useState } from "react";

type Crop = { x: number; y: number; w: number; h: number };
type Aspect = "free" | "square" | "portrait" | "landscape" | "custom";

type Props = {
  layer: StudioLayer;
  onApply: (crop: Crop, orient: number) => void;
  onClose: () => void;
};

export function CropEditor({ layer, onApply, onClose }: Props) {
  const t = useAppCopy();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const drag = useRef<{ mode: "move" | "nw" | "ne" | "sw" | "se"; ox: number; oy: number; start: Crop } | null>(null);
  const [crop, setCrop] = useState<Crop>({ x: layer.cropX, y: layer.cropY, w: layer.cropW, h: layer.cropH });
  const [aspect, setAspect] = useState<Aspect>("free");
  const [custom, setCustom] = useState(1.5);
  const [orient, setOrient] = useState(layer.orient);
  const [viewZoom, setViewZoom] = useState(1);

  const ratio = aspect === "square" ? 1 : aspect === "portrait" ? 3 / 4 : aspect === "landscape" ? 4 / 3 : aspect === "custom" ? custom : null;

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      paint();
    };
    img.src = layer.originalSrc || layer.src || "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer.originalSrc, layer.src]);

  function paint() {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !img || !ctx) return;
    const w = 720;
    const h = 520;
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight) * viewZoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((orient * Math.PI) / 180);
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
    const rx = dx + crop.x * dw;
    const ry = dy + crop.y * dh;
    const rw = crop.w * dw;
    const rh = crop.h * dh;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, w, h);
    ctx.clearRect(rx, ry, rw, rh);
    ctx.drawImage(img, crop.x * img.naturalWidth, crop.y * img.naturalHeight, crop.w * img.naturalWidth, crop.h * img.naturalHeight, rx, ry, rw, rh);
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.fillStyle = "#fff";
    for (const [hx, hy] of [
      [rx, ry],
      [rx + rw, ry],
      [rx, ry + rh],
      [rx + rw, ry + rh],
    ] as const) {
      ctx.fillRect(hx - 5, hy - 5, 10, 10);
    }
  }

  useEffect(() => {
    paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crop, orient, viewZoom]);

  function applyAspect(next: Crop) {
    if (!ratio) return next;
    const img = imgRef.current;
    const iw = img?.naturalWidth || 1;
    const ih = img?.naturalHeight || 1;
    let w = next.w;
    let h = (w * iw) / (ratio * ih);
    if (h > 1) {
      h = 1;
      w = (h * ratio * ih) / iw;
    }
    return { ...next, w: Math.min(1 - next.x, w), h: Math.min(1 - next.y, h) };
  }

  function start(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    const scale = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight) * viewZoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;
    const rx = dx + crop.x * dw;
    const ry = dy + crop.y * dh;
    const rw = crop.w * dw;
    const rh = crop.h * dh;
    const near = (x: number, y: number, tx: number, ty: number) => Math.hypot(x - tx, y - ty) < 14;
    let mode: NonNullable<typeof drag.current>["mode"] = "move";
    if (near(px, py, rx, ry)) mode = "nw";
    else if (near(px, py, rx + rw, ry)) mode = "ne";
    else if (near(px, py, rx, ry + rh)) mode = "sw";
    else if (near(px, py, rx + rw, ry + rh)) mode = "se";
    drag.current = { mode, ox: px, oy: py, start: crop };
  }

  function move(clientX: number, clientY: number) {
    const session = drag.current;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!session || !canvas || !img) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    const scale = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight) * viewZoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const nx = (px - session.ox) / dw;
    const ny = (py - session.oy) / dh;
    let next = { ...session.start };
    if (session.mode === "move") {
      next.x = Math.min(1 - next.w, Math.max(0, session.start.x + nx));
      next.y = Math.min(1 - next.h, Math.max(0, session.start.y + ny));
    } else {
      if (session.mode.includes("w")) {
        const x = Math.min(session.start.x + session.start.w - 0.05, Math.max(0, session.start.x + nx));
        next.w = session.start.w + (session.start.x - x);
        next.x = x;
      }
      if (session.mode.includes("e")) next.w = Math.min(1 - next.x, Math.max(0.05, session.start.w + nx));
      if (session.mode.includes("n")) {
        const y = Math.min(session.start.y + session.start.h - 0.05, Math.max(0, session.start.y + ny));
        next.h = session.start.h + (session.start.y - y);
        next.y = y;
      }
      if (session.mode.includes("s")) next.h = Math.min(1 - next.y, Math.max(0.05, session.start.h + ny));
      next = applyAspect(next);
    }
    setCrop(next);
  }

  const aspects: Aspect[] = ["free", "square", "portrait", "landscape", "custom"];

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-3 sm:p-4">
      <div className="studio-scroll studio-scroll-visible max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#dfe5df] bg-white p-3 shadow-2xl sm:p-4">
        <div className="sticky top-0 z-10 mb-3 flex items-center justify-between bg-white py-1">
          <h2 className="text-lg font-semibold">{t.studio.cropEditor}</h2>
          <button type="button" className="text-sm text-[#59645d]/60" onClick={onClose}>
            {t.studio.cancel}
          </button>
        </div>
        <canvas
          ref={canvasRef}
          className="block h-auto min-h-0 max-h-[min(48dvh,430px)] w-full cursor-move rounded-xl border border-[#dfe5df] object-contain"
          onMouseDown={(event) => start(event.clientX, event.clientY)}
          onMouseMove={(event) => {
            if (event.buttons === 1) move(event.clientX, event.clientY);
          }}
          onMouseUp={() => {
            drag.current = null;
          }}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {aspects.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAspect(id);
                setCrop((current) => applyAspect({ ...current }));
              }}
              className={cn("rounded-lg border px-3 py-1.5 text-xs", aspect === id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dfe5df]")}
            >
              {id === "free"
                ? t.studio.cropFree
                : id === "square"
                  ? t.studio.cropSquare
                  : id === "portrait"
                    ? t.studio.cropPortrait
                    : id === "landscape"
                      ? t.studio.cropLandscape
                      : t.studio.cropCustom}
            </button>
          ))}
          {aspect === "custom" ? (
            <input
              type="number"
              min={0.3}
              max={3}
              step={0.05}
              value={custom}
              onChange={(event) => setCustom(Number(event.target.value))}
              className="h-8 w-20 rounded-lg border border-[#dfe5df] bg-[#ffffff] px-2 text-xs"
            />
          ) : null}
        </div>
        <label className="mt-3 block text-xs text-[#59645d]/70">
          {t.studio.zoom}
          <input type="range" min={0.6} max={2} step={0.05} value={viewZoom} onChange={(event) => setViewZoom(Number(event.target.value))} className="mt-1 w-full accent-[#22c55e]" />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="h-10 rounded-xl border border-[#dfe5df] px-4 text-sm" onClick={() => setOrient((value) => (value + 90) % 360)}>
            {t.studio.rotateCw}
          </button>
          <button
            type="button"
            className="h-10 rounded-xl border border-[#dfe5df] px-4 text-sm"
            onClick={() => {
              setCrop({ x: 0, y: 0, w: 1, h: 1 });
              setOrient(0);
            }}
          >
            {t.studio.resetCrop}
          </button>
          <button type="button" className="ml-auto h-10 rounded-xl border border-[#dfe5df] px-4 text-sm" onClick={onClose}>
            {t.studio.cancel}
          </button>
          <button
            type="button"
            className="h-10 rounded-xl bg-[#22c55e] px-4 text-sm font-semibold"
            onClick={() => onApply(crop, orient)}
          >
            {t.studio.apply}
          </button>
        </div>
      </div>
    </div>
  );
}
