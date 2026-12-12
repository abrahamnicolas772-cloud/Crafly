"use client";

import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { useStudioEditor } from "@/components/studio/history";
import { LayersPanel } from "@/components/studio/LayersPanel";
import { CropEditor } from "@/components/studio/CropEditor";
import { ImageToolbar } from "@/components/studio/ImageToolbar";
import { TextToolbar } from "@/components/studio/TextToolbar";
import { duplicateLayers, patchLayers, removeLayers, resetImageEdits, selectedLayers, syncLegacyFields, upsertImage } from "@/components/studio/layers";
import { PreviewCanvas } from "@/components/studio/PreviewCanvas";
import { PropertiesPanel, replaceStudioImage } from "@/components/studio/PropertiesPanel";
import { createStudioConfig, loadStudioConfig, type StudioConfig } from "@/components/studio/studio-config";
import { parseStudioDraft, readStudioDraft, type StudioDraft } from "@/components/studio/studio-draft";
import { SummaryPanel } from "@/components/studio/SummaryPanel";
import { StudioProductPicker } from "@/components/studio/StudioProductPicker";
import { ToolPanel } from "@/components/studio/ToolPanel";
import { INITIAL_STUDIO } from "@/components/studio/types";
import { cn } from "@/lib/cn";
import { DEFAULT_MERCHANT_SETTINGS, merchantSettingsSchema, optionSetSchema, type StoredOptionSet } from "@/lib/settings-schema";
import { getTenantConfigAction } from "@/lib/tenant-config-actions";
import { getStudioDraftAction } from "@/lib/studio-draft-actions";
import { createStudioOrderAction, getStudioCartAction, saveStudioCartAction } from "@/lib/studio-cart-actions";
import { OPTION_SETS } from "@/lib/mock-merchant";
import { ChevronDown, House, Layers3, LayoutList, Minus, Plus, Settings2, ShoppingBag, SlidersHorizontal, Trash2, X } from "lucide-react";
import { CART_EVENT, cartCount, cartTotal, clearCart, readCart, replaceCart, updateQty, type StudioCartLine } from "@/lib/studio-cart";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type MobileSheet = "tools" | "props" | "recap";
type LeftPanelTab = "design" | "layers";
type RightPanelTab = "properties" | "summary";
type PreviewMode = "edit" | "customer";

const PHOTOREALISTIC_MOCKUP_MIGRATIONS: Record<string, string> = {
  "/products/tee.svg": "/products/tee-photo.png",
  "/products/hoodie.svg": "/products/hoodie-photo.png",
  "/products/mug.svg": "/products/mug-photo.png",
  "/products/tote.svg": "/products/tote-photo.png",
  "/products/phone-case.svg": "/products/phone-case-photo.png",
  "/products/keychain.svg": "/products/keychain-photo.png",
};

const PHOTOREALISTIC_PRINT_AREA_MIGRATIONS: Record<string, { from: number[]; to: number[] }> = {
  "/products/tote.svg": { from: [0.23, 0.32, 0.54, 0.42], to: [0.23, 0.4, 0.54, 0.4] },
  "/products/keychain.svg": { from: [0.32, 0.42, 0.36, 0.32], to: [0.37, 0.51, 0.26, 0.28] },
};

function stateFromDraft(draft: StudioDraft) {
  const { optionSetId: _optionSetId, savedAt: _savedAt, ...rest } = draft;
  void _optionSetId;
  void _savedAt;
  return rest;
}

