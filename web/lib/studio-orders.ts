import { clearCart, type StudioCartLine } from "@/lib/studio-cart";

const ARCHIVE_KEY = "hub_atelier_archive";

export const ORDERS_KEY = "hub_studio_orders";

export type StudioOrder = {
  id: string;
  number: string;
  status: "À produire";
  total: number;
  placed_label: string;
  lines: {
    title: string;
    text: string;
    finish: string;
    qty: number;
    total: number;
    photo: string;
    overlay: string | null;
  }[];
};

export function readOrders(): StudioOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as StudioOrder[]) : [];
  } catch {
    return [];
  }
}

export function placeOrder(lines: StudioCartLine[], total: number): StudioOrder {
  const id = `ord_${Date.now()}`;
  const number = `HUB-${String(1000 + (Date.now() % 9000))}`;
  const order: StudioOrder = {
    id,
    number,
    status: "À produire",
    total,
    placed_label: "25 oct. 2026",
    lines: lines.map((line) => ({
      title: line.title,
      text: line.text,
      finish: line.finish,
      qty: line.qty,
      total: line.total,
      photo: line.photo,
      overlay: line.overlay,
    })),
  };

  window.localStorage.setItem(ORDERS_KEY, JSON.stringify([order, ...readOrders()].slice(0, 40)));
  window.dispatchEvent(new Event("hub-orders"));

  const archive = JSON.parse(window.localStorage.getItem(ARCHIVE_KEY) || "[]") as unknown[];
  const files = order.lines.map((line, index) => ({
    id: `${id}_${index}`,
    name: line.text ? `${line.title} — ${line.text}` : line.title,
    product: line.title,
    channel: "Studio",
    status: "À produire",
    received_label: order.placed_label,
    thumb: line.overlay || line.photo,
    order: order.number,
    text: line.text,
  }));
  window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify([...files, ...archive].slice(0, 40)));

  clearCart();
  return order;
}
