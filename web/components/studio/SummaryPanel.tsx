"use client";

import { ALL_PRINT_SIDES, printSideLabel } from "@/components/studio/print-sides";

import { containsForbidden, fieldOf, productionFileName, studioTotalFor, type StudioConfig } from "@/components/studio/studio-config";
import { serializeStudioDraft, writeStudioDraft } from "@/components/studio/studio-draft";
import { productionWarnings, uploadProductionPng, type ProductionFile } from "@/components/studio/production-export";
import { STUDIO_FONTS, STUDIO_FONT_WEIGHTS, STUDIO_OPTIONS, type StudioState } from "@/components/studio/types";
import { addCartLine } from "@/lib/studio-cart";
import { saveStudioDraftAction } from "@/lib/studio-draft-actions";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useEffect } from "react";
import { getStudioAccess, getStudioSummaryAccess, exportPayment, paypalExport } from "@/lib/studio-access";
import { serverExport } from "./server-export";

type CartState = "idle" | "loading" | "success";

export function SummaryPanel({ state, config, captureSnapshot, captureMockup }: { state: StudioState; config: StudioConfig; captureSnapshot: () => string | null; captureMockup: (side: StudioState["printSide"]) => Promise<Blob | null> }) {
  const t = useAppCopy();
  const [cart, setCart] = useState<CartState>("idle");
  const [draft, setDraft] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [readyFiles, setReadyFiles] = useState<Array<{ name: string; label: string; blob: Blob }>>([]);
  const [access, setAccess] = useState<Awaited<ReturnType<typeof getStudioSummaryAccess>> | null>(null);
  const canExport = access?.allowed === true;
  const canPreviewExport = access?.preview === true;
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "paypal">("stripe");
  async function buyExport() {
    try { sessionStorage.setItem("customifypro_pending_export", JSON.stringify(serializeStudioDraft(state, config.optionSet.id))); }
    catch { setDraft("Unable to preserve this design. Save your draft before paying."); setPaymentBusy(false); return; }
    setPaymentBusy(true);
    const result = await exportPayment("checkout");
    if (result.url?.startsWith("https://checkout.stripe.com/")) { window.location.assign(result.url); return; }
    setDraft(result.error ?? "Payment unavailable."); setPaymentBusy(false);
  }
  async function buyPaypal() {
    try { sessionStorage.setItem("customifypro_pending_export", JSON.stringify(serializeStudioDraft(state, config.optionSet.id))); }
    catch { setDraft("Unable to preserve this design. Save your draft before paying."); setPaymentBusy(false); return; }
    setPaymentBusy(true);
    const result = await paypalExport("checkout");
    if (result.url && /^https:\/\/www\.(sandbox\.)?paypal\.com\//.test(result.url)) {
      window.location.assign(result.url); return;
    }
    setDraft(result.error ?? "PayPal unavailable."); setPaymentBusy(false);
  }
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("paypal_export")) {
      const orderId = url.searchParams.get("token");
      if (orderId) void paypalExport("capture", orderId).then(result => {
        setDraft(result.ok ? "Payment confirmed. Your export is ready." : result.error ?? "Payment not confirmed.");
        if (result.ok) setAccess(current => ({ allowed: current?.allowed ?? false, preview: true, trial: false, verified: true }));
        url.searchParams.delete("paypal_export"); url.searchParams.delete("token"); url.searchParams.delete("PayerID");
        window.history.replaceState({}, "", url);
      });
      return;
    }
    const id = url.searchParams.get("export_session");
    if (!id) return;
    void exportPayment("redeem", id).then(result => {
      setDraft(result.ok ? "Payment confirmed. Your export is ready." : result.error ?? "Payment not confirmed.");
      if (result.ok) setAccess(current => ({ allowed: current?.allowed ?? false, preview: true, trial: false, verified: true }));
      url.searchParams.delete("export_session"); window.history.replaceState({}, "", url);
    });
  }, []);
  useEffect(() => {
    let active = true;
    void getStudioSummaryAccess().then(result => {
      if (active) setAccess(current => current?.preview ? current : result);
    }).catch(() => {
      if (active) setAccess(current => current ?? { allowed: false, preview: false, trial: false, verified: false });
    });
    return () => { active = false; };
  }, []);
  const total = studioTotalFor(state, config);
  const option = STUDIO_OPTIONS.find((item) => item.id === state.optionId);
  const font = STUDIO_FONTS.find((item) => item.id === state.fontId);
  const fontWeightLabel = STUDIO_FONT_WEIGHTS.find((item) => item.value === state.fontWeight)?.label;
  const dropdown = fieldOf(config, "dropdown");
  const choice = dropdown?.choices?.[state.choiceIndex];
  const visibleLayers = state.layers.filter((layer) => layer.visible && (layer.kind === "text" ? Boolean(layer.text.trim()) : Boolean(layer.src || layer.originalSrc || layer.clipartId)));
  const exportSides = ALL_PRINT_SIDES.filter((side) => side === state.printSide || visibleLayers.some((layer) => layer.side === side));
  const qualityWarnings = exportSides.flatMap((side) => productionWarnings(state, config, side));
  const sideLabel = (side: StudioState["printSide"]) => printSideLabel(side, t.studio);

  async function downloadSide(side: StudioState["printSide"]) {
    if (exporting || (!canExport && !canPreviewExport)) return;
    setExporting(true);
    setDraftError(false);
    setReadyFiles([]);
    try {
      const [printBlob, mockupBlob] = await Promise.all([
        serverExport(state, config, side),
        captureMockup(side),
      ]);
      if (!mockupBlob) throw new Error("Product mockup is unavailable. Please try again.");
      // One print export entitlement delivers both the artwork and its mockup.
      if (!canExport) setAccess(current => current ? { ...current, preview: false, trial: false } : current);
      const base = `${config.optionSet.sku || config.optionSet.id}-${side}`.replace(/[^a-zA-Z0-9_.-]/g, "-");
      setReadyFiles([
        { blob: printBlob, name: `${base}-print.png`, label: "Print-ready artwork" },
        { blob: mockupBlob, name: `${base}-mockup.png`, label: "Product mockup" },
      ]);
      setDraft("Both files are ready. Download each one below.");
    } catch (error) {
      setDraftError(true);
      setDraft(error instanceof Error ? error.message : t.studio.cartError);
    } finally {
      setExporting(false);
    }
  }

  function downloadReadyFile(file: { name: string; blob: Blob }) {
    const url = URL.createObjectURL(file.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function addToCart() {
    if (cart !== "idle") return;
    if (!(await getStudioAccess())) { setDraft("A subscription is required to add production files to the cart."); return; }
    if (fieldOf(config, "image")?.required && !state.layers.some((layer) => layer.kind === "image" && layer.visible && (layer.src || layer.originalSrc))) {
      setDraft(t.studio.needImage);
      window.setTimeout(() => setDraft(null), 2200);
      return;
    }
    if (fieldOf(config, "text")?.required && !state.layers.some((layer) => layer.kind === "text" && layer.visible && layer.text.trim())) {
      setDraft(t.studio.needText);
      window.setTimeout(() => setDraft(null), 2200);
      return;
    }
    const banned = containsForbidden(state.layers.filter((layer) => layer.kind === "text").map((layer) => layer.text).join("\n"), config.settings.forbiddenWords);
    if (banned) {
      setDraft(t.studio.banned(banned));
      window.setTimeout(() => setDraft(null), 2200);
      return;
    }
    setCart("loading");
    try {
      if (qualityWarnings.length && !window.confirm(`${t.studio.review}\n${qualityWarnings.join("\n")}\n${t.merchantOrders.continueExport}`)) {
        setCart("idle");
        return;
      }
      const productionFiles: ProductionFile[] = [];
      for (const side of exportSides) {
        const blob = await serverExport(state, config, side);
        const id = await uploadProductionPng(blob, side);
        productionFiles.push({ id, side, name: `${config.optionSet.sku || config.optionSet.id}-${side}.png`,
          width: Math.round(config.settings.printWidth / 2.54 * config.settings.dpi),
          height: Math.round(config.settings.printHeight / 2.54 * config.settings.dpi), dpi: config.settings.dpi,
          warnings: productionWarnings(state, config, side) });
      }
      const sides = new Set(state.layers.filter((layer) => layer.visible).map((layer) => layer.side));
      const side = exportSides.filter(id => sides.has(id)).map(sideLabel).join(" / ") || t.studio.front;
      const optionLabel = choice?.label ?? option?.label ?? "";
      addCartLine({
        productId: config.optionSet.id,
        title: config.optionSet.name,
        photo: config.optionSet.mockupSrc,
        overlay: captureSnapshot() || state.imageSrc,
        text: state.text,
        font: [font?.label, state.fontId.startsWith("montserrat") ? fontWeightLabel : null].filter(Boolean).join(" · "),
        finish: [optionLabel, side].filter(Boolean).join(" · "),
        giftWrap: false,
        total,
        currency: config.settings.currency,
        design: serializeStudioDraft(state, config.optionSet.id),
        productionFiles,
      });
      setCart("success");
      window.setTimeout(() => setCart("idle"), 1800);
    } catch (error) {
      setCart("idle");
      setDraftError(true);
      setDraft(error instanceof Error ? error.message : t.studio.cartError);
      window.setTimeout(() => setDraft(null), 2600);
    }
  }

  async function saveDraft() {
    if (savingDraft) return;
    setSavingDraft(true);
    setDraftError(false);
    setDraft(t.studio.savingDraft);
    try {
      const payload = serializeStudioDraft(state, config.optionSet.id);
      const result = await saveStudioDraftAction(config.optionSet.id, payload);
      if (result.data) {
        try { writeStudioDraft(state, config.optionSet.id); } catch { /* Browser cache is optional after server save. */ }
        setDraft(t.studio.draftSaved);
      } else if (process.env.NODE_ENV !== "production") {
        try {
          writeStudioDraft(state, config.optionSet.id);
          setDraft(t.studio.draftSavedLocal);
        } catch {
          setDraftError(true);
          setDraft(result.error ?? t.studio.draftSaveError);
        }
      } else {
        setDraftError(true);
        setDraft(result.error ?? t.studio.draftSaveError);
      }
    } catch {
      setDraftError(true);
      setDraft(t.studio.draftSaveError);
    } finally {
      setSavingDraft(false);
      window.setTimeout(() => setDraft(null), 3200);
    }
  }

  return (
    <aside data-studio-summary="true" className="flex flex-col gap-5 rounded-2xl border border-[#dce2dd] bg-white/95 p-4 shadow-[0_18px_48px_rgba(29,42,32,.06)] backdrop-blur-xl md:p-5">
      <div>
        <h2 className="mt-1 text-lg font-semibold">{t.studio.recap}</h2>
      </div>

      <dl className="space-y-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-[#59645d]/60">{t.studio.product}</dt>
          <dd className="truncate text-right">{config.optionSet.name}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#59645d]/60">{t.studio.sku}</dt>
          <dd>{config.optionSet.sku || config.settings.sku}</dd>
        </div>
        {visibleLayers.some((layer) => layer.kind === "text") ? (
          <div className="flex justify-between gap-3">
            <dt className="text-[#59645d]/60">{t.studio.text}</dt>
            <dd className="min-w-0 break-words text-right">{visibleLayers.filter((layer) => layer.kind === "text").map((layer) => layer.text).join(" · ")}</dd>
          </div>
        ) : null}
        {fieldOf(config, "text") ? (
          <div className="flex justify-between gap-3">
            <dt className="text-[#59645d]/60">{t.studio.font}</dt>
            <dd>{[font?.label, state.fontId.startsWith("montserrat") ? fontWeightLabel : null].filter(Boolean).join(" · ")}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="text-[#59645d]/60">{t.studio.option}</dt>
          <dd>{choice?.label ?? option?.label}</dd>
        </div>
        {fieldOf(config, "color") ? (
          <div className="flex justify-between gap-3">
            <dt className="text-[#59645d]/60">{t.studio.color}</dt>
            <dd className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full border border-[#244832]/25" style={{ background: state.color }} />
              {state.color}
            </dd>
          </div>
        ) : null}
        {fieldOf(config, "image") ? (
          <div className="flex justify-between gap-3">
            <dt className="text-[#59645d]/60">{t.studio.image}</dt>
            <dd className="truncate text-right">{state.imageName ?? t.studio.noImage}</dd>
          </div>
        ) : null}
        {fieldOf(config, "checkbox") ? (
          <div className="flex justify-between gap-3">
            <dt className="text-[#59645d]/60">{t.studio.verso}</dt>
            <dd>{state.extraPrint ? t.studio.yes : t.studio.no}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="text-[#59645d]/60">{t.studio.zone}</dt>
          <dd className="text-right">{exportSides.map(sideLabel).join(" / ") || "—"}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#59645d]/60">{t.studio.file}</dt>
          <dd className="truncate text-right">{productionFileName(config.settings.fileNamePattern, config.optionSet.sku || config.settings.sku, state.printSide)}</dd>
        </div>
      </dl>
      {config.settings.manualReview ? <p className="text-xs text-amber-800">{t.studio.review}</p> : null}
      {qualityWarnings.length ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900" role="status">
        <p className="font-semibold">{t.merchantOrders.qualityCheck}</p>
        <ul className="mt-1 space-y-1">{qualityWarnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
      </div> : null}

      <div className="grid gap-2">
        {access?.trial ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Your free trial includes one PNG export. Choose a side below.</p> : null}
        <label className="text-sm text-[#59645d]">Payment method
          <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as "stripe" | "paypal")} className="mt-1 w-full rounded-xl border border-[#dce2dd] bg-white p-3 text-[#18221b]">
            <option value="stripe">Stripe</option><option value="paypal">PayPal</option>
          </select>
        </label>
        {!canExport && !canPreviewExport ? <button type="button" disabled={paymentBusy || access === null || !access.verified} onClick={() => void (paymentMethod === "stripe" ? buyExport() : buyPaypal())} className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {paymentBusy ? "Processing…" : canPreviewExport ? "Export access available" : "Pay $2.99 to export"}
        </button> : null}
        <Link href="/pricing?from=studio" onClick={() => {
          try { sessionStorage.setItem("customifypro_pending_export", JSON.stringify(serializeStudioDraft(state, config.optionSet.id))); } catch { setDraft("Save your draft before leaving Studio."); }
        }} className="text-center text-xs text-emerald-800 underline">View subscription plans</Link>
        <p role="status" className="min-h-4 text-xs text-[#59645d]">{access !== null && !access.verified ? "Export access could not be verified. Sign in or try again later." : "\u00a0"}</p>
      </div>
      {exportSides.length > 0 ? (
        <div className="space-y-2">
          {exportSides.map((side) => (
            <button key={side} type="button" disabled={exporting || (!canExport && !canPreviewExport)} onClick={() => void downloadSide(side)}
              className="h-10 w-full rounded-xl border border-[#b9dfc4] bg-[#effaf2] text-xs font-semibold text-[#17643b] hover:bg-[#d9efdf] disabled:opacity-50">
              {exporting ? "Preparing files…" : "Prepare print + mockup"} · {sideLabel(side)}
            </button>
          ))}
          {readyFiles.map((file) => <button key={file.name} type="button" onClick={() => downloadReadyFile(file)} className="flex min-h-10 w-full items-center justify-between gap-3 rounded-xl border border-[#b9dfc4] bg-white px-3 text-left text-xs font-semibold text-[#17643b] hover:bg-[#effaf2]"><span>{file.label}</span><span className="truncate text-[10px] font-normal text-[#59645d]">Download PNG ↓</span></button>)}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => void addToCart()}
        disabled={cart !== "idle" || !canExport}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#6af5a3] to-[#31d978] text-sm font-semibold text-[#06120a] shadow-[0_8px_28px_rgba(34,197,94,.22)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(34,197,94,.3)] disabled:opacity-70"
      >
        {cart === "loading" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t.studio.adding}
          </>
        ) : null}
        {cart === "success" ? (
          <>
            <Check className="h-4 w-4" />
            {t.studio.added}
          </>
        ) : null}
        {cart === "idle" ? t.studio.addCart : null}
      </button>

      <button type="button" disabled={savingDraft} onClick={() => void saveDraft()} className="h-11 rounded-xl border border-[#dce2dd] bg-[#f3f5f3] text-sm hover:bg-[#e9ede9] disabled:opacity-50">
        {savingDraft ? t.studio.savingDraft : t.studio.saveDraft}
      </button>
      {draft ? <p role={draftError ? "alert" : "status"} className={`text-center text-xs ${draftError ? "text-rose-700" : "text-emerald-700"}`}>{draft}</p> : null}
      <p className="text-center text-[11px] text-[#59645d]/45">
        {config.settings.termsUrl ? (
          <a href={config.settings.termsUrl} className="underline" target="_blank" rel="noreferrer">
            {t.studio.terms}
          </a>
        ) : null}
        {config.settings.termsUrl && config.settings.privacyUrl ? " · " : null}
        {config.settings.privacyUrl ? (
          <a href={config.settings.privacyUrl} className="underline" target="_blank" rel="noreferrer">
            {t.studio.privacy}
          </a>
        ) : null}
      </p>
    </aside>
  );
}
