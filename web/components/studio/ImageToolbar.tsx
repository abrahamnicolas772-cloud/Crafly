"use client";

import type { StudioPatch } from "@/components/studio/history";
import { IMAGE_PRESETS } from "@/components/studio/image-edit";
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

  const btn = "grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-transparent text-white/75 transition hover:border-white/15 hover:bg-white/[0.12] hover:text-white disabled:opacity-35";

  return (
      <div className="studio-format-bar flex min-h-11 flex-wrap items-center gap-1.5 rounded-2xl border border-[#d4e2d8] bg-white px-2 py-1.5 shadow-[0_4px_16px_rgba(24,55,35,.06)]">
      <span className="mr-0.5 hidden max-w-[100px] truncate rounded-lg border border-white/15 bg-white/[0.08] px-2 py-1.5 text-[10px] font-semibold text-[#bce8c8] sm:block">{t.studio.image}</span>
      <div className="flex items-center gap-0.5 rounded-xl border border-white/15 bg-white/[0.06] p-0.5">
        <button type="button" title={t.studio.presets.natural} aria-label={t.studio.presets.natural} className={btn} onClick={() => onChange((current) => patchLayers(current, [layer.id], IMAGE_PRESETS.natural))} disabled={locked}><WandSparkles className="h-4 w-4" /></button>
        <button type="button" title={t.studio.crop} aria-label={t.studio.crop} className={btn} onClick={onCrop} disabled={locked}><Crop className="h-4 w-4" /></button>
        <button type="button" title={t.studio.adjustments} aria-label={t.studio.adjustments} className={btn} onClick={onAdjust} disabled={locked}><SlidersHorizontal className="h-4 w-4" /></button>
      </div>
      <span className="mx-1 h-5 w-px bg-white/20" />
      <div className="flex items-center gap-0.5 rounded-xl border border-white/15 bg-white/[0.06] p-0.5">
        <button type="button" title={t.studio.rotateCw} className={btn} onClick={() => rotate(90)} disabled={locked} aria-label={t.studio.rotateCw}><RotateCw className="h-4 w-4" /></button>
        <button type="button" title={t.studio.rotateCcw} className={btn} onClick={() => rotate(-90)} disabled={locked} aria-label={t.studio.rotateCcw}><RotateCcw className="h-4 w-4" /></button>
        <button type="button" className={cn(btn, layer.flipH && "border-[#4ade80]/35 bg-[#4ade80]/20 text-[#86efac]")} title={t.studio.flipH} aria-label={t.studio.flipH} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipH: !layer.flipH }))}><FlipHorizontal2 className="h-4 w-4" /></button>
        <button type="button" className={cn(btn, layer.flipV && "border-[#4ade80]/35 bg-[#4ade80]/20 text-[#86efac]")} title={t.studio.flipV} aria-label={t.studio.flipV} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipV: !layer.flipV }))}><FlipVertical2 className="h-4 w-4" /></button>
      </div>
      <span className="mx-1 h-5 w-px bg-white/20" />
      <div className="ml-auto flex items-center gap-0.5 rounded-xl border border-white/15 bg-white/[0.06] p-0.5">
        <button type="button" title={t.studio.replace} aria-label={t.studio.replace} className={btn} onClick={onReplace} disabled={locked}><ImagePlus className="h-4 w-4" /></button>
        <button type="button" title={t.studio.duplicate} aria-label={t.studio.duplicate} className={btn} onClick={onDuplicate} disabled={locked}><Copy className="h-4 w-4" /></button>
        <button type="button" title={t.studio.delete} aria-label={t.studio.delete} className={cn(btn, "text-red-700/70 hover:border-red-200 hover:bg-red-50 hover:text-red-800")} onClick={onDelete} disabled={locked}><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
