"use client";

import {
  duplicateLayers,
  moveLayer,
  patchLayers,
  removeLayers,
  sideLayers,
  addTextLayer,
  zShift,
} from "@/components/studio/layers";
import type { StudioState } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import { Copy, Eye, EyeOff, Lock, Plus, Trash2, Unlock } from "lucide-react";
import { useState } from "react";

type Props = {
  state: StudioState;
  onChange: (fn: (current: StudioState) => StudioState, record?: boolean) => void;
  lockAll: boolean;
};

export function LayersPanel({ state, onChange, lockAll }: Props) {
  const t = useAppCopy();
  const [dragId, setDragId] = useState<string | null>(null);
  const rows = sideLayers(state).reverse();
  const hasSelection = state.selectedIds.length > 0;

  return (
    <section className="flex flex-col gap-3 px-1 py-3">
      <div>
        <h2 className="mt-1 text-lg font-semibold">{t.studio.layersTitle}</h2>
      </div>
      <div className="rounded-xl border border-[#dce2dd] bg-[#f5f7f5] px-3 py-2.5 text-sm text-[#59645d]/65">{t.studio.background}</div>
      {!rows.length ? (
        <div className="rounded-xl border border-dashed border-[#244832]/[0.18] bg-[#f8faf8] px-4 py-5 text-center">
          <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.07] text-[#16803a]"><Plus size={17} /></span>
          <p className="mt-3 text-sm font-medium text-[#253029]/90">{t.studio.noLayers}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#59645d]/55">{t.studio.noLayersBody}</p>
          <button type="button" disabled={lockAll} onClick={() => onChange((current) => addTextLayer(current))} className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#22c55e]/25 bg-[#22c55e]/[0.08] px-3 text-xs font-medium text-[#147a35] transition hover:bg-[#22c55e]/15">
            <Plus size={14} />{t.studio.addFirstText}
          </button>
        </div>
      ) : null}
      <ul className="flex flex-col gap-1">
        {rows.map((layer, visualIndex) => {
          const selected = state.selectedIds.includes(layer.id);
          return (
            <li key={layer.id}>
              <div
                draggable
                onDragStart={() => setDragId(layer.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (!dragId) return;
                  const from = state.layers.findIndex((item) => item.id === dragId);
                  const to = state.layers.findIndex((item) => item.id === rows[visualIndex].id);
                  if (from >= 0) onChange((current) => moveLayer(current, dragId, to));
                  setDragId(null);
                }}
                onClick={(event) => {
                  onChange((current) => ({
                    ...current,
                    selectedIds: event.shiftKey
                      ? current.selectedIds.includes(layer.id)
                        ? current.selectedIds.filter((id) => id !== layer.id)
                        : [...current.selectedIds, layer.id]
                      : [layer.id],
                  }));
                }}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
                  event.preventDefault();
                  onChange((current) => ({ ...current, selectedIds: event.shiftKey ? Array.from(new Set([...current.selectedIds, layer.id])) : [layer.id] }));
                }}
                tabIndex={0}
                role="group"
                aria-label={layer.name}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-2 py-2 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-[#4ade80]/70",
                  selected ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dce2dd] bg-[#f5f7f5]",
                )}
              >
                <input
                  value={layer.name}
                  aria-label={t.studio.rename}
                  onClick={(event) => event.stopPropagation()}
                  disabled={layer.locked || lockAll}
                  onFocus={() => onChange((current) => ({ ...current }))}
                  onChange={(event) => {
                    const name = event.target.value;
                    onChange((current) => patchLayers(current, [layer.id], { name }), false);
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-[#dce2dd]"
                  aria-label={layer.visible ? t.studio.hide : t.studio.show}
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange((current) => patchLayers(current, [layer.id], { visible: !layer.visible }));
                  }}
                >
                  {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  disabled={lockAll}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-[#dce2dd] disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label={layer.locked ? t.studio.unlock : t.studio.lock}
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange((current) => patchLayers(current, [layer.id], { locked: !layer.locked }));
                  }}
                >
                  {layer.locked || lockAll ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" disabled={!hasSelection} className="rounded-lg border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-35" onClick={() => onChange((current) => zShift(current, current.selectedIds, "forward"))}>
          {t.studio.forward}
        </button>
        <button type="button" disabled={!hasSelection} className="rounded-lg border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-35" onClick={() => onChange((current) => zShift(current, current.selectedIds, "backward"))}>
          {t.studio.backward}
        </button>
        <button type="button" disabled={!hasSelection} className="rounded-lg border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-35" onClick={() => onChange((current) => zShift(current, current.selectedIds, "front"))}>
          {t.studio.toFront}
        </button>
        <button type="button" disabled={!hasSelection} className="rounded-lg border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-35" onClick={() => onChange((current) => zShift(current, current.selectedIds, "back"))}>
          {t.studio.toBack}
        </button>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!hasSelection}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-[#dce2dd] text-xs"
          onClick={() => onChange((current) => duplicateLayers(current, current.selectedIds))}
        >
          <Copy className="h-3.5 w-3.5" />
          {t.studio.duplicate}
        </button>
        <button
          type="button"
          disabled={!hasSelection}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 text-xs text-red-700"
          onClick={() => onChange((current) => removeLayers(current, current.selectedIds))}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t.studio.delete}
        </button>
      </div>
    </section>
  );
}
