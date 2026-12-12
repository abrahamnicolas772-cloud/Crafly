"use client";

import { IMAGE_PRESETS } from "@/components/studio/image-edit";
import { patchLayers } from "@/components/studio/layers";
import type { ImagePresetId, StudioLayer } from "@/components/studio/types";
import type { StudioPatch } from "@/components/studio/history";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";

const KEYS = ["brightness", "contrast", "saturation", "exposure", "temperature", "opacity", "grayscale", "blur"] as const;

type Props = {
  layer: StudioLayer;
  onChange: StudioPatch;
  onBeginHistory: () => void;
};

export function AdjustmentsPanel({ layer, onChange, onBeginHistory }: Props) {
  const t = useAppCopy();

  function setKey(key: (typeof KEYS)[number], value: number, record = false) {
    onChange((current) => patchLayers(current, [layer.id], { [key]: value }), record);
  }

  const labels: Record<(typeof KEYS)[number], string> = {
    brightness: t.studio.brightness,
    contrast: t.studio.contrast,
    saturation: t.studio.saturation,
    exposure: t.studio.exposure,
    temperature: t.studio.temperature,
    opacity: t.studio.opacity,
    grayscale: t.studio.grayscale,
    blur: t.studio.blur,
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#d7e3da] bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t.studio.adjustments}</h3>
        <button
          type="button"
          className="text-xs text-[#294532]/60 hover:text-[#14251a]"
          onClick={() => onChange((current) => patchLayers(current, [layer.id], IMAGE_PRESETS.original))}
        >
          {t.studio.resetAll}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(IMAGE_PRESETS) as ImagePresetId[]).map((id) => (
          <button
            key={id}
            type="button"
            className="rounded-lg border border-[#d7e3da] px-2.5 py-1 text-[11px] hover:border-[#22c55e]/40"
            onClick={() => onChange((current) => patchLayers(current, [layer.id], IMAGE_PRESETS[id]))}
          >
            {t.studio.presets[id]}
          </button>
        ))}
      </div>
      {KEYS.map((key) => {
        const max = key === "opacity" || key === "grayscale" ? 1 : key === "blur" ? 8 : 100;
        const min = key === "opacity" || key === "grayscale" || key === "blur" ? 0 : -100;
        const step = max <= 1 ? 0.01 : key === "blur" ? 0.1 : 1;
        const value = layer[key];
        return (
          <label key={key} className="block text-xs text-[#203b29]/80">
            <span className="mb-1 flex justify-between">
              {labels[key]}
              <span className="text-[#294532]/50">{key === "opacity" || key === "grayscale" ? value.toFixed(2) : Math.round(value)}</span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              onPointerDown={onBeginHistory}
              onChange={(event) => setKey(key, Number(event.target.value))}
              className="w-full accent-[#22c55e]"
            />
            <button type="button" className={cn("mt-1 text-[10px] text-[#294532]/45")} onClick={() => setKey(key, key === "opacity" ? 1 : 0, true)}>
              {t.studio.resetOne}
            </button>
          </label>
        );
      })}
      <p className="text-[11px] text-[#294532]/45">{t.studio.bgRemovalSoon}</p>
    </div>
  );
}

export function ImageQualityCard({
  level,
  lines,
}: {
  level: "excellent" | "good" | "low" | "critical";
  lines: string[];
}) {
  const tone =
    level === "excellent"
      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
      : level === "good"
        ? "border-sky-400/30 bg-sky-500/10 text-sky-100"
        : level === "low"
          ? "border-amber-400/30 bg-amber-500/10 text-amber-100"
          : "border-red-400/30 bg-red-500/10 text-red-100";
  return (
    <div className={`space-y-1 rounded-xl border px-3 py-2 text-xs ${tone}`}>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}
