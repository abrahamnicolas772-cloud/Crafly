import type { Order } from "./types";

const KEY = "ch-admin-extra-orders";

export function readExtraOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    return [];
  }
}

export function writeExtraOrders(items: Order[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("ch-admin-orders"));
}

export function allOrders(): Order[] {
  return readExtraOrders();
}

export function addOrder(order: Order) {
  writeExtraOrders([order, ...readExtraOrders()]);
}
