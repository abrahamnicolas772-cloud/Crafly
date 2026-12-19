"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { STUDIO_FONTS } from "@/components/studio/types";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { OPTION_FIELD_TYPES, OPTION_SETS, PRODUCT_MOCKUPS, type OptionFieldType, type OptionSet } from "@/lib/mock-merchant";
import { cn } from "@/lib/cn";
import { defaultField, FILE_FORMATS, FONT_IDS, OPTION_SET_EXTRAS, type OptionFieldConfig } from "@/lib/settings-schema";
import { getTenantConfigAction, saveTenantConfigAction } from "@/lib/tenant-config-actions";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MerchantToast, useMerchantToast } from "./MerchantToast";

type Draft = {
  basePrice?: number;
  id?: string;
  name: string;
  fields: OptionFieldConfig[];
  active: boolean;
  sku: string;
  mockupSrc: string;
  printX: number;
  printY: number;
  printW: number;
  printH: number;
  rotateEnabled: boolean;
  scaleMin: number;
  scaleMax: number;
  lockLayers: boolean;
  charWhitelist: string;
  curvedText: boolean;
  shopifyVariantId: string;
  extraFront: number;
  extraBack: number;
  extraSleeve: number;
  extraShopify: number;
  extraTiktok: number;
  extraWalmart: number;
};

const emptyDraft: Draft = {
  name: "",
  fields: [],
  active: true,
  sku: "",
  mockupSrc: "/products/tee.svg",
  printX: 0.28,
  printY: 0.3,
  printW: 0.22,
  printH: 0.28,
  ...OPTION_SET_EXTRAS,
};

function parseOptionSet(input: Draft) {
  const name = input.name.trim();
  if (name.length < 2) {
    return { success: false as const, error: "Le nom doit contenir au moins 2 caractères." };
  }
  if (input.fields.length < 1) {
    return { success: false as const, error: "Choisissez au moins un champ." };
  }
  if (input.printW < 0.05 || input.printH < 0.05) {
    return { success: false as const, error: "La zone d’impression est trop petite." };
  }
  return { success: true as const, data: input };
}

function fieldLabel(id: OptionFieldType) {
  return OPTION_FIELD_TYPES.find((field) => field.id === id)?.label ?? id;
}

const fieldInput = "mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#22c55e]/50 focus:ring-2 focus:ring-[#22c55e]/10";

