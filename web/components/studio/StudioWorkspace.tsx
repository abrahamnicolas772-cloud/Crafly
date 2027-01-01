"use client";

import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { useStudioEditor } from "@/components/studio/history";
import { LayersPanel } from "@/components/studio/LayersPanel";
import { CropEditor } from "@/components/studio/CropEditor";
import { ImageToolbar } from "@/components/studio/ImageToolbar";
import { fitImageForPrint, ingestImageFile, uploadPrintQuality, IMAGE_PRESETS } from "@/components/studio/image-edit";
import { TextToolbar } from "@/components/studio/TextToolbar";
import { addShapeLayer, addTextLayer, duplicateLayers, patchLayers, removeLayers, resetImageEdits, selectedLayers, syncLegacyFields, upsertImage } from "@/components/studio/layers";
import { PreviewCanvas } from "@/components/studio/PreviewCanvas";
import { PropertiesPanel, replaceStudioImage } from "@/components/studio/PropertiesPanel";
import { createStudioConfig, loadStudioConfig, type StudioConfig } from "@/components/studio/studio-config";
import { parseStudioDraft, readStudioDraft, serializeStudioDraft, type StudioDraft } from "@/components/studio/studio-draft";
import { SummaryPanel } from "@/components/studio/SummaryPanel";
import { StudioProductPicker } from "@/components/studio/StudioProductPicker";
import { ToolPanel } from "@/components/studio/ToolPanel";
import { INITIAL_STUDIO } from "@/components/studio/types";
import { cn } from "@/lib/cn";
import { DEFAULT_MERCHANT_SETTINGS, merchantSettingsSchema, optionSetSchema, type StoredOptionSet } from "@/lib/settings-schema";
import { getTenantConfigAction } from "@/lib/tenant-config-actions";
import { getStudioDraftAction, saveStudioDraftAction } from "@/lib/studio-draft-actions";
import { createStudioOrderAction, getStudioCartAction, saveStudioCartAction } from "@/lib/studio-cart-actions";
import { OPTION_SETS } from "@/lib/mock-merchant";
import { Check, ChevronDown, House, ImagePlus, Keyboard, Layers3, LayoutList, Minus, MoreHorizontal, Plus, Save, Settings2, Shapes, ShoppingBag, SlidersHorizontal, Trash2, Type, X } from "lucide-react";
import { CART_EVENT, cartCount, cartTotal, clearCart, readCart, replaceCart, updateQty, type StudioCartLine } from "@/lib/studio-cart";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type MobileSheet = "tools" | "props" | "recap" | "graphics";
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
  "/products/hoodie.svg": { from: [0.28, 0.3, 0.22, 0.28], to: [0.25, 0.18, 0.5, 0.64] },
  "/products/mug.svg": { from: [0.32, 0.34, 0.18, 0.2], to: [0.14, 0.19, 0.58, 0.69] },
  "/products/tee.svg": { from: [0.32, 0.28, 0.36, 0.34], to: [0.25, 0.17, 0.5, 0.66] },
  "/products/hoodie-photo.png": { from: [0.32, 0.3, 0.36, 0.32], to: [0.25, 0.18, 0.5, 0.64] },
  "/products/mug-photo.png": { from: [0.25, 0.42, 0.43, 0.25], to: [0.14, 0.19, 0.58, 0.69] },
  "/products/tumbler-photo.png": { from: [0.29, 0.32, 0.42, 0.48], to: [0.29, 0.27, 0.42, 0.64] },
  "/products/tee-photo.png": { from: [0.32, 0.28, 0.36, 0.34], to: [0.25, 0.17, 0.5, 0.66] },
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
  const [railPanel, setRailPanel] = useState<LeftPanelTab | null>(null);
  const [graphicsOpen, setGraphicsOpen] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [rightTab, setRightTab] = useState<RightPanelTab>("properties");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("edit");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tabletRight, setTabletRight] = useState(false);
  const [sheet, setSheet] = useState<MobileSheet | null>(null);
  const [layout, setLayout] = useState<"mobile" | "tablet" | "desktop" | null>(null);
  useEffect(() => {
    const sync = () => {
      const next = window.innerWidth >= 1280 ? "desktop" : window.innerWidth >= 640 ? "tablet" : "mobile";
      setLayout(next);
      setTabletRight(false);
      setSheet(null);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartLines, setCartLines] = useState<StudioCartLine[]>([]);
  const [cartSyncState, setCartSyncState] = useState<"idle" | "saving" | "saved" | "local" | "error">("idle");
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderRequestKey = useRef<string | null>(null);
  const cartServerReady = useRef(false);
  const cartChangedBeforeHydration = useRef(false);
  const replaceRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const snapshotRef = useRef<(() => string | null) | null>(null);
  const mockupRef = useRef<((side: import("./types").PrintSide) => Promise<Blob | null>) | null>(null);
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
      const studioPresets = OPTION_SETS.filter((set) => ["os-mug", "os-tumbler", "os-flower-pot", "os-cap", "os-bottle", "os-pillow", "os-necklace"].includes(set.id));
      const additions = studioPresets.filter((preset) => !sets.some((set) => set.id === preset.id)).map((set) => optionSetSchema.parse(set));
      const products = sets.length ? [...sets, ...additions] : OPTION_SETS.map((set) => optionSetSchema.parse(set));
      let pending: unknown = null;
      try {
        const saved = sessionStorage.getItem("customifypro_pending_export");
        if (saved) {
          pending = JSON.parse(saved);
          sessionStorage.removeItem("customifypro_pending_export");
        }
      } catch { /* Storage can be unavailable in private browsing. */ }
      const draft = parseStudioDraft(pending) ?? parseStudioDraft(draftResult.data) ?? (process.env.NODE_ENV !== "production" ? readStudioDraft() : null);
      // A normal Studio visit starts on the mug. Explicit links and payment
      // returns retain the product associated with the design.
      const pendingDraft = parseStudioDraft(pending);
      const next = createStudioConfig(settings, products, setParam ?? pendingDraft?.optionSetId ?? "os-mug");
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
    const quality = uploadPrintQuality(result.file, config.settings);
    if (!quality || !quality.acceptable) {
      setReplaceError(quality
        ? t.studio.uploadResolutionError(result.file.naturalWidth, result.file.naturalHeight, Math.floor(quality.dpi), quality.required, quality.minWidth, quality.minHeight)
        : t.studio.invalidImage);
      // Low-resolution images remain editable in the preview.
    } else {
      setReplaceError(null);
    }
    editor.update((current) => {
      const target = current.layers.find(layer => layer.id === current.selectedIds[0] && layer.kind === "image")?.id
        ?? current.layers.find((layer) => layer.kind === "image" && layer.side === current.printSide)?.id;
      if (!target) return upsertImage(current, result.file);
      const replaced = resetImageEdits(current.layers.find(layer => layer.id === target)!, result.file);
      const fit = fitImageForPrint(replaced, config.settings);
      return syncLegacyFields({
        ...current,
        layers: current.layers.map((layer) => (layer.id === target ? { ...replaced, ...fit, ...IMAGE_PRESETS.natural } : layer)),
      });
    });
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && shortcutsOpen) { setShortcutsOpen(false); return; }
      if (event.defaultPrevented || previewMode !== "edit") return;
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable));
      if (event.code === "Space" && !typing) event.preventDefault();
      if (typing) return;
      const meta = event.metaKey || event.ctrlKey;
      if (shortcutsOpen) return;
      if (event.key === "Escape") {
        editor.update(current => ({ ...current, selectedIds: [] }), false);
        return;
      }
      if (meta && event.key.toLowerCase() === "a") {
        event.preventDefault();
        editor.update(current => ({ ...current, selectedIds: current.layers.filter(layer => layer.side === current.printSide && layer.visible && !layer.locked).map(layer => layer.id) }), false);
        return;
      }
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
        if (!editor.state.selectedIds.length || config.optionSet.lockLayers) return;
        event.preventDefault();
        editor.update((current) => removeLayers(current, current.selectedIds));
        return;
      }
      if (meta && event.key.toLowerCase() === "d") {
        if (config.optionSet.lockLayers) return;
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
  }, [editor, config.optionSet.lockLayers, previewMode, shortcutsOpen]);

  const loaded = config;
  async function saveDraft() {
    if (saveStatus === "saving") return;
    setSaveStatus("saving");
    try {
      const result = await saveStudioDraftAction(config.optionSet.id, serializeStudioDraft(editor.state, config.optionSet.id));
      setSaveStatus(result.data ? "saved" : "error");
    } catch { setSaveStatus("error"); }
  }
  useEffect(() => {
    if (saveStatus === "saved") setSaveStatus("idle");
    // A new edit makes the previous save status stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.state.layers]);
  async function addImage(file: File) {
    const result = await ingestImageFile(file, config.settings.maxFileMb, config.settings.allowedFormats);
    if (!result.ok) {
      setReplaceError(result.error === "size" ? t.studio.tooHeavy(config.settings.maxFileMb) : t.studio.invalidImage);
      setRightTab("properties");
      if (window.innerWidth < 640) setSheet("props");
      else if (window.innerWidth < 1280) setTabletRight(true);
      return;
    }
    setReplaceError(null);
    setPreviewMode("edit");
    setRightTab("properties");
    setPropertiesOpen(true);
    editor.update((current) => {
      const next = upsertImage(current, result.asset, undefined, true);
      const layer = next.layers.find((item) => next.selectedIds.includes(item.id) && item.kind === "image");
      const fit = layer && fitImageForPrint(layer, config.settings);
      return layer && fit ? patchLayers(next, [layer.id], { ...fit, ...IMAGE_PRESETS.natural }) : next;
    });
  }
  function addText() {
    if (config.optionSet.lockLayers) return;
    setPreviewMode("edit");
    setRightTab("properties");
    setPropertiesOpen(true);
    editor.update((current) => addTextLayer(current));
    if (window.innerWidth < 640) setSheet("props");
    else if (window.innerWidth < 1280) setTabletRight(true);
  }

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
        {replaceError ? <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{replaceError}</p> : null}
      </div>
    );
  }
  function renderRecap() {
    return <SummaryPanel state={editor.state} config={loaded} captureSnapshot={() => snapshotRef.current?.() ?? null} captureMockup={(side) => mockupRef.current?.(side) ?? Promise.resolve(null)} />;
  }

  function openImageProperties() {
    setRightTab("properties");
    if (window.matchMedia("(min-width: 640px)").matches) setTabletRight(true);
    else setSheet("props");
  }

  return (
    <div className="studio-ui-font flex h-full min-h-0 flex-col">
      <header className="studio-navbar grid min-h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-[#23744e] px-3 py-2 text-white sm:min-h-[68px] sm:px-6 lg:grid-cols-[repeat(3,minmax(0,1fr))] lg:gap-0 lg:px-8">
        <div className="inline-flex min-w-0 items-center gap-2.5 text-sm text-white sm:gap-3">
          <Link href="/merchant/dashboard" aria-label={t.dash.home} title={t.dash.home} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#55a477]/40 bg-white/10 text-[#d7ffe5] transition hover:bg-white/20">
            <House size={16} />
          </Link>
          <div className="min-w-0 sm:block"><p className="text-[12px] font-semibold tracking-tight text-white sm:text-[13px]">Studio</p><p className="hidden max-w-36 truncate text-[10px] text-[#b8ddc6] sm:block">{config.settings.shopName}</p></div>
        </div>
        <div className="studio-navbar-product flex min-w-0 items-center justify-center lg:px-6">
        <button type="button" onClick={() => setProductPickerOpen(true)} aria-label={t.studio.productPickerTitle} className="group inline-flex h-11 min-w-0 max-w-[46vw] items-center gap-2 rounded-xl border border-[#55a477]/50 bg-[#0a3c29]/70 px-2.5 text-left transition hover:border-[#87dfaa] hover:bg-[#145337] sm:max-w-[300px] sm:gap-3 sm:px-4">
            <span className="relative grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#d8e5db] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}<img src={config.optionSet.mockupSrc} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="min-w-0"><span className="block max-w-[min(34vw,220px)] truncate text-xs font-semibold text-white sm:text-sm">{config.optionSet.name}</span><span className="hidden text-[10px] text-[#b8ddc6] sm:block">{t.studio.product}</span></span>
            <ChevronDown size={14} className="shrink-0 text-[#b8ddc6] transition group-hover:text-[#86efac]" />
        </button>
        </div>
        <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-4 lg:pl-6">
          <button type="button" onClick={() => void saveDraft()} disabled={saveStatus === "saving"} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#7ce6a2]/50 bg-[#51d88a] px-2.5 text-xs font-semibold text-[#052b17] shadow-[0_0_18px_#4ade8033] hover:bg-[#8cf0ae] disabled:opacity-60" title="Save draft">
            {saveStatus === "saved" ? <Check size={15}/> : <Save size={15}/>}<span className="hidden sm:inline">{saveStatus === "saving" ? "Saving…" : saveStatus === "saved" ? "Saved" : "Save draft"}</span>
          </button>
          <button type="button" onClick={() => setShortcutsOpen(true)} aria-label="Keyboard shortcuts" title="Keyboard shortcuts" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#55a477]/40 bg-white/10 text-[#d7ffe5] hover:bg-white/20"><Keyboard size={17} /></button>
          <div className="hidden sm:block"><LanguageToggle theme="dark" /></div>
          <button type="button" onClick={() => setCartOpen(true)} className="relative hidden h-9 items-center gap-2 rounded-xl border border-[#4ade80]/60 bg-[#52d584] px-2.5 text-xs font-semibold text-[#052414] transition hover:bg-[#86efac] sm:inline-flex" aria-label={t.studio.cartTitle}>
            <ShoppingBag size={15} /><span className="hidden sm:inline">{t.studio.cartTitle}</span><span className="grid min-w-[20px] h-5 place-items-center rounded-full bg-[#073b2a]/15 px-1 text-[10px] font-bold text-[#073b2a]">{cartCount(cartLines)}</span>
          </button>
          <div className="hidden sm:block"><LanguageToggle theme="dark" /></div>
          <button type="button" onClick={() => setMobileMenuOpen(value => !value)} aria-label="More Studio options" aria-expanded={mobileMenuOpen} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#55a477]/45 bg-white/10 text-white hover:bg-white/20 sm:hidden"><MoreHorizontal size={19}/></button>
          <button
            type="button"
            className="hidden h-10 w-10 place-items-center rounded-xl border border-[#55a477]/40 bg-white/10 text-white transition hover:bg-white/20 sm:grid xl:hidden"
            onClick={() => setTabletRight((open) => !open)}
            aria-label={t.studio.openProperties}
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </header>
      {mobileMenuOpen ? <div className="fixed right-2 top-[60px] z-[60] w-52 rounded-2xl border border-[#b9d9c3] bg-white p-2 text-[#183a27] shadow-[0_16px_45px_rgba(7,38,22,.24)] sm:hidden">
        <div className="flex items-center justify-between rounded-xl px-2 py-2"><span className="text-xs font-medium">Language</span><LanguageToggle theme="light"/></div>
        <button type="button" onClick={() => { setCartOpen(true); setMobileMenuOpen(false); }} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-[#eef7f0]"><ShoppingBag size={16}/>{t.studio.cartTitle}<span className="ml-auto rounded-full bg-[#e7f5ea] px-2 py-0.5 text-xs">{cartCount(cartLines)}</span></button>
        <button type="button" onClick={() => { setShortcutsOpen(true); setMobileMenuOpen(false); }} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-[#eef7f0]"><Keyboard size={16}/>Keyboard shortcuts</button>
      </div> : null}
      {saveStatus === "error" && <div role="alert" className="bg-rose-50 px-4 py-2 text-xs text-rose-800">Unable to save your draft. Check your connection and sign in, then try again. <button type="button" className="underline" onClick={() => setSaveStatus("idle")}>Dismiss</button></div>}

      {shortcutsOpen && <div className="fixed inset-0 z-[80] grid place-items-center p-4" onMouseDown={() => setShortcutsOpen(false)}>
        <section role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onMouseDown={event => event.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-[#c8ded0] bg-[#fbfdfb] p-5 text-[#183a27] shadow-2xl">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Keyboard shortcuts</h2><button type="button" autoFocus onClick={() => setShortcutsOpen(false)} aria-label="Close shortcuts" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-emerald-100"><X size={17}/></button></div>
          <dl className="space-y-2 text-sm">{[["Select all", "Ctrl / ⌘ + A"],["Undo", "Ctrl / ⌘ + Z"],["Redo", "Ctrl / ⌘ + Shift + Z"],["Duplicate", "Ctrl / ⌘ + D"],["Move selection", "Arrow keys"],["Move faster", "Shift + arrows"],["Delete selection", "Delete / Backspace"],["Deselect", "Esc"]].map(([label, key]) => <div key={label} className="flex items-center justify-between gap-3 border-b border-[#e2ece4] pb-2"><dt>{label}</dt><dd className="rounded-md bg-[#e8f4eb] px-2 py-1 text-xs font-medium">{key}</dd></div>)}</dl>
        </section>
      </div>}

      <StudioProductPicker open={productPickerOpen} products={products} selectedId={config.optionSet.id} onClose={closeProductPicker} onSelect={(id) => router.push(`/studio?set=${encodeURIComponent(id)}`)} />

      <div data-rail-open={railPanel ? "true" : "false"} className="studio-editor-layout min-h-0 flex-1 sm:grid sm:grid-rows-[minmax(0,1fr)] sm:grid-cols-[minmax(190px,225px)_minmax(0,1fr)] sm:items-stretch xl:grid-cols-[minmax(205px,235px)_minmax(0,1fr)_minmax(275px,305px)]">
        <nav aria-label="Studio tools" className="studio-icon-rail hidden min-h-0 flex-col items-center sm:flex">
          <button type="button" onClick={addText} disabled={config.optionSet.lockLayers} title={t.studio.text}><Type size={21}/><span>{t.studio.text}</span></button>
          <button type="button" onClick={() => uploadRef.current?.click()} disabled={config.optionSet.lockLayers} title={t.studio.image}><ImagePlus size={21}/><span>{t.studio.image}</span></button>
          <button type="button" onClick={() => { setGraphicsOpen(false); setLeftTab("design"); setRailPanel(railPanel === "design" ? null : "design"); }} aria-pressed={railPanel === "design" && !graphicsOpen}><SlidersHorizontal size={21}/><span>{t.studio.customize}</span></button>
          <button type="button" onClick={() => { setGraphicsOpen(!graphicsOpen); setLeftTab("design"); setRailPanel(graphicsOpen ? null : "design"); }} aria-pressed={graphicsOpen}><Shapes size={21}/><span>Graphics</span></button>
          <button type="button" onClick={() => { setLeftTab("layers"); setRailPanel(railPanel === "layers" ? null : "layers"); }} aria-pressed={railPanel === "layers"}><Layers3 size={21}/><span>{t.studio.layers}</span></button>
          <button type="button" onClick={() => setShortcutsOpen(true)}><Keyboard size={21}/><span>Help</span></button>
          <button type="button" onClick={() => { setRightTab("properties"); if (window.innerWidth >= 1280) { setPropertiesOpen(true); document.getElementById("studio-properties-panel")?.focus(); } else setTabletRight(value => !value); }}><Settings2 size={21}/><span>{t.studio.properties}</span></button>
          <input ref={uploadRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void addImage(file); }} />
        </nav>
        <div className="studio-scroll studio-scroll-visible studio-left-panel hidden min-h-0 flex-col overflow-x-hidden overflow-y-auto border-r border-[#c8ded0] bg-[#fbfdfb] sm:flex">
          <button type="button" onClick={() => { setRailPanel(null); setGraphicsOpen(false); }} aria-label={t.studio.closePanel} className="m-2 ml-auto grid h-8 w-8 place-items-center rounded-lg text-emerald-800 hover:bg-emerald-100"><X size={16}/></button>
          {graphicsOpen && <div className="space-y-3 px-3 pb-3">
            <h2 className="text-base font-semibold text-[#174b30]">Graphics</h2>
            <p className="text-xs text-[#52715c]">Add a shape to your current print side.</p>
            <div className="grid grid-cols-2 gap-2">{([['rectangle','▭'],['circle','○'],['triangle','△'],['line','─']] as const).map(([shape, symbol]) => <button type="button" key={shape} disabled={config.optionSet.lockLayers} onClick={() => { setPreviewMode("edit"); setRightTab("properties"); setPropertiesOpen(true); editor.update(current => addShapeLayer(current, shape)); }} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-[#c4dfcb] bg-white text-[#17643b] hover:bg-[#e1f3e5] disabled:opacity-40"><span className="text-2xl">{symbol}</span><span className="text-xs capitalize">{shape}</span></button>)}</div>
            {selectedLayers(editor.state).length === 1 && selectedLayers(editor.state)[0]?.kind === "shape" && <label className="block rounded-xl border border-[#c4dfcb] bg-white p-3 text-xs text-[#315941]">
              <span className="flex justify-between">Opacity <span>{Math.round(selectedLayers(editor.state)[0].opacity * 100)}%</span></span>
              <input type="range" min="0" max="100" value={Math.round(selectedLayers(editor.state)[0].opacity * 100)} disabled={config.optionSet.lockLayers || selectedLayers(editor.state)[0].locked} onPointerDown={editor.begin} onChange={event => { const opacity = Number(event.target.value) / 100; editor.update(current => patchLayers(current, current.selectedIds, { opacity }), false); }} className="mt-2 w-full accent-emerald-600" />
            </label>}
          </div>}
          <div className="sticky top-0 z-10 grid grid-cols-2 gap-1 border-b border-[#dce8df] bg-[#f4f9f5]/95 p-1.5 backdrop-blur">
            {([["design", SlidersHorizontal, t.studio.customize], ["layers", Layers3, t.studio.layers]] as const).map(([id, Icon, label]) => (
              <button key={id} type="button" onClick={() => setLeftTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-[11px] font-medium transition", leftTab === id ? "bg-[#17643b] text-white shadow-[0_3px_8px_rgba(23,100,59,.18)]" : "text-[#326044] hover:bg-[#d9efdf] hover:text-[#0b5635]")}><Icon size={14} />{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-[#dce8df] bg-gradient-to-b from-[#eff8f1] to-[#fbfdfb] p-3">
            <button type="button" disabled={config.optionSet.lockLayers} onClick={addText} className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#c8dfd0] bg-[#f0f8f2] text-xs font-medium text-[#155c38] transition hover:bg-[#d8efdf] disabled:opacity-40"><Type size={19} />{t.studio.text}</button>
            <button type="button" disabled={config.optionSet.lockLayers} onClick={() => uploadRef.current?.click()} className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#c8dfd0] bg-[#f0f8f2] text-xs font-medium text-[#155c38] transition hover:bg-[#d8efdf] disabled:opacity-40"><ImagePlus size={19} />{t.studio.image}</button>
          </div>
          <div className="grid grid-cols-4 gap-1 border-b border-[#dce8df] px-3 py-2" aria-label="Add shapes">
            {([['rectangle','▭'],['circle','○'],['triangle','△'],['line','─']] as const).map(([shape, symbol]) => <button key={shape} type="button" title={`Add ${shape}`} aria-label={`Add ${shape}`} disabled={config.optionSet.lockLayers} onClick={() => { setPreviewMode("edit"); setRightTab("properties"); editor.update(current => addShapeLayer(current, shape)); }} className="grid h-9 place-items-center rounded-lg border border-[#c8dfd0] bg-[#f0f8f2] text-xl text-[#155c38] hover:bg-[#d8efdf] disabled:opacity-40">{symbol}</button>)}
          </div>
          <div className="min-h-0 px-2 pb-2 pt-1.5">{leftTab === "design" ? renderTools() : <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />}</div>
        </div>
        <div className="studio-center-panel min-h-0 min-w-0 space-y-2 bg-[#e7eee8] p-2.5 pb-14 sm:p-3 sm:pb-3 xl:flex xl:flex-col xl:gap-2 xl:space-y-0 xl:overflow-hidden">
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
              mockupRef={mockupRef}
          />
        </div>
        <div id="studio-properties-panel" tabIndex={-1} data-open={propertiesOpen ? "true" : "false"} className="studio-scroll studio-scroll-visible studio-right-panel hidden min-h-0 flex-col overflow-y-auto border-l border-[#c8ded0] bg-[#fbfdfb] p-2.5 xl:flex">
          <button type="button" onClick={() => setPropertiesOpen(false)} aria-label={t.studio.closePanel} className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-emerald-800 hover:bg-emerald-100"><X size={16}/></button>
          <div className="sticky top-0 z-10 grid grid-cols-2 gap-1 border-b border-[#dce8df] bg-[#f4f9f5]/95 p-1 backdrop-blur">
            {([["properties", Settings2, t.studio.properties], ["summary", LayoutList, t.studio.recap]] as const).map(([id, Icon, label]) => (
              <button key={id} type="button" onClick={() => setRightTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-[11px] font-medium transition", rightTab === id ? "bg-[#17643b] text-white shadow-[0_3px_8px_rgba(23,100,59,.18)]" : "text-[#326044] hover:bg-[#d9efdf] hover:text-[#0b5635]")}><Icon size={14} />{label}</button>
            ))}
          </div>
          {rightTab === "properties" && <div className="studio-property-tools">
          {selectedLayers(editor.state).length === 1 && selectedLayers(editor.state)[0]?.kind === "text" ? (
            <TextToolbar
              layer={selectedLayers(editor.state)[0]}
              locked={config.optionSet.lockLayers || selectedLayers(editor.state)[0].locked}
              onChange={editor.update}
              onBegin={editor.begin}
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
          </div>}
          <div className="min-h-0 pt-2.5">{rightTab === "properties" ? renderProperties() : layout === "desktop" ? renderRecap() : null}</div>
        </div>
      </div>

      {tabletRight ? (
        <div className="studio-scroll studio-scroll-visible fixed inset-y-0 right-0 z-40 hidden w-[min(380px,92vw)] overflow-y-auto border-l border-[#dce2dd] bg-[#ffffff] p-4 shadow-2xl sm:block xl:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce2dd]" onClick={() => setTabletRight(false)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-[#e3e8e3] bg-[#f5f7f5] p-1">{([["properties", Settings2, t.studio.properties], ["summary", LayoutList, t.studio.recap]] as const).map(([id, Icon, label]) => <button key={id} type="button" onClick={() => setRightTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-xs", rightTab === id ? "bg-[#e9ede9] text-[#18221b]" : "text-[#59645d]/55")}><Icon size={14} />{label}</button>)}</div>
            <div className="flex flex-col gap-4">{rightTab === "properties" ? renderProperties() : layout === "tablet" ? renderRecap() : null}</div>
        </div>
      ) : null}

      {sheet ? (
        <div className="studio-mobile-sheet studio-scroll studio-scroll-visible fixed inset-x-0 bottom-16 z-40 max-h-[70vh] overflow-y-auto overscroll-contain rounded-t-3xl border border-[#dce2dd] bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-20px_60px_rgba(0,0,0,0.45)] md:hidden">
          <div className="mb-3 flex justify-end">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-[#dce2dd]" onClick={() => setSheet(null)} aria-label={t.studio.closePanel}>
              <X className="h-4 w-4" />
            </button>
          </div>
          {sheet === "tools" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e3e8e3] bg-[#f5f7f5] p-1">{([["design", SlidersHorizontal, t.studio.customize], ["layers", Layers3, t.studio.layers]] as const).map(([id, Icon, label]) => <button key={id} type="button" onClick={() => setLeftTab(id)} className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-lg text-xs", leftTab === id ? "bg-[#e9ede9] text-[#18221b]" : "text-[#59645d]/55")}><Icon size={14} />{label}</button>)}</div>
              {leftTab === "design" ? renderTools() : <LayersPanel state={editor.state} onChange={editor.update} lockAll={config.optionSet.lockLayers} />}
            </div>
          ) : null}
          {sheet === "props" ? renderProperties() : null}
          {sheet === "graphics" ? (
            <section className="space-y-3">
              <div><h2 className="text-sm font-semibold text-[#174b30]">Shapes</h2><p className="mt-1 text-xs text-[#59695e]">Add a shape to the active product side.</p></div>
              <div className="grid grid-cols-4 gap-2">{([['rectangle','▭'],['circle','○'],['triangle','△'],['line','─']] as const).map(([shape, symbol]) => <button key={shape} type="button" disabled={config.optionSet.lockLayers} onClick={() => { setPreviewMode("edit"); setRightTab("properties"); setPropertiesOpen(true); editor.update(current => addShapeLayer(current, shape)); setSheet("props"); }} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-[#c4dfcb] bg-[#f5fbf6] text-[#17643b] hover:bg-[#e1f3e5] disabled:opacity-40"><span className="text-2xl">{symbol}</span><span className="text-[11px] capitalize">{shape}</span></button>)}</div>
              {selectedLayers(editor.state).length === 1 && selectedLayers(editor.state)[0]?.kind === "shape" ? <label className="block rounded-xl border border-[#c4dfcb] bg-white p-3 text-xs text-[#315941]"><span className="flex justify-between">Opacity <span>{Math.round(selectedLayers(editor.state)[0].opacity * 100)}%</span></span><input type="range" min="0" max="100" value={Math.round(selectedLayers(editor.state)[0].opacity * 100)} disabled={config.optionSet.lockLayers || selectedLayers(editor.state)[0].locked} onPointerDown={editor.begin} onChange={event => { const opacity = Number(event.target.value) / 100; editor.update(current => patchLayers(current, current.selectedIds, { opacity }), false); }} className="mt-2 w-full accent-emerald-600" /></label> : null}
            </section>
          ) : null}
          {sheet === "recap" && layout === "mobile" ? renderRecap() : null}
        </div>
      ) : null}
      {cartOpen ? (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <button type="button" className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" aria-label={t.studio.closePanel} onClick={() => setCartOpen(false)} />
          <aside role="dialog" aria-modal="true" aria-label={t.studio.cartTitle} className="relative flex h-full w-full max-w-[440px] flex-col border-l border-[#dce2dd] bg-[#ffffff] shadow-[-24px_0_80px_rgba(29,42,32,.18)]">
            <div className="flex items-center justify-between border-b border-[#dce2dd] px-5 py-4">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#16803a]">CustomifyPro Studio</p><h2 className="mt-1 text-lg font-semibold">{t.studio.cartTitle}<span className="ml-2 text-sm font-medium text-[#59645d]/50">{t.studio.cartCount(cartCount(cartLines))}</span></h2></div>
              <button type="button" className="grid h-9 w-9 place-items-center rounded-xl border border-[#dce2dd] text-[#59645d]/75 transition hover:bg-[#eef2ef]" onClick={() => setCartOpen(false)} aria-label={t.studio.closePanel}><X size={16} /></button>
            </div>
            {cartLines.length ? <>
              <ul className="flex-1 space-y-3 overflow-y-auto p-4">
                {cartLines.map((line) => <li key={line.id} className="flex gap-3 rounded-2xl border border-[#dce2dd] bg-[#f8faf8] p-3">
                  <div className="grid h-[88px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-xl border border-[#dce2dd] bg-[#f3f5f3]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}<img src={line.overlay || line.photo} alt="" className="h-full w-full object-contain" />
                  </div>
                  <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{line.title}</p><p className="mt-1 truncate text-[11px] text-[#59645d]/50">{line.finish}</p>{line.text ? <p className="mt-1 truncate text-[11px] text-[#59645d]/70">“{line.text}” · {line.font}</p> : null}</div><button type="button" onClick={() => updateQty(line.id, 0)} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#59645d]/45 transition hover:bg-red-400/10 hover:text-red-700" aria-label={t.studio.cartRemove}><Trash2 size={14} /></button></div>
                    <div className="mt-3 flex items-center justify-between"><div className="inline-flex h-7 items-center rounded-lg border border-[#dce2dd]"><button type="button" onClick={() => updateQty(line.id, line.qty - 1)} className="grid h-7 w-7 place-items-center text-[#59645d]/65 hover:text-[#18221b]" aria-label={`${t.studio.quantity} −`}><Minus size={12} /></button><span className="min-w-6 text-center text-[11px]">{line.qty}</span><button type="button" onClick={() => updateQty(line.id, line.qty + 1)} className="grid h-7 w-7 place-items-center text-[#59645d]/65 hover:text-[#18221b]" aria-label={`${t.studio.quantity} +`}><Plus size={12} /></button></div><p className="text-sm font-semibold text-[#18221b]">{(line.total * line.qty).toFixed(2)} <span className="text-[10px] font-medium text-[#59645d]/50">{line.currency === "EUR" ? "€" : line.currency === "CAD" ? "CA$" : "$"}</span></p></div>
                  </div>
                </li>)}
              </ul>
              <div className="border-t border-[#dce2dd] p-5">
                <div className="flex items-center justify-between"><span className="text-sm text-[#59645d]/60">{t.studio.cartTotal}</span><strong className="text-lg">{cartTotal(cartLines).toFixed(2)} <span className="text-xs font-medium text-[#59645d]/50">{cartLines[0]?.currency === "EUR" ? "€" : cartLines[0]?.currency === "CAD" ? "CA$" : "$"}</span></strong></div>
                <p role="status" className={cn("mt-2 text-[11px] leading-relaxed", cartSyncState === "error" ? "text-rose-700" : "text-[#59645d]/45")}>{cartSyncState === "saving" ? t.studio.cartSyncing : cartSyncState === "saved" ? t.studio.cartSynced : cartSyncState === "error" ? t.studio.cartSyncError : t.studio.cartSavedLocal}</p>
                <p className="mt-2 text-[11px] leading-relaxed text-amber-800/70">{t.studio.orderPendingPayment}</p>
                {orderError ? <p role="alert" className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{orderError}</p> : null}
                {orderNumber ? <p role="status" className="mt-2 rounded-lg border border-[#22c55e]/20 bg-[#22c55e]/[0.07] px-3 py-2 text-xs text-[#147a35]">{t.studio.orderCreated(orderNumber)} <Link href="/merchant/orders" onClick={() => setCartOpen(false)} className="ml-1 underline underline-offset-2">{t.merchantOrders.title}</Link></p> : null}
                <button type="button" onClick={() => void createCartOrder()} disabled={orderSaving || cartSyncState !== "saved"} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#22c55e] text-sm font-semibold text-[#06120a] transition hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:opacity-45">{orderSaving ? t.studio.placingOrder : t.studio.placeOrder}</button>
                <button type="button" onClick={() => setCartOpen(false)} className="mt-2 h-10 w-full rounded-xl border border-[#dce2dd] bg-[#f3f5f3] text-sm font-medium text-[#3c473f]/85 transition hover:bg-[#e9ede9]">{t.studio.cartContinue}</button>
              </div>
            </> : <div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl border border-[#22c55e]/15 bg-[#22c55e]/[0.06] text-[#16803a]"><ShoppingBag size={22} /></span><p className="mt-4 max-w-[260px] text-sm text-[#59645d]/55">{orderNumber ? t.studio.orderCreated(orderNumber) : t.studio.cartEmpty}</p>{orderNumber ? <Link href="/merchant/orders" onClick={() => setCartOpen(false)} className="mt-3 text-xs font-medium text-[#16803a] underline underline-offset-2">{t.merchantOrders.title}</Link> : null}<button type="button" onClick={() => setCartOpen(false)} className="mt-5 rounded-xl border border-[#dce2dd] px-4 py-2 text-xs text-[#59645d]/75 hover:bg-[#eef2ef]">{t.studio.cartContinue}</button></div>}
          </aside>
        </div>
      ) : null}
      <div className={cn("studio-mobile-quickbar fixed inset-x-0 bottom-[4.55rem] z-30 px-3 sm:hidden", sheet && "hidden")}>
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-2 rounded-2xl border border-[#d8e8dc] bg-white/95 p-2 shadow-[0_10px_30px_rgba(20,65,36,.13)] backdrop-blur-xl">
          <button type="button" disabled={config.optionSet.lockLayers} onClick={addText} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dce9df] bg-[#f7fbf7] text-xs font-semibold text-[#174b30] disabled:opacity-40"><Type size={17}/>{t.studio.text}</button>
          <button type="button" disabled={config.optionSet.lockLayers} onClick={() => uploadRef.current?.click()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dce9df] bg-[#f7fbf7] text-xs font-semibold text-[#174b30] disabled:opacity-40"><ImagePlus size={17}/>{t.studio.image}</button>
          <button type="button" disabled={config.optionSet.lockLayers} onClick={() => setSheet("graphics")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dce9df] bg-[#f7fbf7] text-xs font-semibold text-[#174b30] disabled:opacity-40"><Shapes size={17}/>Shapes</button>
        </div>
      </div>
      <nav className="studio-mobile-nav fixed inset-x-0 bottom-0 z-50 border-t border-[#d4e5d8] bg-white/96 px-2 pt-1.5 backdrop-blur-xl sm:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          <button type="button" onClick={() => { setLeftTab("design"); setSheet(current => current === "tools" && leftTab === "design" ? null : "tools"); }} className={cn("inline-flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium", sheet === "tools" && leftTab === "design" ? "bg-[#e8f6eb] text-[#126038]" : "text-[#59695e]")}><SlidersHorizontal size={17}/>Edit</button>
          <button type="button" onClick={() => { setSheet(null); setProductPickerOpen(true); }} className="inline-flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium text-[#59695e]"><ShoppingBag size={17}/>{t.studio.product}</button>
          <button type="button" onClick={() => { setLeftTab("layers"); setSheet(current => current === "tools" && leftTab === "layers" ? null : "tools"); }} className={cn("inline-flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium", sheet === "tools" && leftTab === "layers" ? "bg-[#e8f6eb] text-[#126038]" : "text-[#59695e]")}><Layers3 size={17}/>{t.studio.layers}</button>
          <button type="button" onClick={() => setSheet(current => current === "recap" ? null : "recap")} className={cn("inline-flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium", sheet === "recap" ? "bg-[#e8f6eb] text-[#126038]" : "text-[#59695e]")}><LayoutList size={17}/>Export</button>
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
