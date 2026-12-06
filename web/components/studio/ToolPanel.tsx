"use client";

import { ingestImageFile } from "@/components/studio/image-edit";
import type { StudioPatch } from "@/components/studio/history";
import { addClipartLayer, patchLayers, upsertImage, upsertText } from "@/components/studio/layers";
import { allowedFonts, fieldOf, filterText, textMax, type StudioConfig } from "@/components/studio/studio-config";
import { STUDIO_FONTS, STUDIO_OPTIONS, type PrintSide, type StudioFontId, type StudioState } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import type { OptionFieldConfig } from "@/lib/settings-schema";
import { ChevronDown, ImagePlus } from "lucide-react";
import { useState } from "react";

type Props = {
  state: StudioState;
  onChange: StudioPatch;
  config: StudioConfig;
};

export function ToolPanel({ state, onChange, config }: Props) {
  const t = useAppCopy();
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const imageField = fieldOf(config, "image");
  const dropdownField = fieldOf(config, "dropdown");
  const maxChars = textMax(config);
  const fonts = allowedFonts(config);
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
    setError(null);
    onChange((current) => upsertImage(current, result.asset));
  }

  function extraLabel(cost: number) {
    return cost ? <span className="ml-2 text-xs text-white/45">{t.studio.extra(cost)}</span> : null;
  }

  function renderField(field: OptionFieldConfig, index: number) {
    if (field.type === "image") {
      return (
        <div key={`image-${index}`}>
          <label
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
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-3 py-4 text-center transition",
              dragOver ? "border-[#22c55e] bg-[#22c55e]/15" : "border-white/15 bg-white/[0.03] hover:border-white/30",
            )}
          >
            <ImagePlus className="h-5 w-5 text-[#22c55e]" />
            <span className="mt-1.5 text-xs font-medium">{t.studio.drop}</span>
            <span className="mt-1 text-[10px] text-white/45">
              {config.settings.dpi} DPI · max {maxMb} Mo
              {field.required ? ` · ${t.studio.requiredMark}` : ""}
            </span>
            {extraLabel(field.extraCost)}
            {state.imageName ? <span className="mt-2 truncate text-xs text-white/70">{state.imageName}</span> : null}
            <input
              type="file"
              accept={accept}
              className="sr-only"
              onChange={(event) => {
                void applyFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {progress !== null ? (
            <p className="mt-2 text-xs text-white/50">
              {t.studio.uploading} {progress}%
            </p>
          ) : null}
          {error ? <p className="mt-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-100">{error}</p> : null}
        </div>
      );
    }

    if (field.type === "text") {
      return (
        <label key={`text-${index}`} className="block text-sm">
          {t.studio.text}
          {field.required ? <span className="ml-1 text-white/40">({t.studio.requiredMark})</span> : null}
          {extraLabel(field.extraCost)}
          <input
            value={state.text}
            maxLength={maxChars}
            required={field.required}
            onChange={(event) =>
              onChange((current) =>
                upsertText(current, filterText(event.target.value, config.optionSet.charWhitelist).slice(0, maxChars)),
              )
            }
            className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#22c55e]/50"
          />
          <span className="mt-1 block text-right text-xs text-white/40">
            {state.text.length}/{maxChars}
          </span>
        </label>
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
                    state.choiceIndex === choiceIndex ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]",
                  )}
                >
                  {option.label}
                  {option.extra ? <span className="ml-2 text-xs text-white/45">{t.studio.extra(option.extra)}</span> : null}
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
                  state.optionId === option.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]",
                )}
              >
                {option.label}
                {option.extra ? <span className="ml-2 text-xs text-white/45">{t.studio.extra(option.extra)}</span> : null}
              </button>
            ))}
          </div>
        </fieldset>
      );
    }

    if (field.type === "checkbox") {
      return (
        <label key={`checkbox-${index}`} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm">
          <input
            type="checkbox"
            checked={state.extraPrint}
            onChange={(event) => onChange((current) => ({ ...current, extraPrint: event.target.checked }))}
            className="accent-[#22c55e]"
          />
          {t.studio.extraPrint}
          <span className="ml-auto text-xs text-white/45">{t.studio.extra(field.extraCost)}</span>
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
                const textId = current.layers.find((layer) => layer.kind === "text")?.id;
                const next = { ...current, color: event.target.value };
                return textId ? patchLayers(next, [textId], { color: event.target.value }) : next;
              })
            }
            className="h-10 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent"
          />
          <span className="text-xs uppercase tracking-wide text-white/50">{state.color}</span>
        </div>
      </label>
    );
  }

  const hasText = Boolean(fieldOf(config, "text"));

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-[#0e1310] p-3 shadow-[0_16px_40px_rgba(0,0,0,.14)]">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#22c55e]">{t.studio.tools}</p>
        <h2 className="mt-1 text-base font-semibold">{t.studio.customize}</h2>
        <p className="mt-1 text-[10px] leading-relaxed text-white/40">{t.studio.instructions}</p>
      </div>

      {config.optionSet.fields.map((field, index) => renderField(field, index))}

      {!dropdownField ? (
        <fieldset>
          <legend className="text-sm">{t.studio.cut}</legend>
          <div className="mt-2 grid gap-2">
            {STUDIO_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange((current) => ({ ...current, optionId: option.id }))}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-sm",
                  state.optionId === option.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]",
                )}
              >
                {option.label}
                {option.extra ? <span className="ml-2 text-xs text-white/45">{t.studio.extra(option.extra)}</span> : null}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className="text-xs font-medium text-white/55">{t.studio.zone}</legend>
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
                onClick={() => onChange((current) => ({ ...current, printSide: id as PrintSide }))}
                className={cn(
                  "rounded-lg border px-2 py-2 text-center text-xs",
                  state.printSide === id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-white/10 bg-white/[0.03]",
                )}
              >
                {label}
              </button>
            ))}
        </div>
      </fieldset>

      {config.settings.cliparts.length ? (
        <details className="group rounded-xl border border-white/[0.07] bg-black/15 px-3 py-2.5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-white/65">{t.studio.cliparts}<ChevronDown size={14} className="text-white/35 transition group-open:rotate-180" /></summary>
          <fieldset className="mt-2">
          <div className="flex flex-wrap gap-2">
            {config.settings.cliparts.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => onChange((current) => addClipartLayer(current, art.id, art.name))}
                className="rounded-lg border border-white/10 px-2 py-1 text-xs hover:border-[#22c55e]"
              >
                {art.name}
              </button>
            ))}
          </div>
          </fieldset>
        </details>
      ) : null}

      {hasText ? (
        <details className="group rounded-xl border border-white/[0.07] bg-black/15 px-3 py-2.5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-white/65">{t.studio.font}<ChevronDown size={14} className="text-white/35 transition group-open:rotate-180" /></summary>
          <fieldset className="mt-2">
          <div className="mt-2 grid gap-2">
            {STUDIO_FONTS.filter((font) => fonts.includes(font.id)).map((font) => (
              <button
                key={font.id}
                type="button"
                onClick={() =>
                  onChange((current) => {
                    const textId = current.layers.find((layer) => layer.kind === "text")?.id;
                    const next = { ...current, fontId: font.id as StudioFontId, customFontId: null };
                    return textId ? patchLayers(next, [textId], { fontId: font.id, customFontId: null }) : next;
                  })
                }
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3 py-2.5",
                  !state.customFontId && state.fontId === font.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]",
                )}
              >
                <span className="text-xs text-white/50">{font.label}</span>
                <span className="text-lg" style={{ fontFamily: font.family }}>
                  {font.preview}
                </span>
              </button>
            ))}
            {config.settings.customFonts.map((font) => (
              <button
                key={font.id}
                type="button"
                onClick={() =>
                  onChange((current) => {
                    const textId = current.layers.find((layer) => layer.kind === "text")?.id;
                    const next = { ...current, customFontId: font.id };
                    return textId ? patchLayers(next, [textId], { customFontId: font.id }) : next;
                  })
                }
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-sm",
                  state.customFontId === font.id ? "border-[#22c55e]/50 bg-[#22c55e]/15" : "border-white/10 bg-white/[0.03]",
                )}
              >
                {font.name}
              </button>
            ))}
          </div>
          </fieldset>
        </details>
      ) : null}
    </section>
  );
}
