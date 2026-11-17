export const CLIENT_PROFILE = {
  name: "Léa Martin",
  email: "acheteur@test.local",
  plan: "Studio Pro",
} as const;

export const CLIENT_CREATIONS = [
  {
    id: "cr-01",
    title: "Collier Emma",
    product: "Collier gravé",
    status: "ready",
    dateLabel: "22 oct. 2026",
    thumb: "/products/necklace.jpg",
  },
  {
    id: "cr-02",
    title: "Mug photo",
    product: "Mug céramique",
    status: "draft",
    dateLabel: "19 oct. 2026",
    thumb: "/products/mug.jpg",
  },
  {
    id: "cr-03",
    title: "Tee Script",
    product: "T-shirt",
    status: "workshop",
    dateLabel: "12 oct. 2026",
    thumb: "/products/tee.jpg",
  },
] as const;

export const CLIENT_ORDERS = [
  {
    id: "CMD-1042",
    title: "Hoodie photo",
    status: "production",
    dateLabel: "22 oct. 2026",
    total: "$49",
  },
  {
    id: "CMD-1031",
    title: "Collier Emma",
    status: "delivered",
    dateLabel: "8 oct. 2026",
    total: "$89",
  },
  {
    id: "CMD-1018",
    title: "Coque iPhone",
    status: "delivered",
    dateLabel: "28 sept. 2026",
    total: "$29",
  },
] as const;
