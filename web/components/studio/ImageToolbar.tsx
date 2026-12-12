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

  const btn = "grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-transparent text-[#294532]/65 transition hover:border-[#22c55e]/25 hover:bg-[#22c55e]/[0.08] hover:text-[#147a35] disabled:opacity-35";

  return (
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-2xl border border-[#244832]/[0.13] bg-white/95 px-2 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,.16)]">
      <span className="mr-0.5 hidden max-w-[100px] truncate rounded-lg border border-[#244832]/[0.11] bg-[#eef5ef] px-2 py-1.5 text-[10px] font-medium text-[#294532]/60 sm:block">{t.studio.image}</span>
      <div className="flex items-center gap-0.5 rounded-xl border border-[#244832]/[0.11] bg-[#edf4ee] p-0.5">
        <button type="button" title={t.studio.presets.natural} aria-label={t.studio.presets.natural} className={btn} onClick={() => onChange((current) => patchLayers(current, [layer.id], IMAGE_PRESETS.natural))} disabled={locked}><WandSparkles className="h-4 w-4" /></button>
        <button type="button" title={t.studio.crop} aria-label={t.studio.crop} className={btn} onClick={onCrop} disabled={locked}><Crop className="h-4 w-4" /></button>
        <button type="button" title={t.studio.adjustments} aria-label={t.studio.adjustments} className={btn} onClick={onAdjust} disabled={locked}><SlidersHorizontal className="h-4 w-4" /></button>
      </div>
      <span className="mx-1 h-5 w-px bg-[#e1ece3]" />
      <div className="flex items-center gap-0.5 rounded-xl border border-[#244832]/[0.11] bg-[#edf4ee] p-0.5">
        <button type="button" title={t.studio.rotateCw} className={btn} onClick={() => rotate(90)} disabled={locked} aria-label={t.studio.rotateCw}><RotateCw className="h-4 w-4" /></button>
        <button type="button" title={t.studio.rotateCcw} className={btn} onClick={() => rotate(-90)} disabled={locked} aria-label={t.studio.rotateCcw}><RotateCcw className="h-4 w-4" /></button>
        <button type="button" className={cn(btn, layer.flipH && "border-[#22c55e]/35 bg-[#22c55e]/10 text-[#16803a]")} title={t.studio.flipH} aria-label={t.studio.flipH} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipH: !layer.flipH }))}><FlipHorizontal2 className="h-4 w-4" /></button>
        <button type="button" className={cn(btn, layer.flipV && "border-[#22c55e]/35 bg-[#22c55e]/10 text-[#16803a]")} title={t.studio.flipV} aria-label={t.studio.flipV} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { flipV: !layer.flipV }))}><FlipVertical2 className="h-4 w-4" /></button>
      </div>
      <span className="mx-1 h-5 w-px bg-[#e1ece3]" />
      <div className="ml-auto flex items-center gap-0.5 rounded-xl border border-[#244832]/[0.11] bg-[#edf4ee] p-0.5">
        <button type="button" title={t.studio.replace} aria-label={t.studio.replace} className={btn} onClick={onReplace} disabled={locked}><ImagePlus className="h-4 w-4" /></button>
        <button type="button" title={t.studio.duplicate} aria-label={t.studio.duplicate} className={btn} onClick={onDuplicate} disabled={locked}><Copy className="h-4 w-4" /></button>
        <button type="button" title={t.studio.delete} aria-label={t.studio.delete} className={cn(btn, "text-red-200/65 hover:border-red-400/25 hover:bg-red-400/[0.06] hover:text-red-100")} onClick={onDelete} disabled={locked}><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