export function StudioWorkspace() {
  const t = useAppCopy();
  const router = useRouter();
  const search = useSearchParams();
  const setParam = search.get("set");
  const editor = useStudioEditor(INITIAL_STUDIO);
  const [config, setConfig] = useState<StudioConfig>(() => loadStudioConfig(setParam));
  const [products, setProducts] = useState<StoredOptionSet[]>([]);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("design");
  const [rightTab, setRightTab] = useState<RightPanelTab>("properties");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("edit");
  const [tabletRight, setTabletRight] = useState(false);
  const [sheet, setSheet] = useState<MobileSheet | null>(null);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartLines, setCartLines] = useState<StudioCartLine[]>([]);
  const [cartSyncState, setCartSyncState] = useState<"idle" | "saving" | "saved" | "local" | "error">("idle");
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderRequestKey = useRef<string | null>(null);
  const cartServerReady = useRef(false);
  const cartChangedBeforeHydration = useRef(false);
  const replaceRef = useRef<HTMLInputElement>(null);
  const snapshotRef = useRef<(() => string | null) | null>(null);
  const closeProductPicker = useCallback(() => setProductPickerOpen(false), []);

  useEffect(() => {
    let active = true;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let saveQueue: Promise<void> = Promise.resolve();
    const sync = () => {
      const lines = readCart();
      setCartLines(lines);
      orderRequestKey.current = null;
      if (applyingServerCart.current) return;
      if (cartServerReady.current) scheduleSave(lines);
      else cartChangedBeforeHydration.current = true;
    };
    const open = () => {
      setCartLines(readCart());
      setCartOpen(true);
    };
    const applyingServerCart = { current: false };
    const scheduleSave = (lines: StudioCartLine[]) => {
      if (saveTimer) clearTimeout(saveTimer);
      setCartSyncState("saving");
      saveTimer = setTimeout(() => {
        saveQueue = saveQueue.then(async () => {
          const result = await saveStudioCartAction(lines);
          if (!active) return;
          if (result.data) setCartSyncState("saved");
          else setCartSyncState(process.env.NODE_ENV === "production" ? "error" : "local");
        });
      }, 450);
    };
    const initialCartLines = readCart();
    setCartLines(initialCartLines);
    if (initialCartLines.length) setCartSyncState("local");
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("hub-cart-open", open);
    const hydrateCart = async () => {
      const localLines = readCart();
      const result = await getStudioCartAction();
      if (!active) return;
      cartServerReady.current = true;
      if (cartChangedBeforeHydration.current) {
        scheduleSave(readCart());
        return;
      }
      if (result.data !== undefined && result.data !== null) {
        applyingServerCart.current = true;
        replaceCart(result.data);
        applyingServerCart.current = false;
        setCartLines(result.data);
        setCartSyncState("saved");
      } else if (result.data === null && localLines.length) {
        scheduleSave(localLines);
      } else if (result.error) {
        setCartSyncState(process.env.NODE_ENV === "production" ? "error" : "local");
      }
    };
    void hydrateCart();
    return () => {
      active = false;
      if (saveTimer) clearTimeout(saveTimer);
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("hub-cart-open", open);
    };
  }, []);

  async function createCartOrder() {
    if (orderSaving || cartSyncState !== "saved" || !cartLines.length) return;
    setOrderSaving(true);
    setOrderError(null);
    orderRequestKey.current ??= globalThis.crypto.randomUUID();
    const result = await createStudioOrderAction(orderRequestKey.current);
    if (result.data) {
      orderRequestKey.current = null;
      setOrderNumber(result.data.external_order_id);
      setOrderError(null);
      clearCart();
    } else {
      setOrderError(result.error ?? t.studio.orderCreateError);
    }
    setOrderSaving(false);
  }

  useEffect(() => {
    let active = true;
    const faces: FontFace[] = [];
    const hydrate = async () => {
      const [settingsResult, setsResult, draftResult] = await Promise.all([
        getTenantConfigAction<unknown>("merchant_settings"),
        getTenantConfigAction<unknown>("option_sets"),
        getStudioDraftAction(),
      ]);
      if (!active) return;
      const settingsParsed = merchantSettingsSchema.safeParse(settingsResult.data ?? DEFAULT_MERCHANT_SETTINGS);
      const settings = settingsParsed.success ? settingsParsed.data : DEFAULT_MERCHANT_SETTINGS;
      const rawSets = Array.isArray(setsResult.data) ? setsResult.data : OPTION_SETS;
      const sets = rawSets.flatMap((value) => {
        const parsed = optionSetSchema.safeParse(value);
        if (!parsed.success) return [];
        const mockupSrc = PHOTOREALISTIC_MOCKUP_MIGRATIONS[parsed.data.mockupSrc];
        const areaMigration = PHOTOREALISTIC_PRINT_AREA_MIGRATIONS[parsed.data.mockupSrc];
        const currentArea = [parsed.data.printX, parsed.data.printY, parsed.data.printW, parsed.data.printH];
        const usesDefaultArea = areaMigration?.from.every((value, index) => Math.abs(value - currentArea[index]) < 0.001);
        return [mockupSrc ? {
          ...parsed.data,
          mockupSrc,
          ...(areaMigration && usesDefaultArea ? { printX: areaMigration.to[0], printY: areaMigration.to[1], printW: areaMigration.to[2], printH: areaMigration.to[3] } : {}),
        } : parsed.data];
      });
      const studioPresets = OPTION_SETS.filter((set) => ["os-tumbler", "os-flower-pot", "os-cap", "os-bottle", "os-pillow"].includes(set.id));
      const additions = studioPresets.filter((preset) => !sets.some((set) => set.id === preset.id)).map((set) => optionSetSchema.parse(set));
      const products = sets.length ? [...sets, ...additions] : OPTION_SETS.map((set) => optionSetSchema.parse(set));
      const draft = parseStudioDraft(draftResult.data) ?? readStudioDraft();
      const next = createStudioConfig(settings, products, setParam ?? draft?.optionSetId);
      setProducts(products);
      setConfig(next);
      const restoreState =
        draft && (!setParam || setParam === draft.optionSetId) && draft.optionSetId === next.optionSet.id
          ? stateFromDraft(draft)
          : {
              ...INITIAL_STUDIO,
              color: next.settings.brandColor,
              text: INITIAL_STUDIO.text || next.settings.shopName.slice(0, 12),
            };
      editor.replace({ ...restoreState, zoom: 1, panX: 0, panY: 0 });
      for (const font of next.settings.customFonts) {
        const face = new FontFace(font.name, `url(${font.dataUrl})`);
        faces.push(face);
        void face.load().then((ready) => { if (active) document.fonts.add(ready); });
      }
    };
    void hydrate();
    return () => {
      active = false;
      for (const face of faces) document.fonts.delete(face);
    };
    // Studio settings and products are loaded per tenant; the draft follows ?set=.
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
      if (event.defaultPrevented || previewMode !== "edit") return;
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
        if (!editor.state.selectedIds.length) return;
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
  }, [editor, config.optionSet.lockLayers, previewMode]);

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
    return <SummaryPanel state={editor.state} config={loaded} captureSnapshot={() => snapshotRef.current?.() ?? null} />;
  }

  function openImageProperties() {
    setRightTab("properties");
    if (window.matchMedia("(min-width: 640px)").matches) setTabletRight(true);
    else setSheet("props");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="mb-3 flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0d110e]/90 px-3 py-2 shadow-[0_14px_42px_rgba(0,0,0,.18)] backdrop-blur-xl sm:px-4">
        <div className="inline-flex min-w-0 items-center gap-3 text-sm text-white/70">
          <Link href="/merchant/dashboard" aria-label={t.dash.home} title={t.dash.home} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] transition hover:border-[#22c55e]/35 hover:bg-[#22c55e]/10 hover:text-[#86efac]">
            <House size={16} />
          </Link>
          <div className="hidden min-w-0 sm:block"><p className="text-xs font-semibold tracking-tight text-white">CustomifyPro Studio</p><p className="max-w-32 truncate text-[10px] text-white/40">{config.settings.shopName}</p></div>
          <span className="hidden h-6 w-px bg-white/10 sm:block" />
          <button type="button" onClick={() => setProductPickerOpen(true)} aria-label={t.studio.productPickerTitle} className="group inline-flex h-10 min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-left transition hover:border-[#22c55e]/35 hover:bg-[#22c55e]/[0.06] sm:gap-3 sm:px-3">
            <span className="relative grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-lg border border-white/[0.08] bg-[#202723]">
              {/* eslint-disable-next-line @next/next/no-img-element */}<img src={config.optionSet.mockupSrc} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="min-w-0"><span className="block max-w-[min(42vw,220px)] truncate text-xs font-semibold text-white sm:text-sm">{config.optionSet.name}</span><span className="hidden text-[10px] text-white/40 sm:block">{t.studio.product}</span></span>
            <ChevronDown size={14} className="shrink-0 text-white/40 transition group-hover:text-[#86efac]" />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden sm:block"><LanguageToggle /></div>
          <button type="button" onClick={() => setCartOpen(true)} className="relative inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/75 transition hover:border-[#22c55e]/30 hover:bg-[#22c55e]/[0.07] hover:text-white" aria-label={t.studio.cartTitle}>
            <ShoppingBag size={15} /><span className="hidden sm:inline">{t.studio.cartTitle}</span><span className="grid min-w-[20px] h-5 place-items-center rounded-full bg-[#22c55e]/15 px-1 text-[10px] font-semibold text-[#86efac]">{cartCount(cartLines)}</span>
          </button>
          <div className="sm:hidden"><LanguageToggle /></div>
          <button
            type="button"
            className="hidden h-10 w-10 place-items-center rounded-xl border border-white/10 sm:grid xl:hidden"
            onClick={() => setTabletRight((open) => !open)}
            aria-label={t.studio.openProperties}
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      <StudioProductPicker open={productPickerOpen} products={products} selectedId={config.optionSet.id} onClose={closeProductPicker} onSelect={(id) => router.push(`/studio?set=${encodeURIComponent(id)}`)} />

      <div className="min-h-0 flex-1 sm:grid sm:grid-rows-[minmax(0,1fr)] sm:grid-cols-[minmax(190px,220px)_minmax(0,1fr)] sm:items-stretch sm:gap-3 xl:grid-cols-[48px_minmax(210px,235px)_minmax(0,1fr)_minmax(300px,340px)]">
        <nav aria-label={t.studio.tools} className="hidden min-h-0 flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#0b0e0c]/75 p-2 xl:flex">
          <button type="button" onClick={() => setLeftTab("design")} aria-label={t.studio.customize} aria-pressed={leftTab === "design"} title={t.studio.customize} className={cn("grid h-10 w-10 place-items-center rounded-xl border transition", leftTab === "design" ? "border-[#4ade80]/30 bg-[#22c55e]/15 text-[#86efac]" : "border-transparent text-white/45 hover:bg-white/[0.05] hover:text-white")}>
            <SlidersHorizontal size={17} />
          </button>
          <button type="button" onClick={() => setLeftTab("layers")} aria-label={t.studio.layers} aria-pressed={leftTab === "layers"} title={t.studio.layers} className={cn("grid h-10 w-10 place-items-center rounded-xl border transition", leftTab === "layers" ? "border-[#4ade80]/30 bg-[#22c55e]/15 text-[#86efac]" : "border-transparent text-white/45 hover:bg-white/[0.05] hover:text-white")}>
            <Layers3 size={17} />
          </button>
          <span className="my-1 h-px w-6 bg-white/10" />
          <span className="mt-auto mb-1 h-1.5 w-1.5 rounded-full bg-[#4ade80]/80 shadow-[0_0_12px_rgba(74,222,128,.5)]" />
        </nav>
        <div className="studio-scroll studio-scroll-visible hidden min-h-0 flex-col overflow-x-hidden overflow-y-auto sm:flex">
          <div className="sticky top-0 z-10 grid grid-cols-2 gap-1 border-b border-white/[0.07] bg-[#0a0d0b] p-1.5 xl:hidden">
            {([["design", SlidersHorizontal, t.studio.customize], ["layers", Layers3, t.studio.layers]] as const).map(([id, Icon, label]) => (
              <button key={id} type="button" onClick={() => setLeftTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-[11px] font-medium transition", leftTab === id ? "bg-white/[0.07] text-white" : "text-white/45 hover:bg-white/[0.04] hover:text-white/80")}><Icon size={14} />{label}</button>
            ))}
          </div>
          <div className="pt-2.5">{leftTab === "design" ? renderTools() : <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />}</div>
        </div>
        <div className="min-h-0 min-w-0 space-y-2 pb-14 sm:pb-0 xl:flex xl:flex-col xl:overflow-hidden">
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
          {selectedLayers(editor.state).length === 1 && selectedLayers(editor.state)[0]?.kind === "text" ? (
            <TextToolbar
              layer={selectedLayers(editor.state)[0]}
              locked={config.optionSet.lockLayers || selectedLayers(editor.state)[0].locked}
              onChange={editor.update}
            />
          ) : (
            <ImageToolbar
              state={editor.state}
              locked={config.optionSet.lockLayers || selectedLayers(editor.state).some((layer) => layer.locked)}
              onChange={editor.update}
              onCrop={() => setCropOpen(true)}
              onAdjust={openImageProperties}
              onReplace={() => replaceRef.current?.click()}
              onDuplicate={() => editor.update((current) => duplicateLayers(current, current.selectedIds))}
              onDelete={() => editor.update((current) => removeLayers(current, current.selectedIds))}
            />
          )}
          <PreviewCanvas
            state={editor.state}
            config={config}
            mode={previewMode}
            onModeChange={setPreviewMode}
            onChange={editor.update}
            onBeginHistory={editor.begin}
            onUndo={editor.undo}
            onRedo={editor.redo}
            canUndo={editor.canUndo}
            canRedo={editor.canRedo}
            snapshotRef={snapshotRef}
          />
        </div>
        <div className="studio-scroll hidden min-h-0 flex-col overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#0b0e0c]/75 p-2 xl:flex">
          <div className="sticky top-0 z-10 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-[#0a0d0b] p-1">
            {([["properties", Settings2, t.studio.properties], ["summary", LayoutList, t.studio.recap]] as const).map(([id, Icon, label]) => (
              <button key={id} type="button" onClick={() => setRightTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-[11px] font-medium transition", rightTab === id ? "bg-white/[0.07] text-white" : "text-white/45 hover:bg-white/[0.04] hover:text-white/80")}><Icon size={14} />{label}</button>
            ))}
          </div>
          <div className="min-h-0 pt-2.5">{rightTab === "properties" ? renderProperties() : renderRecap()}</div>
        </div>
      </div>

      {tabletRight ? (
        <div className="studio-scroll fixed inset-y-0 right-0 z-40 hidden w-[min(380px,92vw)] overflow-y-auto border-l border-white/10 bg-[#080a09] p-4 shadow-2xl sm:block xl:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10" onClick={() => setTabletRight(false)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">{([["properties", Settings2, t.studio.properties], ["summary", LayoutList, t.studio.recap]] as const).map(([id, Icon, label]) => <button key={id} type="button" onClick={() => setRightTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-xs", rightTab === id ? "bg-white/[0.08] text-white" : "text-white/45")}><Icon size={14} />{label}</button>)}</div>
            <div className="flex flex-col gap-4">{rightTab === "properties" ? renderProperties() : renderRecap()}</div>
        </div>
      ) : null}

      {sheet ? (
        <div className="studio-scroll fixed inset-x-0 bottom-16 z-40 max-h-[70vh] overflow-y-auto rounded-t-3xl border border-white/10 bg-[#121214] p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.45)] md:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10" onClick={() => setSheet(null)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
          {sheet === "tools" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">{([["design", SlidersHorizontal, t.studio.customize], ["layers", Layers3, t.studio.layers]] as const).map(([id, Icon, label]) => <button key={id} type="button" onClick={() => setLeftTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-xs", leftTab === id ? "bg-white/[0.08] text-white" : "text-white/45")}><Icon size={14} />{label}</button>)}</div>
              {leftTab === "design" ? renderTools() : <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />}
            </div>
          ) : null}
          {sheet === "props" ? renderProperties() : null}
          {sheet === "recap" ? renderRecap() : null}
        </div>
      ) : null}
      {cartOpen ? (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <button type="button" className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" aria-label={t.studio.closePanel} onClick={() => setCartOpen(false)} />
          <aside role="dialog" aria-modal="true" aria-label={t.studio.cartTitle} className="relative flex h-full w-full max-w-[440px] flex-col border-l border-white/10 bg-[#0d110e] shadow-[-24px_0_80px_rgba(0,0,0,.45)]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#4ade80]">CustomifyPro Studio</p><h2 className="mt-1 text-lg font-semibold">{t.studio.cartTitle}<span className="ml-2 text-sm font-medium text-white/40">{t.studio.cartCount(cartCount(cartLines))}</span></h2></div>
              <button type="button" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-white/65 transition hover:bg-white/[0.06]" onClick={() => setCartOpen(false)} aria-label={t.studio.closePanel}><X size={16} /></button>
            </div>
            {cartLines.length ? <>
              <ul className="flex-1 space-y-3 overflow-y-auto p-4">
                {cartLines.map((line) => <li key={line.id} className="flex gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3">
                  <div className="grid h-[88px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-xl border border-white/[0.08] bg-black/25">
                    {/* eslint-disable-next-line @next/next/no-img-element */}<img src={line.overlay || line.photo} alt="" className="h-full w-full object-contain" />
                  </div>
                  <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{line.title}</p><p className="mt-1 truncate text-[11px] text-white/40">{line.finish}</p>{line.text ? <p className="mt-1 truncate text-[11px] text-white/60">“{line.text}” · {line.font}</p> : null}</div><button type="button" onClick={() => updateQty(line.id, 0)} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white/35 transition hover:bg-red-400/10 hover:text-red-200" aria-label={t.studio.cartRemove}><Trash2 size={14} /></button></div>
                    <div className="mt-3 flex items-center justify-between"><div className="inline-flex h-7 items-center rounded-lg border border-white/10"><button type="button" onClick={() => updateQty(line.id, line.qty - 1)} className="grid h-7 w-7 place-items-center text-white/55 hover:text-white" aria-label={`${t.studio.quantity} −`}><Minus size={12} /></button><span className="min-w-6 text-center text-[11px]">{line.qty}</span><button type="button" onClick={() => updateQty(line.id, line.qty + 1)} className="grid h-7 w-7 place-items-center text-white/55 hover:text-white" aria-label={`${t.studio.quantity} +`}><Plus size={12} /></button></div><p className="text-sm font-semibold text-white">{(line.total * line.qty).toFixed(2)} <span className="text-[10px] font-medium text-white/40">{line.currency === "EUR" ? "€" : line.currency === "CAD" ? "CA$" : "$"}</span></p></div>
                  </div>
                </li>)}
              </ul>
              <div className="border-t border-white/[0.08] p-5">
                <div className="flex items-center justify-between"><span className="text-sm text-white/50">{t.studio.cartTotal}</span><strong className="text-lg">{cartTotal(cartLines).toFixed(2)} <span className="text-xs font-medium text-white/40">{cartLines[0]?.currency === "EUR" ? "€" : cartLines[0]?.currency === "CAD" ? "CA$" : "$"}</span></strong></div>
                <p role="status" className={cn("mt-2 text-[11px] leading-relaxed", cartSyncState === "error" ? "text-rose-200" : "text-white/35")}>{cartSyncState === "saving" ? t.studio.cartSyncing : cartSyncState === "saved" ? t.studio.cartSynced : cartSyncState === "error" ? t.studio.cartSyncError : t.studio.cartSavedLocal}</p>
                <p className="mt-2 text-[11px] leading-relaxed text-amber-100/60">{t.studio.orderPendingPayment}</p>
                {orderError ? <p role="alert" className="mt-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.07] px-3 py-2 text-xs text-rose-200">{orderError}</p> : null}
                {orderNumber ? <p role="status" className="mt-2 rounded-lg border border-[#22c55e]/20 bg-[#22c55e]/[0.07] px-3 py-2 text-xs text-[#a7f3c1]">{t.studio.orderCreated(orderNumber)} <Link href="/merchant/orders" onClick={() => setCartOpen(false)} className="ml-1 underline underline-offset-2">{t.merchantOrders.title}</Link></p> : null}
                <button type="button" onClick={() => void createCartOrder()} disabled={orderSaving || cartSyncState !== "saved"} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#22c55e] text-sm font-semibold text-[#06120a] transition hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:opacity-45">{orderSaving ? t.studio.placingOrder : t.studio.placeOrder}</button>
                <button type="button" onClick={() => setCartOpen(false)} className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] text-sm font-medium text-white/75 transition hover:bg-white/[0.08]">{t.studio.cartContinue}</button>
              </div>
            </> : <div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl border border-[#22c55e]/15 bg-[#22c55e]/[0.06] text-[#4ade80]"><ShoppingBag size={22} /></span><p className="mt-4 max-w-[260px] text-sm text-white/45">{orderNumber ? t.studio.orderCreated(orderNumber) : t.studio.cartEmpty}</p>{orderNumber ? <Link href="/merchant/orders" onClick={() => setCartOpen(false)} className="mt-3 text-xs font-medium text-[#86efac] underline underline-offset-2">{t.merchantOrders.title}</Link> : null}<button type="button" onClick={() => setCartOpen(false)} className="mt-5 rounded-xl border border-white/10 px-4 py-2 text-xs text-white/65 hover:bg-white/[0.05]">{t.studio.cartContinue}</button></div>}
          </aside>
        </div>
      ) : null}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#080a09]/95 px-2 py-2 backdrop-blur-xl sm:hidden">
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
                sheet === id ? "bg-[#22c55e]/20 text-white" : "text-white/70",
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
    </div>
  );
}
