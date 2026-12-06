"use client";

import type { StudioPatch } from "@/components/studio/history";
import { patchLayers, selectedLayers } from "@/components/studio/layers";
import type { StudioState } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import { Copy, Crop, FlipHorizontal2, FlipVertical2, ImagePlus, RotateCcw, RotateCw, SlidersHorizontal, Trash2, WandSparkles } from "lucide-react";

type Props = {
  state: StudioState;
  locked: boolean;
  onChange: StudioPatch;
  onCrop: () => void;
  onAdjust: () => void;
  onReplace: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

export function ImageToolbar({ state, locked, onChange, onCrop, onAdjust, onReplace, onDuplicate, onDelete }: Props) {
  const t = useAppCopy();
  const layer = selectedLayers(state)[0];
  if (!layer || layer.kind !== "image") return null;

  function rotate(delta: number) {
    if (locked) return;
    onChange((current) =>
      patchLayers(current, [layer.id], { orient: (((layer.orient + delta) % 360) + 360) % 360 }),
    );
  }

  const btn = "grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-white/60 transition hover:border-[#22c55e]/35 hover:bg-[#22c55e]/[0.06] hover:text-white disabled:opacity-35";

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.07] bg-[#0e1210] p-1.5">
      <button type="button" title={t.studio.editImage} aria-label={t.studio.editImage} className={btn} onClick={onAdjust} disabled={locked}>
        <WandSparkles className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.crop} aria-label={t.studio.crop} className={btn} onClick={onCrop} disabled={locked}>
        <Crop className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.rotateCw} className={btn} onClick={() => rotate(90)} disabled={locked} aria-label={t.studio.rotateCw}>
        <RotateCw className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.rotateCcw} className={btn} onClick={() => rotate(-90)} disabled={locked} aria-label={t.studio.rotateCcw}>
        <RotateCcw className="h-4 w-4" />
      </button>
      <button
        type="button"
        className={cn(btn, layer.flipH && "border-[#22c55e]/50")}
        title={t.studio.flipH}
        aria-label={t.studio.flipH}
        disabled={locked}
        onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipH: !layer.flipH }))}
      >
        <FlipHorizontal2 className="h-4 w-4" />
      </button>
      <button
        type="button"
        className={cn(btn, layer.flipV && "border-[#22c55e]/50")}
        title={t.studio.flipV}
        aria-label={t.studio.flipV}
        disabled={locked}
        onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipV: !layer.flipV }))}
      >
        <FlipVertical2 className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.adjustments} aria-label={t.studio.adjustments} className={btn} onClick={onAdjust} disabled={locked}>
        <SlidersHorizontal className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.replace} aria-label={t.studio.replace} className={btn} onClick={onReplace}>
        <ImagePlus className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.duplicate} aria-label={t.studio.duplicate} className={btn} onClick={onDuplicate}>
        <Copy className="h-4 w-4" />
      </button>
      <button type="button" title={t.studio.delete} aria-label={t.studio.delete} className={cn(btn, "text-red-200/75 hover:border-red-400/25 hover:bg-red-400/[0.06] hover:text-red-100")} onClick={onDelete}>
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
