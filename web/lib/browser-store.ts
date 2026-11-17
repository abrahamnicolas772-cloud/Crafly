export function readStore<T>(key: string, fallback: T, parse: (raw: unknown) => T | null): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return parse(JSON.parse(raw) as unknown) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}
