"use client";

import { AdjustmentsPanel, ImageQualityCard } from "@/components/studio/AdjustmentsPanel";
import { analyzeImageQuality, fitImageForPrint, ingestImageFile } from "@/components/studio/image-edit";
import {
  alignLayers,
  distributeLayers,
  duplicateLayers,
  groupSelected,
  layerOverflow,
  patchLayers,
  removeLayers,
  selectedLayers,
  ungroupSelected,
} from "@/components/studio/layers";
import { fieldOf, type StudioConfig } from "@/components/studio/studio-config";
import { STUDIO_FONTS, STUDIO_FONT_WEIGHTS, type StudioState, type TextAlign } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import { AlignCenter, AlignLeft, AlignRight, Copy, Maximize2, Scan, Trash2 } from "lucide-react";
import { useRef } from "react";

type Props = {
  state: StudioState;
  config: StudioConfig;
  onChange: (fn: (current: StudioState) => StudioState, record?: boolean) => void;
  onBeginHistory: () => void;
  onReplaceFile: (file: File) => Promise<void>;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <dt className="text-[#59645d]/60">{label}</dt>
      <dd className="truncate text-right">{value}</dd>
    </div>
  );
}

export function personalizationComplete(state: StudioState, config: StudioConfig) {
  if (fieldOf(config, "image")?.required && !state.imageSrc) return false;
  if (fieldOf(config, "text")?.required && !state.text.trim()) return false;
  return true;
}

