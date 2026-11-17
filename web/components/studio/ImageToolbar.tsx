"use client";

import type { StudioPatch } from "@/components/studio/history";
import { patchLayers, selectedLayers } from "@/components/studio/layers";
import type { StudioState } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import { Copy, Crop, FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw, SlidersHorizontal, Trash2, WandSparkles } from "lucide-react";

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

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#29292E] bg-[#161619] px-2.5 text-[11px] hover:border-[#E11D48]/40 disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#29292E] bg-[#161619] p-2">
      <button type="button" className={btn} onClick={onAdjust} disabled={locked}>
        <WandSparkles className="h-3.5 w-3.5" />
        {t.studio.editImage}
      </button>
      <button type="button" className={btn} onClick={onCrop} disabled={locked}>
        <Crop className="h-3.5 w-3.5" />
        {t.studio.crop}
      </button>
      <button type="button" className={btn} onClick={() => rotate(90)} disabled={locked} aria-label={t.studio.rotateCw}>
        <RotateCw className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} onClick={() => rotate(-90)} disabled={locked} aria-label={t.studio.rotateCcw}>
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        className={cn(btn, layer.flipH && "border-[#E11D48]/50")}
        disabled={locked}
        onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipH: !layer.flipH }))}
      >
        <FlipHorizontal2 className="h-3.5 w-3.5" />
        {t.studio.flipH}
      </button>
      <button
        type="button"
        className={cn(btn, layer.flipV && "border-[#E11D48]/50")}
        disabled={locked}
        onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipV: !layer.flipV }))}
      >
        <FlipVertical2 className="h-3.5 w-3.5" />
        {t.studio.flipV}
      </button>
      <button type="button" className={btn} onClick={onAdjust} disabled={locked}>
        <SlidersHorizontal className="h-3.5 w-3.5" />
        {t.studio.adjustments}
      </button>
      <button type="button" className={btn} onClick={onReplace}>
        {t.studio.replace}
      </button>
      <button type="button" className={btn} onClick={onDuplicate}>
        <Copy className="h-3.5 w-3.5" />
        {t.studio.duplicate}
      </button>
      <button type="button" className={cn(btn, "text-red-200")} onClick={onDelete}>
        <Trash2 className="h-3.5 w-3.5" />
        {t.studio.delete}
      </button>
    </div>
  );
}
