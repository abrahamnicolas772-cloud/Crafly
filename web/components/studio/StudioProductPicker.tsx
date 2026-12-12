"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import type { StoredOptionSet } from "@/lib/settings-schema";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type Props = {
  open: boolean;
  products: StoredOptionSet[];
  selectedId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
};

export function StudioProductPicker({ open, products, selectedId, onClose, onSelect }: Props) {
  const t = useAppCopy();
  const [query, setQuery] = useState("");
  const visibleProducts = products.filter((item) => `${item.name} ${item.sku}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const close = useCallback(() => {
    setQuery("");
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close, open]);

  if (!open) return null;

  const fieldLabels = {
    image: t.studio.image,
    text: t.studio.text,
    dropdown: t.studio.options,
    checkbox: t.studio.extraPrint,
    color: t.studio.color,
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6">
      <button type="button" className="absolute inset-0 bg-black/75 backdrop-blur-sm" aria-label={t.studio.closePanel} onClick={close} />
      <section role="dialog" aria-modal="true" aria-label={t.studio.productPickerTitle} className="relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#244832]/[0.15] bg-[#f6faf7] shadow-[0_40px_140px_rgba(0,0,0,.7)]">
        <div className="flex flex-col gap-4 border-b border-[#244832]/[0.13] p-5 sm:flex-row sm:items-end sm:justify-between sm:px-7 sm:py-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#16803a]">CustomifyPro Studio · {t.studio.product}</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#14251a] sm:text-2xl">{t.studio.productPickerTitle}</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#294532]/55 sm:text-sm">{t.studio.productPickerBody}</p>
          </div>
          <div className="flex w-full shrink-0 items-center gap-3 sm:w-[300px]">
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#244832]/15 bg-[#edf4ee] px-3 focus-within:border-[#22c55e]/45">
              <Search size={15} className="shrink-0 text-[#294532]/45" />
              <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.studio.productPickerSearch} className="min-w-0 flex-1 bg-transparent text-xs text-[#14251a] outline-none placeholder:text-[#294532]/40" />
            </label>
            <button type="button" onClick={close} aria-label={t.studio.closePanel} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#244832]/15 text-[#294532]/65 transition hover:bg-[#e7f0e9] hover:text-[#14251a]">
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="studio-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {visibleProducts.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {visibleProducts.map((item) => {
                const choices = item.fields.find((field) => field.type === "dropdown")?.choices ?? [];
                const selected = item.id === selectedId;
                return (
                  <button key={item.id} type="button" onClick={() => { close(); onSelect(item.id); }} className={cn("group relative overflow-hidden rounded-2xl border text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#4ade80]/45 hover:bg-[#22c55e]/[0.035]", selected ? "border-[#4ade80]/50 bg-[#22c55e]/[0.06] ring-1 ring-[#4ade80]/20" : "border-[#244832]/[0.13] bg-[#f0f6f1]")}>
                    <div className="relative flex aspect-square max-h-56 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_70%,rgba(74,222,128,.12),transparent_65%),linear-gradient(135deg,#ffffff,#f0f6f1)]">
                      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
                      {/* eslint-disable-next-line @next/next/no-img-element */}<img src={item.mockupSrc} alt="" loading="lazy" decoding="async" className="relative z-10 h-[82%] w-[82%] object-contain drop-shadow-[0_18px_20px_rgba(0,0,0,.3)] transition duration-300 group-hover:scale-[1.04]" />
                      <span className={cn("absolute right-2 top-2 z-20 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-medium backdrop-blur-md sm:right-3 sm:top-3 sm:text-[10px]", item.active ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-100" : "border-[#244832]/15 bg-[#e6eee7] text-[#294532]/65")}>
                        {item.active ? <><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />{t.studio.productActive}</> : t.studio.productInactive}
                      </span>
                      {selected ? <span className="absolute left-2 top-2 z-20 grid h-6 w-6 place-items-center rounded-full bg-[#4ade80] text-[#07110a] shadow-lg sm:left-3 sm:top-3"><Check size={14} /></span> : null}
                    </div>
                    <div className="p-3 sm:p-4">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0"><h3 className="truncate text-xs font-semibold text-[#14251a] sm:text-sm">{item.name}</h3><p className="mt-1 truncate text-[9px] tracking-wide text-[#294532]/45 sm:text-[10px]">SKU · {item.sku || "—"}</p></div>
                        <ChevronDown size={14} className="-rotate-90 shrink-0 text-[#294532]/35 transition group-hover:translate-x-0.5 group-hover:text-[#16803a]" />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1">{item.fields.slice(0, 3).map((field) => <span key={field.type} className="rounded-md border border-[#244832]/[0.11] bg-[#edf4ee] px-1.5 py-1 text-[8px] text-[#294532]/55 sm:text-[9px]">{fieldLabels[field.type]}</span>)}</div>
                      {choices.length ? <div className="mt-2 flex flex-wrap gap-1">{choices.slice(0, 3).map((choice) => <span key={choice.label} className="rounded-md bg-[#22c55e]/[0.08] px-1.5 py-1 text-[8px] text-[#147a35] sm:text-[9px]">{choice.label}</span>)}</div> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : <p className="grid min-h-48 place-items-center text-center text-sm text-[#294532]/50">{t.studio.productPickerEmpty}</p>}
        </div>
        <div className="flex items-center justify-between border-t border-[#244832]/[0.13] px-5 py-3 sm:px-7"><p className="text-[10px] text-[#294532]/45">{t.studio.productCount(visibleProducts.length)}</p><span className="hidden text-[10px] text-[#294532]/40 sm:inline">CustomifyPro Studio</span></div>
      </section>
    </div>
  );
}