export function PropertiesPanel({ state, config, onChange, onBeginHistory, onReplaceFile }: Props) {
  const t = useAppCopy();
  const fileRef = useRef<HTMLInputElement>(null);
  const zones = [
    { id: "front" as const, on: config.settings.printFront, label: t.studio.front },
    { id: "back" as const, on: config.settings.printBack, label: t.studio.back },
    { id: "sleeve" as const, on: config.settings.printSleeve, label: t.studio.sleeve },
  ].filter((item) => item.on);
  const complete = personalizationComplete(state, config);
  const sku = config.optionSet.sku || config.settings.sku || "—";
  const selected = selectedLayers(state);
  const locked = config.optionSet.lockLayers || selected.some((layer) => layer.locked);
  const overflow = selected.some(layerOverflow);

  function AlignRow() {
    return (
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#dce2dd] bg-[#f5f7f5] p-1.5">
        {(["left", "centerX", "right", "top", "centerY", "bottom"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            disabled={locked}
            className="rounded-lg border border-transparent bg-[#f8faf8] py-2 text-[10px] text-[#59645d]/75 transition hover:border-[#dce2dd] hover:text-[#18221b] disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onChange((current) => alignLayers(current, current.selectedIds, mode))}
          >
            {mode === "left"
              ? t.studio.alignLeft
              : mode === "centerX"
                ? t.studio.alignCenterH
                : mode === "right"
                  ? t.studio.alignRight
                  : mode === "top"
                    ? t.studio.alignTop
                    : mode === "centerY"
                      ? t.studio.alignCenterV
                      : t.studio.alignBottom}
          </button>
        ))}
      </div>
    );
  }

  if (selected.length > 1) {
    return (
      <aside className="flex flex-col gap-4 px-1 py-3">
        <div>
          <h2 className="mt-1 text-lg font-semibold">{t.studio.multiSelect}</h2>
        </div>
        <AlignRow />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={locked} className="rounded-xl border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40" onClick={() => onChange((current) => distributeLayers(current, current.selectedIds, "h"))}>
            {t.studio.distributeH}
          </button>
          <button type="button" disabled={locked} className="rounded-xl border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40" onClick={() => onChange((current) => distributeLayers(current, current.selectedIds, "v"))}>
            {t.studio.distributeV}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={locked} className="rounded-xl border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40" onClick={() => onChange((current) => groupSelected(current))}>
            {t.studio.group}
          </button>
          <button type="button" disabled={locked} className="rounded-xl border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40" onClick={() => onChange((current) => ungroupSelected(current))}>
            {t.studio.ungroup}
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={locked} className="h-10 flex-1 rounded-xl border border-[#dce2dd] text-xs disabled:cursor-not-allowed disabled:opacity-40" onClick={() => onChange((current) => duplicateLayers(current, current.selectedIds))}>
            {t.studio.duplicate}
          </button>
          <button type="button" disabled={locked} className="h-10 flex-1 rounded-xl border border-red-200 bg-red-50 text-xs text-red-700 disabled:cursor-not-allowed disabled:opacity-40" onClick={() => onChange((current) => removeLayers(current, current.selectedIds))}>
            {t.studio.delete}
          </button>
        </div>
      </aside>
    );
  }

  if (selected[0] && (selected[0].kind === "image" || selected[0].kind === "clipart" || selected[0].kind === "shape")) {
    const layer = selected[0];
    const resizeToArea = (fill: boolean) => {
      const width = Math.max(0.01, layer.w);
      const height = Math.max(0.01, layer.h);
      const scale = (fill ? Math.max : Math.min)(0.96 / width, 0.96 / height);
      onChange((current) => patchLayers(current, [layer.id], {
        x: 0.5, y: 0.5, w: width * scale, h: height * scale, rotation: 0, keepAspect: true,
      }));
    };
    return (
      <aside className="flex flex-col gap-4 px-1 py-3">
        <div>
          <h2 className="mt-1 text-lg font-semibold">{layer.kind === "clipart" ? t.studio.cliparts : t.studio.image}</h2>
        </div>
        {locked ? <p className="text-xs text-[#59645d]/60">{t.studio.lockedHint}</p> : null}
        {layer.kind === "shape" && <label className="flex items-center justify-between rounded-xl border border-[#dce2dd] bg-[#f8faf8] px-3 py-2 text-xs text-[#365344]">
          {t.studio.color}
          <input type="color" value={layer.color} disabled={locked} onChange={(event) => onChange(current => patchLayers(current, [layer.id], { color: event.target.value }))} className="h-7 w-9 cursor-pointer rounded-md border border-[#c8dfd0] bg-white" />
        </label>}
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t.studio.zone}>
          <button type="button" disabled={locked} onClick={() => resizeToArea(false)} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-2 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-40">
            <Scan size={15} /> {t.studio.fitArtwork}
          </button>
          <button type="button" disabled={locked} onClick={() => resizeToArea(true)} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-2 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50 disabled:opacity-40" title={t.studio.fillArtworkHint}>
            <Maximize2 size={15} /> {t.studio.fillArtwork}
          </button>
        </div>
        {overflow ? <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{t.studio.overflowWarn}</p> : null}
        <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-2.5 text-xs text-[#59645d]/75">
          {t.studio.width}
          <input
            type="number"
            min={config.optionSet.scaleMin}
            max={config.optionSet.scaleMax}
            step={0.05}
            disabled={locked}
            value={Number(layer.w.toFixed(2))}
            onPointerDown={onBeginHistory}
            onChange={(event) => {
              const w = Number(event.target.value);
              const h = layer.keepAspect ? w * (layer.h / Math.max(0.05, layer.w)) : layer.h;
              onChange((current) => patchLayers(current, [layer.id], { w, h }), false);
            }}
            className="mt-1.5 h-9 w-full rounded-lg border border-[#dce2dd] bg-[#ffffff] px-2.5 text-xs text-[#18221b] outline-none focus:border-[#22c55e]/40"
          />
        </label>
        <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-2.5 text-xs text-[#59645d]/75">
          {t.studio.height}
          <input
            type="number"
            min={config.optionSet.scaleMin}
            max={config.optionSet.scaleMax}
            step={0.05}
            disabled={locked}
            value={Number(layer.h.toFixed(2))}
            onPointerDown={onBeginHistory}
            onChange={(event) => {
              const h = Number(event.target.value);
              const w = layer.keepAspect ? h * (layer.w / Math.max(0.05, layer.h)) : layer.w;
              onChange((current) => patchLayers(current, [layer.id], { w, h }), false);
            }}
            className="mt-1.5 h-9 w-full rounded-lg border border-[#dce2dd] bg-[#ffffff] px-2.5 text-xs text-[#18221b] outline-none focus:border-[#22c55e]/40"
          />
        </label>
        <fieldset className="rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-2.5">
          <legend className="px-1 text-xs text-[#59645d]/75">{t.studio.position}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block text-sm">
              X
              <input
                type="number"
                step={0.01}
                disabled={locked}
                value={Number(layer.x.toFixed(2))}
                onPointerDown={onBeginHistory}
                onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { x: Number(event.target.value) }), false)}
                className="mt-1.5 h-9 w-full rounded-lg border border-[#dce2dd] bg-[#ffffff] px-2.5 text-xs text-[#18221b] outline-none focus:border-[#22c55e]/40"
              />
            </label>
            <label className="block text-sm">
              Y
              <input
                type="number"
                step={0.01}
                disabled={locked}
                value={Number(layer.y.toFixed(2))}
                onPointerDown={onBeginHistory}
                onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { y: Number(event.target.value) }), false)}
                className="mt-1.5 h-9 w-full rounded-lg border border-[#dce2dd] bg-[#ffffff] px-2.5 text-xs text-[#18221b] outline-none focus:border-[#22c55e]/40"
              />
            </label>
          </div>
        </fieldset>
        {layer.kind === "image" ? (
          <label className="flex items-center gap-2 rounded-xl border border-[#e3e8e3] bg-[#f8faf8] px-3 py-2.5 text-xs text-[#59645d]/75">
            <input
              type="checkbox"
              checked={layer.keepAspect}
              onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { keepAspect: event.target.checked }))}
              className="accent-[#22c55e]"
            />
            {t.studio.keepRatio}
          </label>
        ) : null}
        {config.optionSet.rotateEnabled ? (
          <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3 text-xs text-[#59645d]/75">
            {t.studio.rotation} {Math.round(layer.rotation)}°
            <input
              type="range"
              min={-180}
              max={180}
              disabled={locked}
              value={layer.rotation}
              onPointerDown={onBeginHistory}
              onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { rotation: Number(event.target.value) }), false)}
              className="mt-2 w-full accent-[#22c55e]"
            />
          </label>
        ) : null}
        <AlignRow />
        {layer.kind === "image" ? (
          <>
            <AdjustmentsPanel layer={layer} onChange={onChange} onBeginHistory={onBeginHistory} />
            {(() => {
              const report = analyzeImageQuality(layer, config.settings);
              if (!report) return null;
              const label =
                report.level === "excellent"
                  ? t.studio.qualityExcellent
                  : report.level === "good"
                    ? t.studio.qualityGood
                    : report.level === "low"
                      ? t.studio.qualityLow
                      : t.studio.qualityCritical;
              return (
                <div className="space-y-2">
                <ImageQualityCard
                  level={report.level}
                  lines={[
                    t.studio.quality,
                    label,
                    t.studio.qualityDpi(report.effectiveDpi, report.requiredDpi),
                    t.studio.qualityPixels(report.pixelW, report.pixelH),
                    t.studio.qualityPrint(report.printWcm, report.printHcm),
                  ]}
                />
                <button type="button" disabled={locked || !fitImageForPrint(layer, config.settings)}
                  className="w-full rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
                  onClick={() => {
                    const fit = fitImageForPrint(layer, config.settings);
                    if (fit) onChange(current => patchLayers(current, [layer.id], fit));
                  }}>
                  {t.studio.fitPrintQuality}
                </button>
                <p className="text-xs text-[#59645d]">{t.studio.fitPrintHint}</p>
                </div>
              );
            })()}
          </>
        ) : null}
        {layer.kind === "image" ? (
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onReplaceFile(file);
            }}
          />
        ) : null}
        <div className="grid grid-cols-3 gap-2">
          {layer.kind === "image" ? (
            <button type="button" disabled={locked} className="rounded-xl border border-[#dce2dd] py-2 text-xs hover:bg-[#e9ede9] disabled:cursor-not-allowed disabled:opacity-40" onClick={() => fileRef.current?.click()}>
              {t.studio.replace}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            disabled={locked}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#dce2dd] py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onChange((current) => duplicateLayers(current, [layer.id]))}
          >
            <Copy className="h-3.5 w-3.5" />
            {t.studio.duplicate}
          </button>
          <button
            type="button"
            disabled={locked}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onChange((current) => removeLayers(current, [layer.id]))}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.studio.delete}
          </button>
        </div>
      </aside>
    );
  }

  if (selected[0]?.kind === "text") {
    const layer = selected[0];
    const fonts = fieldOf(config, "text")?.fonts ?? STUDIO_FONTS.map((font) => font.id);
    const aligns: { id: TextAlign; icon: typeof AlignLeft; label: string }[] = [
      { id: "left", icon: AlignLeft, label: t.studio.alignLeft },
      { id: "center", icon: AlignCenter, label: t.studio.alignCenter },
      { id: "right", icon: AlignRight, label: t.studio.alignRight },
    ];
    return (
      <aside className="flex flex-col gap-4 px-1 py-3">
        <div>
          <h2 className="mt-1 text-lg font-semibold">{t.studio.text}</h2>
        </div>
        {overflow ? <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{t.studio.overflowWarn}</p> : null}
        <fieldset className="rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-2.5">
          <legend className="px-1 text-xs text-[#59645d]/75">{t.studio.font}</legend>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {STUDIO_FONTS.filter((font) => fonts.includes(font.id)).map((font) => (
              <button
                key={font.id}
                type="button"
                disabled={locked}
                onClick={() => onChange((current) => patchLayers(current, [layer.id], { fontId: font.id, customFontId: null, fontWeight: font.id === "montserrat" ? current.fontWeight : 400, bold: false }))}
                className={cn("min-w-0 truncate rounded-lg border px-2 py-2 text-left text-[11px] transition", layer.fontId === font.id && !layer.customFontId ? "border-[#22c55e]/45 bg-[#22c55e]/[0.09] text-[#126f31]" : "border-[#e3e8e3] bg-[#f8faf8] text-[#3c473f]/80 hover:bg-[#eef2ef]")}
                style={{ fontFamily: font.family, fontWeight: layer.fontWeight }}
              >
                {font.label}<span className="ml-2 text-xs text-[#59645d]/50">{font.preview}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {layer.fontId === "montserrat" && !layer.customFontId ? (
          <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3 text-xs text-[#59645d]/75">
            <span className="flex items-center justify-between"><span>{t.studio.fontWeight}</span><span className="text-xs tabular-nums text-[#59645d]/60">{STUDIO_FONT_WEIGHTS.find((weight) => weight.value === layer.fontWeight)?.label ?? layer.fontWeight}</span></span>
            <input
              type="range"
              min={100}
              max={900}
              step={100}
              value={layer.fontWeight}
              disabled={locked}
              onPointerDown={onBeginHistory}
              onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { fontWeight: Number(event.target.value), bold: false }), false)}
              className="mt-2 w-full accent-[#22c55e]"
            />
            <span className="flex justify-between text-[10px] text-[#59645d]/45"><span>{STUDIO_FONT_WEIGHTS[0].label}</span><span>{STUDIO_FONT_WEIGHTS[4].label}</span><span>{STUDIO_FONT_WEIGHTS[8].label}</span></span>
          </label>
        ) : null}
        <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3 text-xs text-[#59645d]/75">
          {t.studio.fontSize}
          <input
            type="range"
            min={config.settings.minFontPx}
            max={120}
            disabled={locked}
            value={layer.fontSize}
            onPointerDown={onBeginHistory}
            onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { fontSize: Number(event.target.value) }), false)}
            className="mt-2 w-full accent-[#22c55e]"
          />
        </label>
        <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3 text-xs text-[#59645d]/75">
          {t.studio.color}
          <input
            type="color"
            disabled={locked}
            value={layer.color}
            onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { color: event.target.value }))}
            className="mt-2 h-9 w-full cursor-pointer rounded-lg border border-[#dce2dd] bg-[#ffffff] p-1"
          />
        </label>
        <div className="flex gap-1 rounded-xl border border-[#dce2dd] bg-[#f5f7f5] p-1.5">
          <button
            type="button"
            disabled={locked}
            className={cn("h-9 flex-1 rounded-lg border border-transparent text-sm font-bold transition", layer.bold ? "border-[#22c55e]/35 bg-[#22c55e]/15 text-[#147a35]" : "text-[#59645d]/75 hover:bg-[#eef2ef]")}
            onClick={() => onChange((current) => patchLayers(current, [layer.id], { bold: !layer.bold }))}
          >
            B
          </button>
          <button
            type="button"
            disabled={locked}
            className={cn("h-9 flex-1 rounded-lg border border-transparent text-sm italic transition", layer.italic ? "border-[#22c55e]/35 bg-[#22c55e]/15 text-[#147a35]" : "text-[#59645d]/75 hover:bg-[#eef2ef]")}
            onClick={() => onChange((current) => patchLayers(current, [layer.id], { italic: !layer.italic }))}
          >
            I
          </button>
        </div>
        <div className="flex gap-1 rounded-xl border border-[#dce2dd] bg-[#f5f7f5] p-1.5">
          {aligns.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                aria-label={item.label}
                className={cn("grid h-9 flex-1 place-items-center rounded-lg border border-transparent transition", layer.align === item.id ? "border-[#22c55e]/35 bg-[#22c55e]/15 text-[#147a35]" : "text-[#59645d]/70 hover:bg-[#eef2ef]")}
                onClick={() => onChange((current) => patchLayers(current, [layer.id], { align: item.id }))}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
        <label className="block rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3 text-xs text-[#59645d]/75">
          {t.studio.rotation} {Math.round(layer.rotation)}°
          <input
            type="range"
            min={-180}
            max={180}
            disabled={locked}
            value={layer.rotation}
            onPointerDown={onBeginHistory}
            onChange={(event) => onChange((current) => patchLayers(current, [layer.id], { rotation: Number(event.target.value) }), false)}
            className="mt-2 w-full accent-[#22c55e]"
          />
        </label>
        <AlignRow />
      </aside>
    );
  }

  return (
    <aside className="flex flex-col gap-4 px-1 py-3">
      <div>
        <h2 className="mt-1 text-lg font-semibold">{config.optionSet.name}</h2>
      </div>
      <dl className="space-y-3 rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3">
        <Row label={t.studio.product} value={config.optionSet.name} />
        <Row label={t.studio.sku} value={sku} />
      </dl>
      <p className="rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3 text-xs leading-relaxed text-[#59645d]/65">{t.studio.instructions}</p>
      <div className="rounded-xl border border-[#e3e8e3] bg-[#f8faf8] p-3">
        <p className="text-xs uppercase tracking-wide text-[#59645d]/50">{t.studio.zones}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {zones.map((zone) => (
            <span
              key={zone.id}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs",
                state.printSide === zone.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dce2dd] text-[#59645d]/65",
              )}
            >
              {zone.label}
            </span>
          ))}
        </div>
      </div>
      <p className={cn("rounded-xl border px-3 py-2.5 text-xs", complete ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-[#dce2dd] bg-[#f8faf8] text-[#59645d]/70")}>
        {complete ? t.studio.statusReady : t.studio.statusIncomplete}
      </p>
    </aside>
  );
}

export async function replaceStudioImage(file: File, maxMb: number, formats: string[]) {
  const result = await ingestImageFile(file, maxMb, formats);
  if (!result.ok) return { ok: false as const, error: result.error };
  return { ok: true as const, file: result.asset };
}