export function MerchantOptionSets() {
  const [sets, setSets] = useState<OptionSet[]>([]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { message, toast } = useMerchantToast();
  const t = useAppCopy();

  useEffect(() => {
    let active = true;
    void getTenantConfigAction<OptionSet[]>("option_sets").then((result) => {
      if (!active) return;
      if (result.error) {
        setError(result.error);
        setSets([]);
      } else {
        setSets(result.data ?? OPTION_SETS);
      }
    });
    return () => { active = false; };
  }, []);

  async function persist(next: OptionSet[]) {
    setSaving(true);
    setError(null);
    const result = await saveTenantConfigAction("option_sets", next);
    if (result.error) {
      setError(result.error);
      setSaving(false);
      return false;
    }
    setSets(next);
    setSaving(false);
    return true;
  }

  const title = draft.id ? t.optionSets.edit : t.optionSets.create;
  const selectedMockup = PRODUCT_MOCKUPS.find((model) => model.src === draft.mockupSrc);

  function openCreate() {
    setDraft(emptyDraft);
    setError(null);
    setOpen(true);
  }

  function openEdit(set: OptionSet) {
    setDraft({
      id: set.id,
      basePrice: set.basePrice,
      name: set.name,
      fields: set.fields,
      active: set.active,
      sku: set.sku,
      mockupSrc: set.mockupSrc,
      printX: set.printX,
      printY: set.printY,
      printW: set.printW,
      printH: set.printH,
      rotateEnabled: set.rotateEnabled,
      scaleMin: set.scaleMin,
      scaleMax: set.scaleMax,
      lockLayers: set.lockLayers,
      charWhitelist: set.charWhitelist,
      curvedText: set.curvedText,
      shopifyVariantId: set.shopifyVariantId,
      extraFront: set.extraFront,
      extraBack: set.extraBack,
      extraSleeve: set.extraSleeve,
      extraShopify: set.extraShopify,
      extraTiktok: set.extraTiktok,
      extraWalmart: set.extraWalmart,
    });
    setError(null);
    setOpen(true);
  }

  function toggleField(id: OptionFieldType) {
    setDraft((current) => {
      const exists = current.fields.some((field) => field.type === id);
      return {
        ...current,
        fields: exists ? current.fields.filter((field) => field.type !== id) : [...current.fields, defaultField(id)],
      };
    });
  }

  function patchField(type: OptionFieldType, next: OptionFieldConfig) {
    setDraft((current) => ({
      ...current,
      fields: current.fields.map((field) => (field.type === type ? next : field)),
    }));
  }

  async function save() {
    const parsed = parseOptionSet(draft);
    if (!parsed.success) {
      setError(parsed.error);
      return;
    }
    const value = parsed.data;
    const fieldTypes = value.fields.map((field) => field.type);
    let persisted = false;
    if (draft.id) {
      persisted = await persist(
        sets.map((set) =>
          set.id === draft.id
            ? {
                ...set,
                basePrice: value.basePrice,
                name: value.name,
                fieldTypes,
                fields: value.fields,
                active: value.active,
                sku: value.sku,
                mockupSrc: value.mockupSrc,
                printX: value.printX,
                printY: value.printY,
                printW: value.printW,
                printH: value.printH,
                rotateEnabled: value.rotateEnabled,
                scaleMin: value.scaleMin,
                scaleMax: value.scaleMax,
                lockLayers: value.lockLayers,
                charWhitelist: value.charWhitelist,
                curvedText: value.curvedText,
                shopifyVariantId: value.shopifyVariantId,
                extraFront: value.extraFront,
                extraBack: value.extraBack,
                extraSleeve: value.extraSleeve,
                extraShopify: value.extraShopify,
                extraTiktok: value.extraTiktok,
                extraWalmart: value.extraWalmart,
              }
            : set,
        ),
      );
      if (persisted) toast("Option Set mis à jour");
    } else {
      persisted = await persist([
        {
          id: `os-${sets.length + 1}`,
          basePrice: value.basePrice,
          name: value.name,
          fieldTypes,
          fields: value.fields,
          createdAt: "2026-10-25T12:00:00.000Z",
          createdAtLabel: "25 oct. 2026",
          active: value.active,
          sku: value.sku,
          mockupSrc: value.mockupSrc,
          printX: value.printX,
          printY: value.printY,
          printW: value.printW,
          printH: value.printH,
          rotateEnabled: value.rotateEnabled,
          scaleMin: value.scaleMin,
          scaleMax: value.scaleMax,
          lockLayers: value.lockLayers,
          charWhitelist: value.charWhitelist,
          curvedText: value.curvedText,
          shopifyVariantId: value.shopifyVariantId,
          extraFront: value.extraFront,
          extraBack: value.extraBack,
          extraSleeve: value.extraSleeve,
          extraShopify: value.extraShopify,
          extraTiktok: value.extraTiktok,
          extraWalmart: value.extraWalmart,
        },
        ...sets,
      ]);
      if (persisted) toast("Option Set créé");
    }
    if (persisted) setOpen(false);
  }

  async function duplicate(set: OptionSet) {
    const saved = await persist([
      {
        ...set,
        id: `${set.id}-copy`,
        name: `${set.name} (copie)`,
        createdAt: "2026-10-25T12:00:00.000Z",
        createdAtLabel: "25 oct. 2026",
      },
      ...sets,
    ]);
    if (saved) toast("Option Set dupliqué");
  }

  async function remove(id: string) {
    if (await persist(sets.filter((set) => set.id !== id))) toast("Option Set supprimé");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">{t.optionSets.kicker}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.optionSets.title}</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="landing-cta inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#06120a]"
        >
          <Plus className="h-4 w-4" />
          {t.optionSets.create}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sets.map((set) => (
          <article key={set.id} className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/20">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{set.name}</h2>
                <p className="mt-1 text-sm text-white/50">{set.createdAtLabel}</p>
                <p className="mt-1 text-xs text-white/40">SKU {set.sku || "—"}</p>
              </div>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs",
                  set.active ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-100" : "border-white/10 bg-white/5 text-white/55",
                )}
              >
                {set.active ? t.optionSets.active : t.optionSets.inactive}
              </span>
            </div>
            <p className="mt-4 text-sm text-white/70">{t.optionSets.fields(set.fields.length)}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
                {set.fieldTypes.map((field) => (
                <span key={field} className="rounded-full border border-[#22c55e]/15 bg-[#22c55e]/[0.06] px-2 py-0.5 text-[11px] text-[#a7f3c1]">
                  {fieldLabel(field)}
                </span>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => openEdit(set)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/10">
                <Pencil className="h-3.5 w-3.5" />
                {t.optionSets.editBtn}
              </button>
              <button type="button" disabled={saving} onClick={() => void duplicate(set)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-45">
                <Copy className="h-3.5 w-3.5" />
                {t.optionSets.duplicate}
              </button>
              <button type="button" disabled={saving} onClick={() => void remove(set.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/20 px-3 py-1.5 text-xs text-red-200 hover:bg-red-500/10 disabled:opacity-45">
                <Trash2 className="h-3.5 w-3.5" />
                {t.optionSets.remove}
              </button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={title} className="max-h-[90vh] max-w-2xl overflow-y-auto border-white/[0.08] bg-[#101411]/95 shadow-[0_40px_120px_rgba(0,0,0,.65)]">
          <div className="space-y-4">
            {error ? <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">{error}</p> : null}
            <label className="block text-sm">
              Nom
              <input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className={fieldInput} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                SKU / produit lié
                <input value={draft.sku} onChange={(event) => setDraft((current) => ({ ...current, sku: event.target.value }))} className={fieldInput} />
              </label>
              <label className="block text-sm">
                Modèle du produit
                <select
                  value={selectedMockup?.id ?? "custom"}
                  onChange={(event) => {
                    const model = PRODUCT_MOCKUPS.find((item) => item.id === event.target.value);
                    if (model) setDraft((current) => ({ ...current, mockupSrc: model.src, printX: model.x, printY: model.y, printW: model.w, printH: model.h }));
                  }}
                  className={fieldInput}
                >
                  {PRODUCT_MOCKUPS.map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}
                  <option value="custom">Image personnalisée</option>
                </select>
                {!selectedMockup ? <input aria-label="URL du mockup personnalisé" value={draft.mockupSrc} onChange={(event) => setDraft((current) => ({ ...current, mockupSrc: event.target.value }))} className={fieldInput} /> : null}
              </label>
            </div>
            <fieldset>
              <legend className="text-sm">Zone print (0–1)</legend>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {(
                  [
                    ["printX", "X"],
                    ["printY", "Y"],
                    ["printW", "L"],
                    ["printH", "H"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-xs text-white/50">
                    {label}
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={1}
                      value={draft[key]}
                      onChange={(event) => setDraft((current) => ({ ...current, [key]: Number(event.target.value) }))}
                      className={fieldInput}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block text-sm">
              Variante Shopify
              <input value={draft.shopifyVariantId} onChange={(event) => setDraft((current) => ({ ...current, shopifyVariantId: event.target.value }))} className={fieldInput} />
            </label>
            <label className="block text-sm">
              Prix de base du produit
              <input type="number" min={0} max={9999} step="0.01" value={draft.basePrice ?? 39} onChange={(event) => setDraft((current) => ({ ...current, basePrice: Number(event.target.value) }))} className={fieldInput} />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["extraFront", "Surcoût recto"],
                  ["extraBack", "Surcoût verso"],
                  ["extraSleeve", "Surcoût manche"],
                  ["extraShopify", "Surcoût Shopify"],
                  ["extraTiktok", "Surcoût TikTok"],
                  ["extraWalmart", "Surcoût Walmart"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block text-xs text-white/50">
                  {label}
                  <input type="number" min={0} value={draft[key]} onChange={(event) => setDraft((current) => ({ ...current, [key]: Number(event.target.value) }))} className={fieldInput} />
                </label>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs text-white/50">
                Échelle min
                <input type="number" step="0.1" value={draft.scaleMin} onChange={(event) => setDraft((current) => ({ ...current, scaleMin: Number(event.target.value) }))} className={fieldInput} />
              </label>
              <label className="block text-xs text-white/50">
                Échelle max
                <input type="number" step="0.1" value={draft.scaleMax} onChange={(event) => setDraft((current) => ({ ...current, scaleMax: Number(event.target.value) }))} className={fieldInput} />
              </label>
            </div>
            <label className="block text-sm">
              Liste blanche caractères (vide = tout)
              <input value={draft.charWhitelist} onChange={(event) => setDraft((current) => ({ ...current, charWhitelist: event.target.value }))} className={fieldInput} />
            </label>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-[#22c55e]" checked={draft.rotateEnabled} onChange={(event) => setDraft((current) => ({ ...current, rotateEnabled: event.target.checked }))} />
                Rotation
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-[#22c55e]" checked={draft.lockLayers} onChange={(event) => setDraft((current) => ({ ...current, lockLayers: event.target.checked }))} />
                Calques verrouillés
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-[#22c55e]" checked={draft.curvedText} onChange={(event) => setDraft((current) => ({ ...current, curvedText: event.target.checked }))} />
                Texte courbe
              </label>
            </div>
            <fieldset>
              <legend className="text-sm">Champs configurables</legend>
              <div className="mt-2 grid gap-2">
                {OPTION_FIELD_TYPES.map((field) => (
                  <label key={field.id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">
                    <input type="checkbox" checked={draft.fields.some((item) => item.type === field.id)} onChange={() => toggleField(field.id)} className="accent-[#22c55e]" />
                    {field.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {draft.fields.map((field) => (
              <FieldRules key={field.type} field={field} onChange={(next) => patchField(field.type, next)} />
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(event) => setDraft((current) => ({ ...current, active: event.target.checked }))}
                className="accent-[#22c55e]"
              />
              Actif
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-xl border border-white/10 px-4 text-sm">
                Annuler
              </button>
              <button type="button" disabled={saving} onClick={() => void save()} className="landing-cta h-10 rounded-xl px-4 text-sm font-semibold text-[#06120a] disabled:opacity-50">
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <MerchantToast message={message} />
    </div>
  );
}

function FieldRules({ field, onChange }: { field: OptionFieldConfig; onChange: (next: OptionFieldConfig) => void }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <p className="text-sm font-medium">{fieldLabel(field.type)}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" className="accent-[#22c55e]" checked={field.required} onChange={(e) => onChange({ ...field, required: e.target.checked })} />
          Obligatoire
        </label>
        <label className="block text-xs text-white/50">
          Surcoût $
          <input type="number" min={0} value={field.extraCost} onChange={(e) => onChange({ ...field, extraCost: Number(e.target.value) })} className={fieldInput} />
        </label>
        {field.type === "text" ? (
          <>
            <label className="block text-xs text-white/50">
              Max caractères
              <input type="number" min={1} value={field.maxChars ?? 30} onChange={(e) => onChange({ ...field, maxChars: Number(e.target.value) })} className={fieldInput} />
            </label>
            <div className="flex flex-wrap gap-2 text-xs">
              {FONT_IDS.map((font) => {
                const selected = field.fonts?.includes(font) ?? false;
                return (
                  <label key={font} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      className="accent-[#22c55e]"
                      checked={selected}
                      onChange={() => {
                        const current = field.fonts ?? [];
                        const fonts = selected ? current.filter((item) => item !== font) : [...current, font];
                        onChange({ ...field, fonts: fonts.length ? fonts : current });
                      }}
                    />
                    {STUDIO_FONTS.find((item) => item.id === font)?.label ?? font}
                  </label>
                );
              })}
            </div>
          </>
        ) : null}
        {field.type === "image" ? (
          <>
            <label className="block text-xs text-white/50">
              Poids max Mo
              <input type="number" step="0.5" value={field.maxFileMb ?? 5} onChange={(e) => onChange({ ...field, maxFileMb: Number(e.target.value) })} className={fieldInput} />
            </label>
            <div className="flex flex-wrap gap-2 text-xs">
              {FILE_FORMATS.map((format) => {
                const selected = field.fileTypes?.includes(format) ?? false;
                return (
                  <label key={format} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      className="accent-[#22c55e]"
                      checked={selected}
                      onChange={() => {
                        const current = field.fileTypes ?? [];
                        const fileTypes = selected ? current.filter((item) => item !== format) : [...current, format];
                        onChange({ ...field, fileTypes: fileTypes.length ? fileTypes : current });
                      }}
                    />
                    {format}
                  </label>
                );
              })}
            </div>
          </>
        ) : null}
        {field.type === "dropdown" ? (
          <label className="col-span-full block text-xs text-white/50">
            Choix (libellé:surcoût, une ligne)
            <textarea
              className={`${fieldInput} h-24 py-2`}
              value={(field.choices ?? []).map((choice) => `${choice.label}:${choice.extra}`).join("\n")}
              onChange={(e) => {
                const choices = e.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => {
                    const [label, extraRaw] = line.split(":");
                    return { label: (label || "Option").trim(), extra: Number(extraRaw || 0) };
                  });
                onChange({ ...field, choices });
              }}
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
