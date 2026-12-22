import { migrateLegacyLayers, parseLayer, syncLegacyFields } from "@/components/studio/layers";
import {
  INITIAL_STUDIO,
  STUDIO_FONTS,
  type PrintSide,
  type StudioFontId,
  type StudioOptionId,
  type StudioState,
  type TextAlign,
} from "@/components/studio/types";

export const STUDIO_DRAFT_KEY = "crafly_studio_draft";
export type StudioDraft = StudioState & {
  optionSetId: string;
  savedAt: string;
};

type SerializedStudioDraft = StudioState & {
  optionSetId: string;
  savedAt: string;
  images: Record<string, string>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function num(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function parseStudioDraft(raw: unknown): StudioDraft | null {
  if (!isRecord(raw)) return null;
  const optionSetId = typeof raw.optionSetId === "string" ? raw.optionSetId : "";
  if (!optionSetId) return null;
  const textAlign: TextAlign =
    raw.textAlign === "left" || raw.textAlign === "right" || raw.textAlign === "center" ? raw.textAlign : "center";
  const printSide: PrintSide = raw.printSide === "back" || raw.printSide === "sleeve" || raw.printSide === "sleeve-left" || raw.printSide === "sleeve-right" || raw.printSide === "neck-inner" ? raw.printSide : "front";
  const fontId: StudioFontId = STUDIO_FONTS.some((font) => font.id === raw.fontId) ? raw.fontId as StudioFontId : "script";
  const optionId: StudioOptionId =
    raw.optionId === "oversize" || raw.optionId === "fitted" || raw.optionId === "classic" ? raw.optionId : "classic";
  const selectedIds = Array.isArray(raw.selectedIds)
    ? raw.selectedIds.filter((item): item is string => typeof item === "string")
    : [];
  const imageData = isRecord(raw.images) ? raw.images : {};
  const resolveImage = (value: unknown) => {
    if (typeof value !== "string") return null;
    if (!value.startsWith("draft-image:")) return value;
    const resolved = imageData[value.slice("draft-image:".length)];
    return typeof resolved === "string" ? resolved : null;
  };
  const layers = Array.isArray(raw.layers)
    ? raw.layers
        .map((item, index) => {
          if (!isRecord(item)) return null;
          return parseLayer({ ...item, src: resolveImage(item.src), originalSrc: resolveImage(item.originalSrc) }, `ly_m${index}`, printSide);
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    : [];

  const parsed: StudioState = {
    ...INITIAL_STUDIO,
    imageSrc: resolveImage(raw.imageSrc),
    imageName: typeof raw.imageName === "string" ? raw.imageName : null,
    text: typeof raw.text === "string" ? raw.text : INITIAL_STUDIO.text,
    optionId,
    choiceIndex: num(raw.choiceIndex, 0),
    extraPrint: Boolean(raw.extraPrint),
    color: typeof raw.color === "string" ? raw.color : INITIAL_STUDIO.color,
    fontId,
    fontWeight: Math.min(900, Math.max(100, num(raw.fontWeight, INITIAL_STUDIO.fontWeight))),
    customFontId: typeof raw.customFontId === "string" ? raw.customFontId : null,
    textX: num(raw.textX, INITIAL_STUDIO.textX),
    textY: num(raw.textY, INITIAL_STUDIO.textY),
    zoom: num(raw.zoom, 1),
    rotation: num(raw.rotation, 0),
    printSide,
    clipartId: typeof raw.clipartId === "string" ? raw.clipartId : null,
    selection: "none",
    imageX: num(raw.imageX, 0.5),
    imageY: num(raw.imageY, 0.5),
    imageW: num(raw.imageW, 1),
    imageH: num(raw.imageH, 1),
    textSize: num(raw.textSize, 42),
    textBold: raw.textBold !== false,
    textItalic: Boolean(raw.textItalic),
    textAlign,
    textRotation: num(raw.textRotation, 0),
    cloneEnabled: Boolean(raw.cloneEnabled),
    cloneX: num(raw.cloneX, 0.62),
    cloneY: num(raw.cloneY, 0.62),
    cloneW: num(raw.cloneW, 1),
    cloneH: num(raw.cloneH, 1),
    cloneRotation: num(raw.cloneRotation, 0),
    layers,
    selectedIds,
    layerSeq: num(raw.layerSeq, 1),
    panX: num(raw.panX, 0),
    panY: num(raw.panY, 0),
    snapTolerance: num(raw.snapTolerance, 6),
  };
  const migrated = syncLegacyFields({ ...parsed, layers: Array.isArray(raw.layers) ? layers : migrateLegacyLayers(parsed) });

  return {
    ...migrated,
    optionSetId,
    savedAt: typeof raw.savedAt === "string" ? raw.savedAt : new Date().toISOString(),
  };
}

export function serializeStudioDraft(state: StudioState, optionSetId: string): SerializedStudioDraft {
  const images: Record<string, string> = {};
  const imageIds = new Map<string, string>();
  const storeImage = (src: string | null) => {
    if (!src?.startsWith("data:")) return src;
    let id = imageIds.get(src);
    if (!id) {
      id = `image-${imageIds.size + 1}`;
      imageIds.set(src, id);
      images[id] = src;
    }
    return `draft-image:${id}`;
  };
  const mapped = {
    ...state,
    imageSrc: storeImage(state.imageSrc),
    layers: state.layers.map((layer) => ({
      ...layer,
      src: storeImage(layer.src),
      originalSrc: storeImage(layer.originalSrc),
    })),
  };
  return { ...syncLegacyFields(mapped), optionSetId, savedAt: new Date().toISOString(), images };
}

export function readStudioDraft(): StudioDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STUDIO_DRAFT_KEY);
    if (!raw) return null;
    return parseStudioDraft(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export function writeStudioDraft(state: StudioState, optionSetId: string) {
  const payload = serializeStudioDraft(state, optionSetId);
  window.localStorage.setItem(STUDIO_DRAFT_KEY, JSON.stringify(payload));
}
