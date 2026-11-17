"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { useStudioEditor } from "@/components/studio/history";
import { LayersPanel } from "@/components/studio/LayersPanel";
import { CropEditor } from "@/components/studio/CropEditor";
import { ImageToolbar } from "@/components/studio/ImageToolbar";
import { duplicateLayers, patchLayers, removeLayers, resetImageEdits, selectedLayers, syncLegacyFields, upsertImage } from "@/components/studio/layers";
import { PreviewCanvas } from "@/components/studio/PreviewCanvas";
import { PropertiesPanel, replaceStudioImage } from "@/components/studio/PropertiesPanel";
import { loadStudioConfig, type StudioConfig } from "@/components/studio/studio-config";
import { readStudioDraft, type StudioDraft } from "@/components/studio/studio-draft";
import { SummaryPanel } from "@/components/studio/SummaryPanel";
import { ToolPanel } from "@/components/studio/ToolPanel";
import { INITIAL_STUDIO } from "@/components/studio/types";
import { cn } from "@/lib/cn";
import { LayoutList, Settings2, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type MobileSheet = "tools" | "props" | "recap";

function stateFromDraft(draft: StudioDraft) {
  const { optionSetId: _optionSetId, savedAt: _savedAt, ...rest } = draft;
  void _optionSetId;
  void _savedAt;
  return rest;
}

export function StudioWorkspace() {
  const t = useAppCopy();
  const search = useSearchParams();
  const setParam = search.get("set");
  const editor = useStudioEditor(INITIAL_STUDIO);
  const [config, setConfig] = useState<StudioConfig>(() => loadStudioConfig(setParam));
  const [tabletLeft, setTabletLeft] = useState(false);
  const [tabletRight, setTabletRight] = useState(false);
  const [sheet, setSheet] = useState<MobileSheet | null>(null);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const draft = readStudioDraft();
    const next = loadStudioConfig(setParam ?? draft?.optionSetId);
    setConfig(next);
    const restore =
      draft && (!setParam || setParam === draft.optionSetId) && draft.optionSetId === next.optionSet.id
        ? stateFromDraft(draft)
        : {
            ...INITIAL_STUDIO,
            color: next.settings.brandColor,
            text: INITIAL_STUDIO.text || next.settings.shopName.slice(0, 12),
          };
    editor.replace(restore);
    const faces: FontFace[] = [];
    for (const font of next.settings.customFonts) {
      const face = new FontFace(font.name, `url(${font.dataUrl})`);
      faces.push(face);
      void face.load().then((ready) => document.fonts.add(ready));
    }
    return () => {
      for (const face of faces) document.fonts.delete(face);
    };
    // editor.replace is stable; Option Set follows ?set=
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setParam]);

  async function onReplaceFile(file: File) {
    if (!config) return;
    const imageField = config.optionSet.fields.find((field) => field.type === "image");
    const formats = (imageField?.fileTypes ?? config.settings.allowedFormats).map((item) => (item === "jpg" ? "jpeg" : item));
    const maxMb = imageField?.maxFileMb ?? config.settings.maxFileMb;
    const result = await replaceStudioImage(file, maxMb, formats);
    if (!result.ok) {
      setReplaceError(
        result.error === "format"
          ? t.studio.formats((imageField?.fileTypes ?? config.settings.allowedFormats).join(", ").toUpperCase())
          : result.error === "size"
            ? t.studio.tooHeavy(maxMb)
            : t.studio.invalidImage,
      );
      return;
    }
    setReplaceError(null);
    editor.update((current) => {
      const target = current.selectedIds[0] ?? current.layers.find((layer) => layer.kind === "image")?.id;
      if (!target) return upsertImage(current, result.file);
      return syncLegacyFields({
        ...current,
        layers: current.layers.map((layer) => (layer.id === target ? resetImageEdits(layer, result.file) : layer)),
      });
    });
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable));
      if (event.code === "Space" && !typing) event.preventDefault();
      if (typing) return;
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) editor.redo();
        else editor.undo();
        return;
      }
      if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault();
        editor.redo();
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        editor.update((current) => removeLayers(current, current.selectedIds));
        return;
      }
      if (meta && event.key.toLowerCase() === "d") {
        event.preventDefault();
        editor.update((current) => duplicateLayers(current, current.selectedIds));
        return;
      }
      if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        const step = event.shiftKey ? 0.1 : 0.01;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        editor.update((current) => ({
          ...current,
          layers: current.layers.map((layer) =>
            current.selectedIds.includes(layer.id) && !layer.locked && !config.optionSet.lockLayers
              ? { ...layer, x: layer.x + dx, y: layer.y + dy }
              : layer,
          ),
        }));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, config.optionSet.lockLayers]);

  const loaded = config;

  function renderTools() {
    return <ToolPanel state={editor.state} onChange={editor.update} config={loaded} />;
  }
  function renderProperties() {
    return (
      <div className="space-y-3">
        <PropertiesPanel
          state={editor.state}
          config={loaded}
          onChange={editor.update}
          onBeginHistory={editor.begin}
          onReplaceFile={onReplaceFile}
        />
        {replaceError ? <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-100">{replaceError}</p> : null}
      </div>
    );
  }
  function renderRecap() {
    return <SummaryPanel state={editor.state} config={loaded} />;
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 overflow-hidden">
        <Link href="/" className="inline-flex min-w-0 items-center gap-3 text-sm text-white/70 hover:text-white">
          <BrandLogo heightClass="h-8" />
          <span className="hidden truncate sm:inline">{config.settings.shopName}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LanguageToggle />
          <p className="hidden max-w-[12rem] truncate text-xs text-white/40 md:block">{config.optionSet.name}</p>
          <button
            type="button"
            className="hidden h-10 w-10 place-items-center rounded-xl border border-white/10 md:grid lg:hidden"
            onClick={() => setTabletLeft((open) => !open)}
            aria-label={t.studio.openTools}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="hidden h-10 w-10 place-items-center rounded-xl border border-white/10 md:grid lg:hidden"
            onClick={() => setTabletRight((open) => !open)}
            aria-label={t.studio.openProperties}
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(260px,300px)_minmax(0,1fr)_minmax(280px,340px)] lg:items-start lg:gap-4">
        <div className="hidden lg:flex lg:flex-col lg:gap-4">
          {renderTools()}
          <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />
        </div>
        <div className="min-w-0 space-y-3 pb-24 md:pb-0">
          <input
            ref={replaceRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onReplaceFile(file);
            }}
          />
          <ImageToolbar
            state={editor.state}
            locked={config.optionSet.lockLayers || selectedLayers(editor.state).some((layer) => layer.locked)}
            onChange={editor.update}
            onCrop={() => setCropOpen(true)}
            onAdjust={() => setSheet("props")}
            onReplace={() => replaceRef.current?.click()}
            onDuplicate={() => editor.update((current) => duplicateLayers(current, current.selectedIds))}
            onDelete={() => editor.update((current) => removeLayers(current, current.selectedIds))}
          />
          <PreviewCanvas
            state={editor.state}
            config={config}
            onChange={editor.update}
            onBeginHistory={editor.begin}
            onUndo={editor.undo}
            onRedo={editor.redo}
            canUndo={editor.canUndo}
            canRedo={editor.canRedo}
          />
        </div>
        <div className="hidden lg:flex lg:flex-col lg:gap-4">
          {renderProperties()}
          {renderRecap()}
        </div>
      </div>

      {tabletLeft ? (
        <div className="fixed inset-y-0 left-0 z-40 hidden w-[min(360px,92vw)] overflow-y-auto border-r border-white/10 bg-[#0A0A0B] p-4 shadow-2xl md:block lg:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10" onClick={() => setTabletLeft(false)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
          {renderTools()}
          <div className="mt-4">
            <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />
          </div>
        </div>
      ) : null}
      {tabletRight ? (
        <div className="fixed inset-y-0 right-0 z-40 hidden w-[min(380px,92vw)] overflow-y-auto border-l border-white/10 bg-[#0A0A0B] p-4 shadow-2xl md:block lg:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10" onClick={() => setTabletRight(false)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
            <div className="flex flex-col gap-4">
              {renderProperties()}
              {renderRecap()}
            </div>
        </div>
      ) : null}

      {sheet ? (
        <div className="fixed inset-x-0 bottom-16 z-40 max-h-[70vh] overflow-y-auto rounded-t-3xl border border-white/10 bg-[#121214] p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.45)] md:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10" onClick={() => setSheet(null)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
          {sheet === "tools" ? (
            <div className="space-y-4">
              {renderTools()}
              <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />
            </div>
          ) : null}
          {sheet === "props" ? renderProperties() : null}
          {sheet === "recap" ? renderRecap() : null}
        </div>
      ) : null}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#0A0A0B]/95 px-2 py-2 backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
          {(
            [
              ["tools", t.studio.openTools, SlidersHorizontal],
              ["props", t.studio.openProperties, Settings2],
              ["recap", t.studio.openRecap, LayoutList],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSheet((current) => (current === id ? null : id))}
              className={cn(
                "inline-flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px]",
                sheet === id ? "bg-[#E11D48]/20 text-white" : "text-white/70",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </nav>
      {cropOpen && selectedLayers(editor.state)[0]?.kind === "image" ? (
        <CropEditor
          layer={selectedLayers(editor.state)[0]}
          onClose={() => setCropOpen(false)}
          onApply={(crop, orient) => {
            const id = selectedLayers(editor.state)[0]?.id;
            if (id) {
              editor.update((current) =>
                patchLayers(current, [id], { cropX: crop.x, cropY: crop.y, cropW: crop.w, cropH: crop.h, orient }),
              );
            }
            setCropOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
