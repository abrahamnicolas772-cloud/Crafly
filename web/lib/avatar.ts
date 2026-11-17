export const AVATAR_EVENT = "ch-avatar";

export function avatarStorageKey(email: string) {
  return `ch-avatar:${email.toLowerCase()}`;
}

export function readStoredAvatar(email: string) {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(avatarStorageKey(email));
  } catch {
    return null;
  }
}

export function writeStoredAvatar(email: string, url: string | null) {
  if (typeof window === "undefined") return;
  try {
    const key = avatarStorageKey(email);
    if (url) localStorage.setItem(key, url);
    else localStorage.removeItem(key);
    window.dispatchEvent(new Event(AVATAR_EVENT));
  } catch {
    /* ignore quota */
  }
}
