export const CART_KEY = "hub_studio_cart";
export const CART_EVENT = "hub-cart";

export type StudioCartLine = {
  id: string;
  productId: string;
  title: string;
  photo: string;
  overlay: string | null;
  text: string;
  font: string;
  finish: string;
  giftWrap: boolean;
  total: number;
  currency?: "USD" | "EUR" | "CAD";
  design?: Record<string, unknown>;
  productionFiles?: import("@/components/studio/production-export").ProductionFile[];
  qty: number;
};

function persistableSrc(src: string | null) {
  if (!src) return null;
  if (src.startsWith("data:") && src.length > 180_000) return null;
  return src;
}

function emit() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CART_EVENT));
}

export function readCart(): StudioCartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as StudioCartLine[]) : [];
  } catch {
    return [];
  }
}

function writeCart(lines: StudioCartLine[]) {
  window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  emit();
}

export function replaceCart(lines: StudioCartLine[]) {
  writeCart(lines.slice(0, 30));
}

export function addCartLine(line: Omit<StudioCartLine, "id" | "qty">) {
  const next: StudioCartLine = {
    ...line,
    photo: line.photo.startsWith("data:") ? persistableSrc(line.photo) ?? "/products/tee.svg" : line.photo,
    overlay: persistableSrc(line.overlay),
    id: `cart_${Date.now()}`,
    qty: 1,
  };
  writeCart([next, ...readCart()].slice(0, 30));
  emit();
  window.dispatchEvent(new Event("hub-cart-open"));
  return next;
}

export function updateQty(id: string, qty: number) {
  if (qty < 1) {
    writeCart(readCart().filter((line) => line.id !== id));
    return;
  }
  writeCart(readCart().map((line) => (line.id === id ? { ...line, qty } : line)));
}

export function clearCart() {
  writeCart([]);
}

export function cartCount(lines = readCart()) {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export function cartTotal(lines = readCart()) {
  return lines.reduce((sum, line) => sum + line.total * line.qty, 0);
}
