"use client";

import { fitImageForPrint, ingestImageFile, uploadPrintQuality, IMAGE_PRESETS } from "@/components/studio/image-edit";
import type { StudioPatch } from "@/components/studio/history";
import { addClipartLayer, changePrintSide, patchLayers, sideLayers, upsertImage, upsertText } from "@/components/studio/layers";
import { allowedFonts, fieldOf, filterText, textMax, type StudioConfig } from "@/components/studio/studio-config";
import { STUDIO_FONTS, STUDIO_FONT_WEIGHTS, STUDIO_OPTIONS, type PrintSide, type StudioFontId, type StudioState } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import type { OptionFieldConfig } from "@/lib/settings-schema";
import { ChevronDown, ImagePlus, Layers3, Type, Shapes, SlidersHorizontal, Search, X } from "lucide-react";
import { useRef, useState } from "react";

type Props = {
  state: StudioState;
  onChange: StudioPatch;
  config: StudioConfig;
};

function ToolSection({ title, icon: Icon, children, open, onToggle }: { title: string; icon: typeof ImagePlus; children: React.ReactNode; open: boolean; onToggle: () => void }) {
  return (
    <section className={cn("group overflow-hidden rounded-xl border bg-white transition-colors", open ? "border-[#22c55e]/35 shadow-[0_5px_18px_rgba(34,197,94,.07)]" : "border-[#b9dfc4]/70 hover:border-[#22c55e]/35")}>
      <button type="button" aria-expanded={open} onClick={onToggle} className={cn("flex min-h-11 w-full cursor-pointer items-center gap-2.5 px-3 py-3 text-left text-sm font-semibold text-[#26382c] transition", open ? "bg-[#effaf2] hover:bg-[#e9f8ed]" : "hover:bg-[#f3fbf5]")}>
        <span className={cn("grid h-7 w-7 place-items-center rounded-lg transition-colors", open ? "bg-[#22c55e] text-white shadow-[0_3px_9px_rgba(34,197,94,.22)]" : "bg-[#e9f8ed] text-[#16803a]")}><Icon size={15} /></span>
        <span className="flex-1">{title}</span>
        <ChevronDown size={14} className={cn("text-[#16803a]/60 transition", open && "rotate-180 text-[#16803a]")} />
      </button>
      {open ? <div className="space-y-3 border-t border-[#d9efdf] px-3 py-3">{children}</div> : null}
    </section>
  );
}

