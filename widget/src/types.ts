export type WidgetOptions = {
  apiBase: string;
  apiKey: string;
  tenantId: string;
  productId?: string;
  productTitle?: string;
  productImage?: string;
  overlayX?: string;
  overlayY?: string;
  overlayW?: string;
  overlayH?: string;
  overlayShape?: string;
  brandColor?: string;
};

export type FontOption = {
  id: string;
  label: string;
  family: string;
};

export const MAX_TEXT = 30;

export const FONTS: FontOption[] = [
  { id: "sans", label: "Sans", family: "Inter, system-ui, sans-serif" },
  { id: "serif", label: "Serif", family: 'Georgia, "Times New Roman", serif' },
  { id: "script", label: "Script", family: '"Segoe Script", "Palatino Linotype", cursive' },
];
