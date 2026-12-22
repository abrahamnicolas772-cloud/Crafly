import type { PrintSide } from "./types";

/** Built-in side photographs, mirrored for the opposite sleeve. */
export function apparelViewSrc(front: string, side: PrintSide): string {
  const match = front.match(/\/((?:tee|hoodie))-photo\.png(?:\?.*)?$/i);
  if (!match) return front;
  const product = match[1].toLowerCase();
  if (side === "back") return `/products/${product}-back-photo.png`;
  if (side === "sleeve-left" || side === "sleeve-right") return `/products/${product}-side-${side === "sleeve-left" ? "left" : "right"}.png`;
  return front;
}

export function hasApparelSideView(front: string) {
  return /\/(?:tee|hoodie)-photo\.png(?:\?.*)?$/i.test(front);
}