export function ToolPanel({ state, onChange, config }: Props) {
  const t = useAppCopy();
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [searchTools, setSearchTools] = useState("");
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imageField = fieldOf(config, "image");
  const dropdownField = fieldOf(config, "dropdown");
  const maxChars = textMax(config);
  const fonts = allowedFonts(config);
  const activeText = sideLayers(state).find((layer) => state.selectedIds.includes(layer.id) && layer.kind === "text")
    ?? sideLayers(state).find((layer) => layer.kind === "text");
  const formats = (imageField?.fileTypes ?? config.settings.allowedFormats).map((item) => (item === "jpg" ? "jpeg" : item));
  const accept = formats.map((item) => `image/${item}`).join(",");
  const maxMb = imageField?.maxFileMb ?? config.settings.maxFileMb;

  async function applyFile(file: File | undefined) {
    if (!file || !imageField) return;
    setProgress(0);
    const result = await ingestImageFile(file, maxMb, imageField.fileTypes ?? config.settings.allowedFormats, setProgress);
    setProgress(null);
    if (!result.ok) {
      setError(
        result.error === "format"
          ? t.studio.formats((imageField.fileTypes ?? config.settings.allowedFormats).join(", ").toUpperCase())
          : result.error === "size"
            ? t.studio.tooHeavy(maxMb)
            : t.studio.invalidImage,
      );
      return;
    }
    const quality = uploadPrintQuality(result.asset, config.settings);
    if (!quality || !quality.acceptable) {
      setError(quality
        ? t.studio.uploadResolutionError(result.asset.naturalWidth, result.asset.naturalHeight, Math.floor(quality.dpi), quality.required, quality.minWidth, quality.minHeight)
        : t.studio.invalidImage);
      // Keep the image available for editing; production quality is checked at export.
    } else {
      setError(null);
    }
    onChange((current) => {
      const next = upsertImage(current, result.asset);
      const layer = next.layers.find(item => next.selectedIds.includes(item.id) && item.kind === "image");
      const fit = layer && fitImageForPrint(layer, config.settings);
      return layer && fit ? patchLayers(next, [layer.id], { ...fit, ...IMAGE_PRESETS.natural }) : next;
    });
  }

  function extraLabel(cost: number) {
    return cost ? <span className="ml-2 text-xs text-[#59645d]/55">{t.studio.extra(cost)}</span> : null;
  }

  function renderField(field: OptionFieldConfig, index: number) {
    if (field.type === "image") {
      return (
        <div key={`image-${index}`} className="space-y-2">
          <div
            role="button"
            tabIndex={0}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              void applyFile(event.dataTransfer.files[0]);
            }}
            onClick={(event) => {
              if (event.target !== imageInputRef.current) imageInputRef.current?.click();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                imageInputRef.current?.click();
              }
            }}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80]/70",
              dragOver ? "border-[#22c55e] bg-[#22c55e]/15" : state.imageName ? "border-[#22c55e]/25 bg-[#22c55e]/[0.055] hover:border-[#22c55e]/45" : "border-dashed border-[#d8dfd9] bg-[#f5f7f5] hover:border-[#244832]/30",
            )}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#22c55e]/15 bg-[#22c55e]/[0.08] text-[#16803a]"><ImagePlus className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              {state.imageName ? <><span className="block truncate text-xs font-medium text-[#253029]/95">{state.imageName}</span><span className="mt-1 block text-[10px] text-[#16803a]/75">{t.studio.replace}</span></> : <><span className="block text-xs font-medium">{t.studio.drop}</span><span className="mt-1 block text-[10px] text-[#59645d]/55">{config.settings.dpi} DPI · max {maxMb} Mo{field.required ? ` · ${t.studio.requiredMark}` : ""}</span></>}
              {extraLabel(field.extraCost)}
            </span>
            <input
              ref={imageInputRef}
              type="file"
              accept={accept}
              className="sr-only"
              onChange={(event) => {
                void applyFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
          {progress !== null ? (
            <p className="mt-2 text-xs text-[#59645d]/60">
              {t.studio.uploading} {progress}%
            </p>
          ) : null}
          {error ? <p role="status" className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{error}</p> : null}
        </div>
      );
    }

    if (field.type === "text") {
      return (
        <div key={`text-${index}`} className="block text-sm">
          <label htmlFor={`studio-text-${index}`}>
            {t.studio.text}
            {field.required ? <span className="ml-1 text-[#59645d]/50">({t.studio.requiredMark})</span> : null}
            {extraLabel(field.extraCost)}
          </label>
          <div className="mt-1.5 flex h-10 items-center rounded-xl border border-[#dce2dd] bg-[#f3f5f3] pr-1.5 transition focus-within:border-[#22c55e]/50">
            <input
              id={`studio-text-${index}`}
              value={state.text}
              maxLength={maxChars}
              required={field.required}
              onChange={(event) => {
                const text = filterText(event.target.value, config.optionSet.charWhitelist).slice(0, maxChars);
                onChange((current) => upsertText(current, text));
              }}
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
            />
            {state.text ? <button type="button" aria-label="Clear text" title="Clear text" onClick={() => onChange((current) => upsertText(current, ""))} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#59645d]/50 transition hover:bg-[#e9ede9] hover:text-[#18221b]"><X size={14} /></button> : null}
          </div>
          <span className="mt-1 block text-right text-[10px] text-[#59645d]/50">
            {state.text.length}/{maxChars}
          </span>
        </div>
      );
    }

    if (field.type === "dropdown") {
      const choices = field.choices?.length ? field.choices : null;
      if (choices) {
        return (
          <fieldset key={`dropdown-${index}`}>
            <legend className="text-sm">{t.studio.options}</legend>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {choices.map((option, choiceIndex) => (
                <button
                  key={`${option.label}-${choiceIndex}`}
                  type="button"
                  onClick={() => onChange((current) => ({ ...current, choiceIndex }))}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-left text-xs",
                    state.choiceIndex === choiceIndex ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dce2dd] bg-[#f5f7f5] hover:bg-[#eef2ef]",
                  )}
                >
                  {option.label}
                  {option.extra ? <span className="ml-2 text-xs text-[#59645d]/55">{t.studio.extra(option.extra)}</span> : null}
                </button>
              ))}
            </div>
          </fieldset>
        );
      }
      return (
        <fieldset key={`dropdown-${index}`}>
          <legend className="text-sm">{t.studio.cut}</legend>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
            {STUDIO_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange((current) => ({ ...current, optionId: option.id }))}
                className={cn(
                  "rounded-xl border px-2.5 py-2 text-left text-xs",
                  state.optionId === option.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dce2dd] bg-[#f5f7f5] hover:bg-[#eef2ef]",
                )}
              >
                {option.label}
                {option.extra ? <span className="ml-2 text-xs text-[#59645d]/55">{t.studio.extra(option.extra)}</span> : null}
              </button>
            ))}
          </div>
        </fieldset>
      );
    }

    if (field.type === "checkbox") {
      return (
        <label key={`checkbox-${index}`} className="flex items-center gap-2 rounded-xl border border-[#dce2dd] bg-[#f5f7f5] px-3 py-3 text-sm">
          <input
            type="checkbox"
            checked={state.extraPrint}
            onChange={(event) => onChange((current) => ({ ...current, extraPrint: event.target.checked }))}
            className="accent-[#22c55e]"
          />
          {t.studio.extraPrint}
          <span className="ml-auto text-xs text-[#59645d]/55">{t.studio.extra(field.extraCost)}</span>
        </label>
      );
    }

    return (
      <label key={`color-${index}`} className="block text-sm">
        {t.studio.textColor}
        {extraLabel(field.extraCost)}
        <div className="mt-2 flex items-center gap-3">
          <input
            type="color"
            value={state.color}
            onChange={(event) =>
              onChange((current) => {
                const textId = sideLayers(current).find((layer) => layer.id === current.selectedIds[0] && layer.kind === "text")?.id
                  ?? sideLayers(current).find((layer) => layer.kind === "text")?.id;
                const next = { ...current, color: event.target.value };
                return textId ? patchLayers(next, [textId], { color: event.target.value }) : next;
              })
            }
            className="h-10 w-14 cursor-pointer rounded-lg border border-[#dce2dd] bg-transparent"
          />
          <span className="text-xs uppercase tracking-wide text-[#59645d]/60">{state.color}</span>
        </div>
      </label>
    );
  }

  const hasText = Boolean(fieldOf(config, "text"));
  const query = searchTools.trim().toLocaleLowerCase();
  const matches = (value: string) => !query || value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(query.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  const describeField = (field: OptionFieldConfig) => {
    if (field.type === "image") return `${t.studio.image} upload photo import`;
    if (field.type === "text") return `${t.studio.text} name message custom`;
    if (field.type === "dropdown") return `${t.studio.options} ${t.studio.cut} ${field.choices?.map((choice) => choice.label).join(" ") ?? ""}`;
    if (field.type === "checkbox") return t.studio.extraPrint;
    return t.studio.textColor;
  };
  const allFields = config.optionSet.fields.map((field, index) => ({ field, index }));
  const contentFields = allFields.filter(({ field }) => field.type === "image" && (matches(describeField(field)) || matches(t.studio.basicTools)));
  const typographyFields = allFields.filter(({ field }) => (field.type === "text" || field.type === "color") && (matches(describeField(field)) || matches(t.studio.typographyTools)));
  const structureFields = allFields.filter(({ field }) => (field.type === "dropdown" || field.type === "checkbox") && (matches(describeField(field)) || matches(t.studio.structureTools)));
  const mediaQueryMatch = !query || matches(t.studio.mediaTools) || matches(t.studio.cliparts) || config.settings.cliparts.some((art) => matches(art.name));
  const showBasic = contentFields.length > 0;
  const showTypography = typographyFields.length > 0 || (hasText && (!query || matches(t.studio.typographyTools) || matches(t.studio.font) || STUDIO_FONTS.some((font) => fonts.includes(font.id) && matches(font.label)) || config.settings.customFonts.some((font) => matches(font.name))));
  const optionMatches = !dropdownField && STUDIO_OPTIONS.some((option) => matches(option.label));
  const showPrintZones = !query || matches(t.studio.structureTools) || matches(t.studio.zone) || matches(t.studio.front) || matches(t.studio.back) || matches(t.studio.sleeve);
  const showStructure = !query || matches(t.studio.structureTools) || structureFields.length > 0 || matches(t.studio.zone) || matches(t.studio.cut) || optionMatches;

  return (
    <section className="flex flex-col gap-2">
      <div className="px-1 pb-1">
        <div className="flex items-center justify-between">
          <div><h2 className="text-sm font-semibold">{t.studio.customize}</h2></div>
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-[#22c55e]/25 bg-[#e9f8ed] text-[#16803a]"><SlidersHorizontal size={15} /></span>
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-[#59645d]/50">{t.studio.instructions}</p>
      </div>

      <label className="flex h-10 items-center gap-2 rounded-xl border border-[#c9e5d0] bg-[#f3fbf5] px-3 text-[#16803a]/65 transition focus-within:border-[#22c55e]/60 focus-within:bg-white focus-within:text-[#16803a] focus-within:shadow-[0_0_0_3px_rgba(34,197,94,.09)]">
        <Search size={15} className="shrink-0" />
        <input value={searchTools} onChange={(event) => setSearchTools(event.target.value)} placeholder={t.studio.searchTools} aria-label={t.studio.searchTools} className="min-w-0 flex-1 bg-transparent text-sm text-[#18221b] outline-none placeholder:text-[#59645d]/45" />
        {searchTools ? <button type="button" onClick={() => setSearchTools("")} aria-label={t.studio.clearSearch} className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[#59645d]/50 hover:bg-[#e9ede9] hover:text-[#18221b]"><X size={13} /></button> : null}
      </label>

      {showBasic ? <ToolSection title={t.studio.basicTools} icon={ImagePlus} open={openSections[t.studio.basicTools] ?? (!query || matches(t.studio.basicTools))} onToggle={() => setOpenSections((current) => ({ ...current, [t.studio.basicTools]: !(current[t.studio.basicTools] ?? (!query || matches(t.studio.basicTools))) }))}>
        {contentFields.map(({ field, index }) => renderField(field, index))}
      </ToolSection> : null}

      {showTypography ? (
        <ToolSection title={t.studio.typographyTools} icon={Type} open={openSections[t.studio.typographyTools] ?? Boolean(query)} onToggle={() => setOpenSections((current) => ({ ...current, [t.studio.typographyTools]: !(current[t.studio.typographyTools] ?? Boolean(query)) }))}>
          {typographyFields.map(({ field, index }) => renderField(field, index))}
          {hasText ? <div className="border-t border-[#e5e9e5] pt-3">
            <p className="mb-2 text-xs font-medium text-[#59645d]/65">{t.studio.font}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {STUDIO_FONTS.filter((font) => fonts.includes(font.id) && (matches(font.label) || matches(t.studio.font) || matches(t.studio.typographyTools) || !query)).map((font) => (
                <button key={font.id} type="button" onClick={() => onChange((current) => {
                  const textId = sideLayers(current).find((layer) => layer.id === current.selectedIds[0] && layer.kind === "text")?.id
                    ?? sideLayers(current).find((layer) => layer.kind === "text")?.id;
                  const selectedText = current.layers.find((layer) => layer.id === textId);
                  const fontWeight = font.id === "montserrat" ? selectedText?.fontWeight ?? current.fontWeight : 400;
                  const next = { ...current, fontId: font.id as StudioFontId, customFontId: null, fontWeight, textBold: false };
                  return textId ? patchLayers(next, [textId], { fontId: font.id, customFontId: null, fontWeight, bold: false }) : next;
                })} className={cn("flex min-h-14 flex-col items-start justify-center gap-0.5 rounded-xl border px-2.5 py-1.5", !(activeText?.customFontId ?? state.customFontId) && (activeText?.fontId ?? state.fontId) === font.id ? "border-[#22c55e]/45 bg-[#22c55e]/[0.08]" : "border-[#dce2dd] bg-[#f8faf8] hover:bg-[#eef2ef]")}>
                  <span className="text-[10px] text-[#59645d]/55">{font.label}</span><span className="max-w-full truncate text-[13px] leading-tight text-[#253029]/90" style={{ fontFamily: font.family, fontWeight: activeText?.fontWeight ?? state.fontWeight }}>{font.preview}</span>
                </button>
              ))}
              {config.settings.customFonts.filter((font) => matches(font.name) || matches(t.studio.font) || matches(t.studio.typographyTools) || !query).map((font) => (
                <button key={font.id} type="button" onClick={() => onChange((current) => {
                  const textId = sideLayers(current).find((layer) => layer.id === current.selectedIds[0] && layer.kind === "text")?.id
                    ?? sideLayers(current).find((layer) => layer.kind === "text")?.id;
                  const next = { ...current, customFontId: font.id };
                  return textId ? patchLayers(next, [textId], { customFontId: font.id }) : next;
                })} className={cn("min-h-14 rounded-xl border px-2.5 py-2 text-left text-xs", (activeText?.customFontId ?? state.customFontId) === font.id ? "border-[#22c55e]/45 bg-[#22c55e]/[0.08]" : "border-[#dce2dd] bg-[#f8faf8]")}>{font.name}</button>
              ))}
            </div>
            {(activeText?.fontId ?? state.fontId) === "montserrat" && !(activeText?.customFontId ?? state.customFontId) ? <label className="mt-3 block text-xs text-[#59645d]/65">
              <span className="flex items-center justify-between"><span>{t.studio.fontWeight}</span><span className="tabular-nums text-[#3c473f]/85">{activeText?.fontWeight ?? state.fontWeight}</span></span>
              <input type="range" min={100} max={900} step={100} value={activeText?.fontWeight ?? state.fontWeight} onChange={(event) => {
                const fontWeight = Number(event.target.value);
                onChange((current) => {
                  const textId = sideLayers(current).find((layer) => layer.id === current.selectedIds[0] && layer.kind === "text")?.id
                    ?? sideLayers(current).find((layer) => layer.kind === "text")?.id;
                  const next = { ...current, fontWeight, bold: false };
                  return textId ? patchLayers(next, [textId], { fontWeight, bold: false }) : next;
                });
              }} className="mt-2 w-full accent-[#22c55e]" />
              <span className="flex justify-between text-[10px] text-[#59645d]/45"><span>{STUDIO_FONT_WEIGHTS[0].label}</span><span>{STUDIO_FONT_WEIGHTS[4].label}</span><span>{STUDIO_FONT_WEIGHTS[8].label}</span></span>
            </label> : null}
          </div> : null}
        </ToolSection>
      ) : null}

      {showStructure ? <ToolSection title={t.studio.structureTools} icon={Layers3} open={openSections[t.studio.structureTools] ?? Boolean(query)} onToggle={() => setOpenSections((current) => ({ ...current, [t.studio.structureTools]: !(current[t.studio.structureTools] ?? Boolean(query)) }))}>
        {structureFields.map(({ field, index }) => renderField(field, index))}
        {!dropdownField && (!query || optionMatches || matches(t.studio.cut) || matches(t.studio.structureTools)) ? (
          <fieldset>
          <legend className="text-sm">{t.studio.cut}</legend>
          <div className="mt-2 grid gap-2">
            {STUDIO_OPTIONS.filter((option) => !query || matches(option.label) || matches(t.studio.structureTools) || matches(t.studio.cut)).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange((current) => ({ ...current, optionId: option.id }))}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-sm",
                  state.optionId === option.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dce2dd] bg-[#f5f7f5] hover:bg-[#eef2ef]",
                )}
              >
                {option.label}
                {option.extra ? <span className="ml-2 text-xs text-[#59645d]/55">{t.studio.extra(option.extra)}</span> : null}
              </button>
            ))}
          </div>
          </fieldset>
        ) : null}

        {showPrintZones ? <fieldset>
        <legend className="text-xs font-medium text-[#59645d]/65">{t.studio.zone}</legend>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {(
            [
              ["front", t.studio.front, config.settings.printFront],
              ["back", t.studio.back, config.settings.printBack],
              ["sleeve", t.studio.sleeve, config.settings.printSleeve],
            ] as const
          )
            .filter(([, , enabled]) => enabled)
            .map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChange((current) => changePrintSide(current, id as PrintSide))}
                className={cn(
                  "rounded-lg border px-2 py-2 text-center text-xs",
                  state.printSide === id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-[#dce2dd] bg-[#f5f7f5]",
                )}
              >
                {label}
              </button>
            ))}
        </div>
        </fieldset> : null}
      </ToolSection> : null}

      {mediaQueryMatch && config.settings.cliparts.length ? (
        <ToolSection title={t.studio.mediaTools} icon={Shapes} open={openSections[t.studio.mediaTools] ?? Boolean(query)} onToggle={() => setOpenSections((current) => ({ ...current, [t.studio.mediaTools]: !(current[t.studio.mediaTools] ?? Boolean(query)) }))}>
          {config.settings.cliparts.length ? <div>
            <p className="mb-2 text-xs font-medium text-[#59645d]/60">{t.studio.cliparts}</p>
            <div className="flex flex-wrap gap-2">
            {config.settings.cliparts.filter((art) => matches(art.name) || matches(t.studio.cliparts) || matches(t.studio.mediaTools) || !query).map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => onChange((current) => addClipartLayer(current, art.id, art.name))}
                className="rounded-lg border border-[#dce2dd] px-2.5 py-1.5 text-xs hover:border-[#22c55e]"
              >
                {art.name}
              </button>
            ))}
            </div>
          </div> : null}
        </ToolSection>
      ) : null}
      {query && !showBasic && !showTypography && !showStructure && !(mediaQueryMatch && config.settings.cliparts.length) ? <p className="rounded-xl border border-[#e3e8e3] bg-[#f8faf8] px-3 py-4 text-center text-xs text-[#59645d]/55">{t.studio.noToolsFound}</p> : null}
    </section>
  );
}
