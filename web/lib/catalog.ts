export type OverlayShape = "circle" | "rect";

export type OverlayZone = {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: OverlayShape;
};

export const CATALOG = [
  {
    id: "necklace",
    title: "Collier gravé",
    sku: "NL-EM-24K",
    price: "89 $",
    text: "Emma",
    font: "Script" as const,
    material: "Or 24k",
    photo: "/products/necklace.jpg",
    print: false,
    blurb: "Gravure du prénom sur médaille or.",
    overlay: { x: 50, y: 62, w: 32, h: 32, shape: "circle" as const },
  },
  {
    id: "mug",
    title: "Mug photo",
    sku: "MUG-EM-09",
    price: "29 $",
    text: "Emma",
    font: "Script" as const,
    material: "Céramique",
    photo: "/products/mug.jpg",
    print: true,
    blurb: "Photo et texte imprimés sur céramique.",
    overlay: { x: 50, y: 50, w: 36, h: 44, shape: "rect" as const },
  },
  {
    id: "tee",
    title: "T-shirt photo",
    sku: "TEE-LE-04",
    price: "39 $",
    text: "LEO",
    font: "Sans" as const,
    material: "Coton 180g",
    photo: "/products/tee.jpg",
    print: true,
    blurb: "Impression textile haute définition.",
    overlay: { x: 50, y: 44, w: 32, h: 36, shape: "rect" as const },
  },
  {
    id: "case",
    title: "Coque iPhone",
    sku: "CSE-CA-12",
    price: "24 $",
    text: "Camille",
    font: "Sans" as const,
    material: "Polycarbonate",
    photo: "/products/case.jpg",
    print: true,
    blurb: "Coque personnalisée, photo + nom.",
    overlay: { x: 50, y: 48, w: 46, h: 64, shape: "rect" as const },
  },
] as const;

export type CatalogProduct = (typeof CATALOG)[number];

export function getProduct(id: string) {
  return CATALOG.find((item) => item.id === id) ?? null;
}
