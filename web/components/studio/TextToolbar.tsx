"use client";

import { duplicateLayers, patchLayers, removeLayers } from "@/components/studio/layers";
import { STUDIO_FONTS, type StudioLayer, type StudioState, type TextAlign } from "@/components/studio/types";
import { cn } from "@/lib/cn";
import { AlignCenter, AlignLeft, AlignRight, Copy, Italic, Trash2, Type } from "lucide-react";

type Props = {
  layer: StudioLayer;
  locked: boolean;
  onChange: (fn: (current: StudioState) => StudioState) => void;
};

export function TextToolbar({ layer, locked, onChange }: Props) {
  const alignments: { value: TextAlign; icon: typeof AlignLeft; label: string }[] = [
    { value: "left", icon: AlignLeft, label: "Align left" },
    { value: "center", icon: AlignCenter, label: "Align center" },
    { value: "right", icon: AlignRight, label: "Align right" },
  ];

  return (
    <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl border border-[#244832]/[0.14] bg-white/95 p-2 shadow-[0_12px_32px_rgba(0,0,0,.2)]" aria-label="Text formatting toolbar">
      <span className="hidden items-center gap-1.5 rounded-lg border border-[#244832]/[0.11] bg-[#eef5ef] px-2 py-2 text-[11px] font-medium text-[#294532]/60 md:inline-flex"><Type size={14} />Text</span>
      <input
        aria-label="Edit text"
        value={layer.text}
        disabled={locked}
        onChange={(event) => onChange((current) => event.target.value.trim() ? patchLayers(current, [layer.id], { text: event.target.value }) : removeLayers(current, [layer.id]))}
        className="h-9 min-w-28 flex-1 rounded-xl border border-[#244832]/15 bg-[#eaf2ec] px-3 text-sm text-[#14251a] outline-none transition placeholder:text-[#294532]/40 focus:border-[#22c55e]/50 disabled:opacity-50 sm:max-w-52"
      />
      <select
        aria-label="Font family"
        value={layer.fontId}
        disabled={locked}
        onChange={(event) => {
          const font = STUDIO_FONTS.find((item) => item.id === event.target.value);
          if (font) onChange((current) => patchLayers(current, [layer.id], { fontId: font.id, customFontId: null }));
        }}
        className="h-9 min-w-28 rounded-xl border border-[#244832]/15 bg-[#f6faf7] px-2.5 text-xs text-[#14251a] outline-none focus:border-[#22c55e]/50 disabled:opacity-50"
      >
        {STUDIO_FONTS.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}
      </select>
      <label className="flex h-9 items-center gap-1.5 rounded-xl border border-[#244832]/15 bg-[#eaf2ec] px-2 text-[11px] text-[#294532]/60" title="Font size">
        <span className="sr-only">Font size</span>
        <input
          aria-label="Font size"
          type="number"
          min={8}
          max={240}
          value={Math.round(layer.fontSize)}
          disabled={locked}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (Number.isFinite(value)) onChange((current) => patchLayers(current, [layer.id], { fontSize: Math.min(240, Math.max(8, value)) }));
          }}
          className="w-10 bg-transparent text-center text-xs text-[#14251a] outline-none disabled:opacity-50"
        />px
      </label>
      <label className="grid h-9 w-10 cursor-pointer place-items-center rounded-xl border border-[#244832]/15 bg-[#eaf2ec]" title="Text color">
        <span className="sr-only">Text color</span>
        <input aria-label="Text color" type="color" value={layer.color} disabled={locked} onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { color: event.target.value }))} className="h-6 w-6 cursor-pointer rounded-md border-0 bg-transparent disabled:opacity-50" />
      </label>
      <div className="flex h-9 items-center rounded-xl border border-[#244832]/[0.13] bg-[#edf4ee] p-0.5">
        {alignments.map(({ value, icon: Icon, label }) => (
          <button key={value} type="button" aria-label={label} aria-pressed={layer.align === value} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { align: value }))} className={cn("grid h-8 w-8 place-items-center rounded-lg transition", layer.align === value ? "bg-[#22c55e]/15 text-[#16803a]" : "text-[#294532]/60 hover:bg-[#e7f0e9] hover:text-[#14251a]", "disabled:opacity-40")}><Icon size={15} /></button>
        ))}
      </div>
      <div className="flex items-center gap-0.5 rounded-xl border border-[#244832]/[0.13] bg-[#edf4ee] p-0.5">
        <button type="button" aria-label="Toggle bold" aria-pressed={layer.bold} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { bold: !layer.bold }))} className={cn("grid h-8 w-8 place-items-center rounded-lg border border-transparent text-sm font-bold transition", layer.bold ? "border-[#22c55e]/30 bg-[#22c55e]/10 text-[#16803a]" : "text-[#294532]/70 hover:bg-[#e7f0e9]", "disabled:opacity-40")}>B</button>
        <button type="button" aria-label="Toggle italic" aria-pressed={layer.italic} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { italic: !layer.italic }))} className={cn("grid h-8 w-8 place-items-center rounded-lg border border-transparent transition", layer.italic ? "border-[#22c55e]/30 bg-[#22c55e]/10 text-[#16803a]" : "text-[#294532]/70 hover:bg-[#e7f0e9]", "disabled:opacity-40")}><Italic size={15} /></button>
      </div>
      <div className="flex items-center gap-0.5 rounded-xl border border-[#244832]/[0.13] bg-[#edf4ee] p-0.5">
        <button type="button" aria-label="Duplicate text" title="Duplicate text" disabled={locked} onClick={() => onChange((current) => duplicateLayers(current, [layer.id]))} className="grid h-8 w-8 place-items-center rounded-lg text-[#294532]/65 transition hover:bg-[#e7f0e9] hover:text-[#14251a] disabled:opacity-40"><Copy size={15} /></button>
        <button type="button" aria-label="Delete text" title="Delete text" disabled={locked} onClick={() => onChange((current) => removeLayers(current, [layer.id]))} className="grid h-8 w-8 place-items-center rounded-lg text-red-200/70 transition hover:bg-red-500/10 hover:text-red-100 disabled:opacity-40"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}
