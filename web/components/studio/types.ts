export const STUDIO_FONTS = [
  { id: "script", label: "Script", family: '"Segoe Script", "Brush Script MT", cursive', preview: "Emma" },
  { id: "serif", label: "Serif", family: 'Georgia, "Times New Roman", serif', preview: "Emma" },
  { id: "sans", label: "Sans", family: "Inter, system-ui, sans-serif", preview: "EMMA" },
  { id: "montserrat", label: "Montserrat", family: "var(--font-montserrat), sans-serif", preview: "CustomifyPro" },
  { id: "montserrat-alternates", label: "Montserrat Alternates", family: "var(--font-montserrat-alternates), sans-serif", preview: "CustomifyPro" },
  { id: "montserrat-subrayada", label: "Montserrat Subrayada", family: "var(--font-montserrat-subrayada), sans-serif", preview: "CustomifyPro" },
] as const;

export type StudioFontId = (typeof STUDIO_FONTS)[number]["id"];
export const STUDIO_FONT_WEIGHTS = [
  { value: 100, label: "Thin" },
  { value: 200, label: "ExtraLight" },
  { value: 300, label: "Light" },
  { value: 400, label: "Regular" },
  { value: 500, label: "Medium" },
  { value: 600, label: "SemiBold" },
  { value: 700, label: "Bold" },
  { value: 800, label: "ExtraBold" },
  { value: 900, label: "Black" },
] as const;

export const STUDIO_OPTIONS = [
  { id: "classic", label: "Coupe classique", extra: 0 },
  { id: "oversize", label: "Oversize", extra: 6 },
  { id: "fitted", label: "Ajusté", extra: 3 },
] as const;

export type StudioOptionId = (typeof STUDIO_OPTIONS)[number]["id"];
export type PrintSide = "front" | "back" | "sleeve" | "sleeve-left" | "sleeve-right" | "neck-inner";
export type StudioSelection = "none" | "image" | "clone" | "text" | "clipart" | "multi";
export type TextAlign = "left" | "center" | "right";
export type LayerKind = "image" | "text" | "clipart" | "shape";

export type ImagePresetId = "original" | "natural" | "bright" | "warm" | "cool" | "bw" | "contrast" | "vintage";

export type StudioLayer = {
  id: string;
  side: PrintSide;
  kind: LayerKind;
  name: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  src: string | null;
  fileName: string | null;
  text: string;
  fontId: StudioFontId;
  customFontId: string | null;
  fontSize: number;
  fontWeight: number;
  bold: boolean;
  italic: boolean;
  align: TextAlign;
  color: string;
  clipartId: string | null;
  groupId: string | null;
  originalSrc: string | null;
  naturalWidth: number;
  naturalHeight: number;
  mime: string;
  fileBytes: number;
  hasAlpha: boolean;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  flipH: boolean;
  flipV: boolean;
  orient: number;
  brightness: number;
  contrast: number;
  saturation: number;
  exposure: number;
  temperature: number;
  opacity: number;
  grayscale: number;
  blur: number;
  keepAspect: boolean;
};

export type StudioState = {
  imageSrc: string | null;
  imageName: string | null;
  text: string;
  optionId: StudioOptionId;
  choiceIndex: number;
  extraPrint: boolean;
  color: string;
  fontId: StudioFontId;
  customFontId: string | null;
  textX: number;
  textY: number;
  zoom: number;
  rotation: number;
  printSide: PrintSide;
  clipartId: string | null;
  selection: StudioSelection;
  imageX: number;
  imageY: number;
  imageW: number;
  imageH: number;
  textSize: number;
  fontWeight: number;
  textBold: boolean;
  textItalic: boolean;
  textAlign: TextAlign;
  textRotation: number;
  cloneEnabled: boolean;
  cloneX: number;
  cloneY: number;
  cloneW: number;
  cloneH: number;
  cloneRotation: number;
  layers: StudioLayer[];
  selectedIds: string[];
  layerSeq: number;
  panX: number;
  panY: number;
  snapTolerance: number;
};

export const STUDIO_BASE_PRICE = 39;
export const STUDIO_EXTRA_PRINT = 8;
export const STUDIO_TEXT_MAX = 30;
export const STUDIO_PRODUCT_SRC = "/products/tee.svg";

export const INITIAL_STUDIO: StudioState = {
  imageSrc: null,
  imageName: null,
  text: "",
  optionId: "classic",
  choiceIndex: 0,
  extraPrint: false,
  color: "#22c55e",
  fontId: "script",
  customFontId: null,
  textX: 0.5,
  textY: 0.42,
  zoom: 1,
  rotation: 0,
  printSide: "front",
  clipartId: null,
  selection: "none",
  imageX: 0.5,
  imageY: 0.5,
  imageW: 1,
  imageH: 1,
  textSize: 42,
  fontWeight: 500,
  textBold: true,
  textItalic: false,
  textAlign: "center",
  textRotation: 0,
  cloneEnabled: false,
  cloneX: 0.62,
  cloneY: 0.62,
  cloneW: 1,
  cloneH: 1,
  cloneRotation: 0,
  layers: [],
  selectedIds: [],
  layerSeq: 1,
  panX: 0,
  panY: 0,
  snapTolerance: 6,
};

export const VIEW_ZOOM_MIN = 0.25;
export const VIEW_ZOOM_MAX = 4;

export function studioTotal(state: StudioState) {
  const option = STUDIO_OPTIONS.find((item) => item.id === state.optionId);
  return STUDIO_BASE_PRICE + (option?.extra ?? 0) + (state.extraPrint ? STUDIO_EXTRA_PRINT : 0);
}

export function fontFamily(id: StudioFontId, customFamily?: string | null) {
  if (customFamily) return customFamily;
  return STUDIO_FONTS.find((item) => item.id === id)?.family ?? STUDIO_FONTS[2].family;
}
