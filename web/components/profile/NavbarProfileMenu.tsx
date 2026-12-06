"use client";

import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { uploadAvatarAction, removeAvatarAction, logoutAction } from "@/lib/actions";
import { AVATAR_EVENT, readStoredAvatar, writeStoredAvatar } from "@/lib/avatar";
import type { SessionUser } from "@/lib/mock-auth";
import { ArrowUpRight, Camera, Check, ChevronDown, LoaderCircle, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

async function avatarPreview(file: File) {
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Lecture impossible."));
      image.src = src;
    });
    const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Aperçu indisponible.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(src);
  }
}

export function NavbarProfileMenu({ user, homeHref, spaceLabel }: { user: SessionUser; homeHref: string; spaceLabel: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);

  useEffect(() => {
    const sync = () => setHasPhoto(Boolean(readStoredAvatar(user.email)));
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    sync();
    window.addEventListener(AVATAR_EVENT, sync);
    window.addEventListener("storage", sync);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(AVATAR_EVENT, sync);
      window.removeEventListener("storage", sync);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [user.email]);

  async function onPhotoSelected(file?: File) {
    if (!file) return;
    setError(null);
    setNotice(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choisissez une image JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("La photo doit faire 8 Mo maximum.");
      return;
    }

    const previous = readStoredAvatar(user.email);
    const preview = await avatarPreview(file).catch(() => null);
    if (!preview) {
      setError("Impossible de lire cette photo.");
      return;
    }

    writeStoredAvatar(user.email, preview);
    setBusy(true);
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadAvatarAction({ error: null }, formData);
    setBusy(false);
    if (result.error || !result.url) {
      if (readStoredAvatar(user.email)) setNotice("Photo gardée sur cet appareil. La synchronisation du compte est indisponible.");
      else {
        writeStoredAvatar(user.email, previous);
        setError(result.error || "Impossible d’enregistrer la photo.");
      }
    } else {
      writeStoredAvatar(user.email, result.url);
      setNotice("Photo de profil mise à jour.");
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  async function removePhoto() {
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await removeAvatarAction();
    setBusy(false);
    writeStoredAvatar(user.email, null);
    if (result.error) setNotice("Photo retirée de cet appareil. La suppression du compte est indisponible.");
    else setNotice("Photo retirée.");
  }

  return (
    <div ref={rootRef} className="relative">
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="hidden" onChange={(event) => void onPhotoSelected(event.target.files?.[0])} />
      <button
        type="button"
        aria-label={`Profil de ${user.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { setOpen((value) => !value); setError(null); setNotice(null); }}
        className={`group inline-flex h-11 items-center gap-2 rounded-2xl border px-1.5 pr-3 transition duration-200 ${open ? "border-[#4ade80]/35 bg-[#22c55e]/[0.08]" : "border-white/[0.09] bg-white/[0.035] hover:border-white/[0.16] hover:bg-white/[0.06]"}`}
      >
        <span className="rounded-full p-[2px] ring-1 ring-[#4ade80]/30 transition group-hover:ring-[#4ade80]/70"><ProfileAvatar email={user.email} name={user.name} role={user.role} size={32} /></span>
        <span className="hidden max-w-28 text-left sm:block"><span className="block truncate text-[11px] font-semibold leading-tight text-white/90">{user.name}</span><span className="mt-0.5 block text-[9px] uppercase tracking-[0.12em] text-white/40">Compte</span></span>
        <ChevronDown className={`hidden h-3.5 w-3.5 text-white/40 transition sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div role="menu" className="absolute right-0 top-[calc(100%+12px)] z-[70] w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-[22px] border border-white/[0.10] bg-[#0c100d]/95 p-2 shadow-[0_28px_90px_rgba(0,0,0,.62)] backdrop-blur-2xl">
          <div className="rounded-[16px] border border-white/[0.06] bg-white/[0.025] p-3.5">
            <div className="flex items-center gap-3">
              <ProfileAvatar email={user.email} name={user.name} role={user.role} size={44} />
              <div className="min-w-0"><p className="truncate text-[13px] font-semibold text-white">{user.name}</p><p className="mt-0.5 truncate text-[11px] text-white/40">{user.email}</p></div>
              <span className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#4ade80]/15 bg-[#22c55e]/[0.08] text-[#4ade80]"><UserRound className="h-3.5 w-3.5" /></span>
            </div>
            <div className={`mt-3 grid gap-2 ${hasPhoto ? "grid-cols-2" : "grid-cols-1"}`}>
              <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-white/[0.035] text-[10px] font-medium text-white/75 transition hover:border-[#4ade80]/30 hover:bg-[#22c55e]/[0.06] hover:text-white disabled:opacity-50 ${hasPhoto ? "" : "w-full"}`}>
                {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5 text-[#4ade80]" />}{hasPhoto ? "Changer la photo" : "Ajouter une photo"}
              </button>
              {hasPhoto ? <button type="button" disabled={busy} onClick={() => void removePhoto()} className="h-9 rounded-xl border border-white/[0.09] text-[10px] font-medium text-white/55 transition hover:border-rose-400/25 hover:text-rose-200 disabled:opacity-50">Retirer la photo</button> : null}
            </div>
          </div>

          {notice ? <p role="status" className="mt-2 flex items-center gap-1.5 px-2 py-1.5 text-[10px] text-[#86efac]"><Check className="h-3 w-3" />{notice}</p> : null}
          {error ? <p role="alert" className="mt-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-2.5 py-2 text-[10px] leading-relaxed text-rose-200">{error}</p> : null}

          <Link href={homeHref} role="menuitem" onClick={() => setOpen(false)} className="mt-2 flex h-10 items-center justify-between rounded-xl px-3 text-[11px] font-medium text-white/65 transition hover:bg-white/[0.05] hover:text-white"><span>{spaceLabel}</span><ArrowUpRight className="h-3.5 w-3.5 text-white/35" /></Link>
          <form action={logoutAction}>
            <button type="submit" role="menuitem" className="flex h-10 w-full items-center gap-2 rounded-xl px-3 text-[11px] font-medium text-white/45 transition hover:bg-rose-400/[0.06] hover:text-rose-200"><LogOut className="h-3.5 w-3.5" />Déconnexion</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
