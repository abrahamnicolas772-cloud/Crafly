"use client";

import { duplicateLayers, patchLayers, removeLayers } from "@/components/studio/layers";
import { STUDIO_FONTS, type StudioLayer, type StudioState, type TextAlign } from "@/components/studio/types";
import { cn } from "@/lib/cn";
import { AlignCenter, AlignLeft, AlignRight, Copy, Italic, Trash2, Type } from "lucide-react";
import { useState } from "react";

type Props = {
  layer: StudioLayer;
  locked: boolean;
  onChange: (fn: (current: StudioState) => StudioState, record?: boolean) => void;
  onBegin: () => void;
};

export function TextToolbar({ layer, locked, onChange, onBegin }: Props) {
  const [sizeInput, setSizeInput] = useState<string | null>(null);
  const alignments: { value: TextAlign; icon: typeof AlignLeft; label: string }[] = [
    { value: "left", icon: AlignLeft, label: "Align left" },
    { value: "center", icon: AlignCenter, label: "Align center" },
    { value: "right", icon: AlignRight, label: "Align right" },
  ];

  return (
    <div className="studio-format-bar flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl border border-[#d4e2d8] bg-white p-2 shadow-[0_4px_16px_rgba(24,55,35,.06)]" aria-label="Text formatting toolbar">
      <span className="hidden items-center gap-1.5 rounded-lg border border-[#d4e2d8] bg-[#f1f8f3] px-2 py-2 text-[11px] font-semibold text-[#167342] md:inline-flex"><Type size={14} />Text</span>
      <input
        aria-label="Edit text"
        value={layer.text}
        placeholder="Enter text"
        disabled={locked}
        onFocus={onBegin}
        onChange={(event) => {
          const text = event.target.value;
          onChange((current) => patchLayers(current, [layer.id], { text }), false);
        }}
        className="h-9 min-w-28 flex-1 rounded-xl border border-[#d4e2d8] bg-[#f1f8f3] px-3 text-sm text-[#182d20] outline-none transition placeholder:text-[#496452]/55 focus:border-[#4ade80]/60 focus:bg-white/[0.12] disabled:opacity-50 sm:max-w-52"
      />
      <select
        aria-label="Font family"
        value={layer.fontId}
        disabled={locked}
        onChange={(event) => {
          const font = STUDIO_FONTS.find((item) => item.id === event.target.value);
          if (font) onChange((current) => patchLayers(current, [layer.id], { fontId: font.id, customFontId: null }));
        }}
        className="h-9 min-w-28 rounded-xl border border-[#d4e2d8] bg-[#e7f5eb] px-2.5 text-xs text-[#182d20] outline-none focus:border-[#4ade80]/60 disabled:opacity-50 [&>option]:bg-white [&>option]:text-[#182d20]"
      >
        {STUDIO_FONTS.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}
      </select>
      <label className="flex h-9 items-center gap-1.5 rounded-xl border border-[#d4e2d8] bg-[#f1f8f3] px-2 text-[11px] text-[#496452]" title="Font size">
        <span className="sr-only">Font size</span>
        <input
          aria-label="Font size"
          type="number"
          min={8}
          max={240}
          value={sizeInput ?? Math.round(layer.fontSize)}
          disabled={locked}
          onFocus={() => { onBegin(); setSizeInput(String(Math.round(layer.fontSize))); }}
          onBlur={() => {
            if (sizeInput !== null && sizeInput.trim() && Number.isFinite(Number(sizeInput))) {
              const fontSize = Math.min(240, Math.max(8, Number(sizeInput)));
              onChange((current) => patchLayers(current, [layer.id], { fontSize }), false);
            }
            setSizeInput(null);
          }}
          onChange={(event) => {
            const input = event.target.value;
            setSizeInput(input);
            const value = Number(input);
            if (input && value >= 8 && value <= 240) onChange((current) => patchLayers(current, [layer.id], { fontSize: value }), false);
          }}
          className="w-10 bg-transparent text-center text-xs text-[#182d20] outline-none disabled:opacity-50"
        />px
      </label>
      <label className="grid h-9 w-10 cursor-pointer place-items-center rounded-xl border border-[#d4e2d8] bg-[#f1f8f3]" title="Text color">
        <span className="sr-only">Text color</span>
        <input aria-label="Text color" type="color" value={layer.color} disabled={locked} onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { color: event.target.value }))} className="h-6 w-6 cursor-pointer rounded-md border-0 bg-transparent disabled:opacity-50" />
      </label>
      <div className="flex h-9 items-center rounded-xl border border-[#d4e2d8] bg-[#f4f8f5] p-0.5">
        {alignments.map(({ value, icon: Icon, label }) => (
          <button key={value} type="button" aria-label={label} aria-pressed={layer.align === value} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { align: value }))} className={cn("grid h-8 w-8 place-items-center rounded-lg transition", layer.align === value ? "bg-[#4ade80] text-[#052414]" : "text-[#31563e] hover:bg-[#dceee2] hover:text-[#0d4326]", "disabled:opacity-40")}><Icon size={15} /></button>
        ))}
      </div>
      <div className="flex items-center gap-0.5 rounded-xl border border-[#d4e2d8] bg-[#f4f8f5] p-0.5">
        <button type="button" aria-label="Toggle bold" aria-pressed={layer.bold} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { bold: !layer.bold }))} className={cn("grid h-8 w-8 place-items-center rounded-lg border border-transparent text-sm font-bold transition", layer.bold ? "border-[#4ade80]/35 bg-[#4ade80]/20 text-[#146c3a]" : "text-[#31563e] hover:bg-[#dceee2]", "disabled:opacity-40")}>B</button>
        <button type="button" aria-label="Toggle italic" aria-pressed={layer.italic} disabled={locked} onClick={() => onChange((current) => patchLayers(current, [layer.id], { italic: !layer.italic }))} className={cn("grid h-8 w-8 place-items-center rounded-lg border border-transparent transition", layer.italic ? "border-[#4ade80]/35 bg-[#4ade80]/20 text-[#146c3a]" : "text-[#31563e] hover:bg-[#dceee2]", "disabled:opacity-40")}><Italic size={15} /></button>
      </div>
      <div className="flex items-center gap-0.5 rounded-xl border border-[#d4e2d8] bg-[#f4f8f5] p-0.5">
        <button type="button" aria-label="Duplicate text" title="Duplicate text" disabled={locked} onClick={() => onChange((current) => duplicateLayers(current, [layer.id]))} className="grid h-8 w-8 place-items-center rounded-lg text-[#31563e] transition hover:bg-[#dceee2] hover:text-[#0d4326] disabled:opacity-40"><Copy size={15} /></button>
        <button type="button" aria-label="Delete text" title="Delete text" disabled={locked} onClick={() => onChange((current) => removeLayers(current, [layer.id]))} className="grid h-8 w-8 place-items-center rounded-lg text-[#a32e40] transition hover:bg-rose-400/15 hover:text-[#0d4326] disabled:opacity-40"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}
