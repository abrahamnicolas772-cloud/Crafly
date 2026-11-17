"use client";

import { ClientAvatar } from "@/components/client/ClientAvatar";
import { Button } from "@/components/ui/button";
import { writeStoredAvatar } from "@/lib/avatar";
import { removeAvatarAction, uploadAvatarAction, type AuthState } from "@/lib/actions";
import { useEffect, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";

const initial: AuthState & { url?: string } = { error: null };

function UploadSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-10 px-5">
      <span>{pending ? "Envoi…" : "Enregistrer"}</span>
    </Button>
  );
}

export function ProfilePhotoForm({
  email,
  name,
  avatarUrl,
}: {
  email: string;
  name: string;
  avatarUrl?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(avatarUrl ?? null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [state, action] = useFormState(uploadAvatarAction, initial);
  const [removeError, setRemoveError] = useState<string | null>(null);

  useEffect(() => {
    if (state.url) {
      writeStoredAvatar(email, state.url);
      setPreview(state.url);
      setFileName(null);
    }
  }, [state.url, email]);

  return (
    <div className="space-y-4">
      <h2 className="font-semibold">Photo de profil</h2>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <ClientAvatar email={email} name={name} src={preview} size={88} />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm text-white/45">JPG, PNG ou WebP. 8 Mo maximum.</p>
          <form action={action} className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              name="file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setFileName(file.name);
                const reader = new FileReader();
                reader.onload = () => {
                  const url = String(reader.result || "");
                  setPreview(url);
                  writeStoredAvatar(email, url);
                };
                reader.readAsDataURL(file);
              }}
            />
            <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
              <span>Choisir une photo</span>
            </Button>
            {fileName ? <UploadSubmit /> : null}
            {preview ? (
              <Button
                type="button"
                variant="ghost"
                onClick={async () => {
                  setRemoveError(null);
                  const result = await removeAvatarAction();
                  if (result.error) {
                    setRemoveError(result.error);
                    return;
                  }
                  writeStoredAvatar(email, null);
                  setPreview(null);
                  setFileName(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              >
                Retirer
              </Button>
            ) : null}
          </form>
          {fileName ? <p className="truncate text-xs text-white/40">{fileName}</p> : null}
          {state.error && !preview ? (
            <p className="text-sm text-[#fb7185]">{state.error}</p>
          ) : null}
          {removeError ? <p className="text-sm text-[#fb7185]">{removeError}</p> : null}
        </div>
      </div>
    </div>
  );
}
