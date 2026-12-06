"use client";

import {
  RETENTION_DAYS,
  TEAM_ROLES,
  type MerchantSettingsData,
} from "@/lib/settings-schema";
import { Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#22c55e]/50 focus:ring-2 focus:ring-[#22c55e]/10";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}

type Props = {
  form: MerchantSettingsData;
  patch: <K extends keyof MerchantSettingsData>(key: K, value: MerchantSettingsData[K]) => void;
  onFileError: (message: string) => void;
};

function readAsset(file: File, onDone: (dataUrl: string) => void, onError: (message: string) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") onDone(reader.result);
  };
  reader.onerror = () => onError("Lecture du fichier impossible.");
  reader.readAsDataURL(file);
}

export function MerchantAdvancedSettings({ form, patch, onFileError }: Props) {
  const filePreview = form.fileNamePattern
    .replace("{order}", "CMD-1042")
    .replace("{sku}", form.sku || "SKU")
    .replace("{side}", "front");

  return (
    <>
      <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/15">
        <h2 className="text-lg font-semibold">Widget & webhooks</h2>
        <div className="mt-4 grid gap-4">
          <Field label="Domaines autorisés (un par ligne)">
            <textarea
              className={`${inputClass} h-24 py-2`}
              value={form.allowedDomains}
              onChange={(e) => patch("allowedDomains", e.target.value)}
            />
          </Field>
          <Field label="Webhook commandes">
            <input className={inputClass} value={form.webhookUrl} onChange={(e) => patch("webhookUrl", e.target.value)} placeholder="https://" />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/15">
        <h2 className="text-lg font-semibold">Zones & fichier atelier</h2>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-[#22c55e]" checked={form.printFront} onChange={(e) => patch("printFront", e.target.checked)} />
            Recto
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-[#22c55e]" checked={form.printBack} onChange={(e) => patch("printBack", e.target.checked)} />
            Verso
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-[#22c55e]" checked={form.printSleeve} onChange={(e) => patch("printSleeve", e.target.checked)} />
            Manche
          </label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <Field label="Bleed mm">
            <input className={inputClass} type="number" value={form.bleedMm} onChange={(e) => patch("bleedMm", Number(e.target.value))} />
          </Field>
          <Field label="Marge sécurité mm">
            <input className={inputClass} type="number" value={form.safetyMm} onChange={(e) => patch("safetyMm", Number(e.target.value))} />
          </Field>
          <Field label="DPI preview">
            <input className={inputClass} type="number" value={form.previewDpi} onChange={(e) => patch("previewDpi", Number(e.target.value))} />
          </Field>
          <Field label="Rétention">
            <select className={inputClass} value={form.retentionDays} onChange={(e) => patch("retentionDays", Number(e.target.value) as MerchantSettingsData["retentionDays"])}>
              {RETENTION_DAYS.map((days) => (
                <option key={days} value={days} className="bg-[#101411]">
                  {days} jours
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Nommage fichier">
          <input className={inputClass} value={form.fileNamePattern} onChange={(e) => patch("fileNamePattern", e.target.value)} />
        </Field>
        <p className="mt-2 text-xs text-white/40">Exemple : {filePreview}</p>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/15">
        <h2 className="text-lg font-semibold">Polices & cliparts</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Police TTF / OTF / WOFF">
            <input
              className={inputClass}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                readAsset(
                  file,
                  (dataUrl) =>
                    patch("customFonts", [...form.customFonts, { id: `font-${form.customFonts.length + 1}`, name: file.name.replace(/\.[^.]+$/, ""), dataUrl }]),
                  onFileError,
                );
                e.target.value = "";
              }}
            />
          </Field>
          <Field label="Clipart">
            <input
              className={inputClass}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file || !file.type.startsWith("image/")) {
                  onFileError("Clipart : image requise.");
                  return;
                }
                readAsset(
                  file,
                  (dataUrl) =>
                    patch("cliparts", [...form.cliparts, { id: `clip-${form.cliparts.length + 1}`, name: file.name.replace(/\.[^.]+$/, ""), dataUrl }]),
                  onFileError,
                );
                e.target.value = "";
              }}
            />
          </Field>
        </div>
        <ul className="mt-3 space-y-1 text-xs text-white/60">
          {form.customFonts.map((font) => (
            <li key={font.id} className="flex justify-between gap-2">
              {font.name}
              <button type="button" onClick={() => patch("customFonts", form.customFonts.filter((item) => item.id !== font.id))}>
                Retirer
              </button>
            </li>
          ))}
          {form.cliparts.map((art) => (
            <li key={art.id} className="flex justify-between gap-2">
              {art.name}
              <button type="button" onClick={() => patch("cliparts", form.cliparts.filter((item) => item.id !== art.id))}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/15">
        <h2 className="text-lg font-semibold">Modération</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-[#22c55e]" checked={form.manualReview} onChange={(e) => patch("manualReview", e.target.checked)} />
            Revue manuelle avant prod
          </label>
          <Field label="Seuil alerte quota %">
            <input className={inputClass} type="number" value={form.quotaAlertPercent} onChange={(e) => patch("quotaAlertPercent", Number(e.target.value))} />
          </Field>
          <Field label="Taille min texte (px)">
            <input className={inputClass} type="number" value={form.minFontPx} onChange={(e) => patch("minFontPx", Number(e.target.value))} />
          </Field>
          <Field label="Mots interdits (virgules)">
            <input className={inputClass} value={form.forbiddenWords} onChange={(e) => patch("forbiddenWords", e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-[#22c55e]" checked={form.transparentBg} onChange={(e) => patch("transparentBg", e.target.checked)} />
            Fond transparent
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-[#22c55e]" checked={form.watermarkPreview} onChange={(e) => patch("watermarkPreview", e.target.checked)} />
            Filigrane aperçu
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/15">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Équipe</h2>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs"
            onClick={() =>
              patch("team", [
                ...form.team,
                { id: `tm-${form.team.length + 1}`, name: "Nouveau", email: "atelier@test.local", role: "atelier" },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {form.team.map((member, index) => (
            <div key={member.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_8rem_auto]">
              <input
                className={inputClass}
                value={member.name}
                onChange={(e) => patch("team", form.team.map((item, i) => (i === index ? { ...item, name: e.target.value } : item)))}
              />
              <input
                className={inputClass}
                value={member.email}
                onChange={(e) => patch("team", form.team.map((item, i) => (i === index ? { ...item, email: e.target.value } : item)))}
              />
              <select
                className={inputClass}
                value={member.role}
                onChange={(e) =>
                  patch("team", form.team.map((item, i) => (i === index ? { ...item, role: e.target.value as (typeof TEAM_ROLES)[number] } : item)))
                }
              >
                {TEAM_ROLES.map((role) => (
                  <option key={role} value={role} className="bg-[#101411]">
                    {role}
                  </option>
                ))}
              </select>
              <button type="button" className="grid h-11 w-11 place-items-center rounded-xl border border-white/10" onClick={() => patch("team", form.team.filter((item) => item.id !== member.id))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/15">
        <h2 className="text-lg font-semibold">Légal</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="URL CGV">
            <input className={inputClass} value={form.termsUrl} onChange={(e) => patch("termsUrl", e.target.value)} />
          </Field>
          <Field label="URL confidentialité">
            <input className={inputClass} value={form.privacyUrl} onChange={(e) => patch("privacyUrl", e.target.value)} />
          </Field>
        </div>
      </section>
    </>
  );
}
