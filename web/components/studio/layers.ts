import {
  INITIAL_STUDIO,
  STUDIO_FONTS,
  type LayerKind,
  type PrintSide,
  type StudioLayer,
  type StudioSelection,
  type StudioState,
} from "@/components/studio/types";

function blankLayer(id: string, kind: LayerKind, name: string): StudioLayer {
  return {
    id,
    side: "front",
    kind,
    name,
    visible: true,
    locked: false,
    x: 0.5,
    y: 0.5,
    w: kind === "text" ? 0.7 : 1,
    h: kind === "text" ? 0.2 : 1,
    rotation: 0,
    src: null,
    fileName: null,
    text: "",
    fontId: INITIAL_STUDIO.fontId,
    customFontId: null,
    fontSize: INITIAL_STUDIO.textSize,
    fontWeight: INITIAL_STUDIO.fontWeight,
    bold: true,
    italic: false,
    align: "center",
    color: INITIAL_STUDIO.color,
    clipartId: null,
    groupId: null,
    originalSrc: null,
    naturalWidth: 0,
    naturalHeight: 0,
    mime: "",
    fileBytes: 0,
    hasAlpha: false,
    cropX: 0,
    cropY: 0,
    cropW: 1,
    cropH: 1,
    flipH: false,
    flipV: false,
    orient: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    temperature: 0,
    opacity: 1,
    grayscale: 0,
    blur: 0,
    keepAspect: true,
  };
}

export function parseLayer(raw: unknown, fallbackId: string, fallbackSide: PrintSide = "front"): StudioLayer | null {
  if (typeof raw !== "object" || raw === null) return null;
  const item = raw as Record<string, unknown>;
  const kind: LayerKind =
    item.kind === "text" || item.kind === "clipart" || item.kind === "shape" || item.kind === "image" ? item.kind : "image";
  const id = typeof item.id === "string" && item.id ? item.id : fallbackId;
  const base = blankLayer(id, kind, typeof item.name === "string" ? item.name : kind);
  const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
  return {
    ...base,
    side: item.side === "front" || item.side === "back" || item.side === "sleeve" || item.side === "sleeve-left" || item.side === "sleeve-right" || item.side === "neck-inner" ? item.side : fallbackSide,
    visible: item.visible !== false,
    locked: Boolean(item.locked),
    x: num(item.x, base.x),
    y: num(item.y, base.y),
    w: num(item.w, base.w),
    h: num(item.h, base.h),
    rotation: num(item.rotation, 0),
    src: typeof item.src === "string" ? item.src : null,
    fileName: typeof item.fileName === "string" ? item.fileName : null,
    text: typeof item.text === "string" ? item.text : "",
    fontId: STUDIO_FONTS.some((font) => font.id === item.fontId) ? item.fontId as StudioLayer["fontId"] : base.fontId,
    customFontId: typeof item.customFontId === "string" ? item.customFontId : null,
    fontSize: num(item.fontSize, base.fontSize),
    fontWeight: Math.min(900, Math.max(100, num(item.fontWeight, base.fontWeight))),
    bold: item.bold !== false,
    italic: Boolean(item.italic),
    align: item.align === "left" || item.align === "right" ? item.align : "center",
    color: typeof item.color === "string" ? item.color : base.color,
    clipartId: typeof item.clipartId === "string" ? item.clipartId : null,
    groupId: typeof item.groupId === "string" ? item.groupId : null,
    originalSrc: typeof item.originalSrc === "string" ? item.originalSrc : typeof item.src === "string" ? item.src : null,
    naturalWidth: num(item.naturalWidth, 0),
    naturalHeight: num(item.naturalHeight, 0),
    mime: typeof item.mime === "string" ? item.mime : "",
    fileBytes: num(item.fileBytes, 0),
    hasAlpha: Boolean(item.hasAlpha),
    cropX: num(item.cropX, 0),
    cropY: num(item.cropY, 0),
    cropW: num(item.cropW, 1),
    cropH: num(item.cropH, 1),
    flipH: Boolean(item.flipH),
    flipV: Boolean(item.flipV),
    orient: num(item.orient, 0),
    brightness: num(item.brightness, 0),
    contrast: num(item.contrast, 0),
    saturation: num(item.saturation, 0),
    exposure: num(item.exposure, 0),
    temperature: num(item.temperature, 0),
    opacity: num(item.opacity, 1),
    grayscale: num(item.grayscale, 0),
    blur: num(item.blur, 0),
    keepAspect: item.keepAspect !== false,
  };
}

export function migrateLegacyLayers(state: StudioState): StudioLayer[] {
  if (state.layers.length) return state.layers;
  const layers: StudioLayer[] = [];
  let seq = state.layerSeq;
  if (state.imageSrc) {
    layers.push({
      ...blankLayer(`ly_${seq++}`, "image", state.imageName || "Image"),
      src: state.imageSrc,
      originalSrc: state.imageSrc,
      fileName: state.imageName,
      x: state.imageX,
      y: state.imageY,
      w: state.imageW,
      h: state.imageH,
      rotation: state.rotation,
    });
    if (state.cloneEnabled) {
      layers.push({
        ...blankLayer(`ly_${seq++}`, "image", "Image 2"),
        src: state.imageSrc,
        originalSrc: state.imageSrc,
        fileName: state.imageName,
        x: state.cloneX,
        y: state.cloneY,
        w: state.cloneW,
        h: state.cloneH,
        rotation: state.cloneRotation,
      });
    }
  }
  if (state.text.trim()) {
    layers.push({
      ...blankLayer(`ly_${seq++}`, "text", "Text"),
      text: state.text,
      x: state.textX,
      y: state.textY,
      fontId: state.fontId,
      customFontId: state.customFontId,
      fontSize: state.textSize,
      bold: state.textBold,
      italic: state.textItalic,
      align: state.textAlign,
      color: state.color,
      rotation: state.textRotation,
      w: 0.7,
      h: 0.18,
    });
  }
  if (state.clipartId) {
    layers.push({
      ...blankLayer(`ly_${seq++}`, "clipart", "Clipart"),
      clipartId: state.clipartId,
      x: 0.5,
      y: 0.72,
      w: 0.28,
      h: 0.28,
    });
  }
  return layers.map((layer) => ({ ...layer, side: state.printSide }));
}

export function sideLayers(state: StudioState) {
  return state.layers.filter((layer) => layer.side === state.printSide);
}

export function changePrintSide(state: StudioState, printSide: PrintSide): StudioState {
  if (state.printSide === printSide) return state;
  return syncLegacyFields({ ...state, printSide, selectedIds: [], imageSrc: null, imageName: null, text: "", clipartId: null });
}

export function selectionKind(state: StudioState): StudioSelection {
  if (state.selectedIds.length > 1) return "multi";
  const layer = state.layers.find((item) => item.id === state.selectedIds[0]);
  if (!layer) return "none";
  if (layer.kind === "text") return "text";
  if (layer.kind === "clipart") return "clipart";
  const images = state.layers.filter((item) => item.kind === "image");
  if (images[1]?.id === layer.id) return "clone";
  return "image";
}

export function syncLegacyFields(state: StudioState): StudioState {
  const layers = state.layers;
  const active = layers.filter((item) => item.side === state.printSide);
  const images = active.filter((item) => item.kind === "image");
  const text = active.find((item) => item.kind === "text");
  const clip = active.find((item) => item.kind === "clipart");
  const maxId = layers.reduce((max, item) => {
    const match = /^ly_(\d+)$/.exec(item.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, state.layerSeq);
  const next: StudioState = {
    ...state,
    layers,
    layerSeq: Math.max(state.layerSeq, maxId + 1),
    imageSrc: images[0]?.src ?? null,
    imageName: images[0]?.fileName ?? null,
    imageX: images[0]?.x ?? state.imageX,
    imageY: images[0]?.y ?? state.imageY,
    imageW: images[0]?.w ?? state.imageW,
    imageH: images[0]?.h ?? state.imageH,
    rotation: images[0]?.rotation ?? state.rotation,
    cloneEnabled: Boolean(images[1]),
    cloneX: images[1]?.x ?? state.cloneX,
    cloneY: images[1]?.y ?? state.cloneY,
    cloneW: images[1]?.w ?? state.cloneW,
    cloneH: images[1]?.h ?? state.cloneH,
    cloneRotation: images[1]?.rotation ?? state.cloneRotation,
    text: text?.text ?? "",
    textX: text?.x ?? state.textX,
    textY: text?.y ?? state.textY,
    textSize: text?.fontSize ?? state.textSize,
    fontWeight: text?.fontWeight ?? state.fontWeight,
    textBold: text?.bold ?? state.textBold,
    textItalic: text?.italic ?? state.textItalic,
    textAlign: text?.align ?? state.textAlign,
    textRotation: text?.rotation ?? state.textRotation,
    fontId: text?.fontId ?? state.fontId,
    customFontId: text?.customFontId ?? state.customFontId,
    color: text?.color ?? state.color,
    clipartId: clip?.clipartId ?? null,
  };
  next.selection = selectionKind(next);
  return next;
}

export function selectedLayers(state: StudioState) {
  return state.layers.filter((layer) => state.selectedIds.includes(layer.id));
}

export function patchLayers(state: StudioState, ids: string[], patch: Partial<StudioLayer>): StudioState {
  const grouped = new Set(ids);
  const movingGroups = new Map<string, StudioLayer>();
  if (patch.x !== undefined || patch.y !== undefined) {
    for (const layer of state.layers) {
      if (grouped.has(layer.id) && layer.groupId) movingGroups.set(layer.side + ":" + layer.groupId, layer);
    }
  }
  return syncLegacyFields({
    ...state,
    layers: state.layers.map((layer) => {
      const anchor = layer.groupId ? movingGroups.get(layer.side + ":" + layer.groupId) : undefined;
      if (!grouped.has(layer.id)) {
        if (!anchor || layer.locked) return layer;
        return { ...layer, x: patch.x === undefined ? layer.x : layer.x + patch.x - anchor.x, y: patch.y === undefined ? layer.y : layer.y + patch.y - anchor.y };
      }
      if (layer.locked && !Object.keys(patch).every((key) => key === "locked" || key === "visible")) return layer;
      return { ...layer, ...patch };
    }),
  });
}

export type ImageAsset = {
  previewSrc: string;
  originalSrc: string;
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  mime: string;
  fileBytes: number;
  hasAlpha: boolean;
};

export function resetImageEdits(layer: StudioLayer, asset: ImageAsset): StudioLayer {
  return {
    ...layer,
    // Start with artwork covering the whole printable area. drawEditedImage
    // center-crops to this box so the photo keeps its proportions.
    w: 1,
    h: 1,
    x: 0.5,
    y: 0.5,
    rotation: 0,
    src: asset.previewSrc,
    originalSrc: asset.originalSrc,
    fileName: asset.fileName,
    name: asset.fileName || layer.name,
    naturalWidth: asset.naturalWidth,
    naturalHeight: asset.naturalHeight,
    mime: asset.mime,
    fileBytes: asset.fileBytes,
    hasAlpha: asset.hasAlpha,
    keepAspect: true,
    cropX: 0,
    cropY: 0,
    cropW: 1,
    cropH: 1,
    flipH: false,
    flipV: false,
    orient: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    temperature: 0,
    opacity: 1,
    grayscale: 0,
    blur: 0,
  };
}

export function upsertImage(state: StudioState, asset: ImageAsset | string, fileName?: string, createNew = false): StudioState {
  const payload: ImageAsset =
    typeof asset === "string"
      ? {
          previewSrc: asset,
          originalSrc: asset,
          fileName: fileName || "Image",
          naturalWidth: 0,
          naturalHeight: 0,
          mime: "",
          fileBytes: 0,
          hasAlpha: false,
        }
      : asset;
  const layers = migrateLegacyLayers(state);
  const first = createNew ? undefined : layers.find((layer) => layer.kind === "image" && layer.side === state.printSide);
  if (first) {
    return syncLegacyFields({
      ...state,
      layers: layers.map((layer) => (layer.id === first.id ? resetImageEdits(layer, payload) : layer)),
      selectedIds: [first.id],
    });
  }
  const id = `ly_${state.layerSeq}`;
  const layer: StudioLayer = resetImageEdits(
    { ...blankLayer(id, "image", payload.fileName || "Image"), side: state.printSide, x: 0.5, y: 0.5, w: 1, h: 1 },
    payload,
  );
  return syncLegacyFields({
    ...state,
    layerSeq: state.layerSeq + 1,
    layers: [...layers, layer],
    selectedIds: [id],
  });
}

export function addShapeLayer(state: StudioState, shape: "rectangle" | "circle" | "triangle" | "line"): StudioState {
  const layers = migrateLegacyLayers(state);
  const id = `ly_${state.layerSeq}`;
  const layer: StudioLayer = { ...blankLayer(id, "shape", shape), side: state.printSide,
    x: 0.5, y: 0.5, w: 0.3, h: shape === "line" ? 0.025 : 0.3, clipartId: shape, color: state.color };
  return syncLegacyFields({ ...state, layerSeq: state.layerSeq + 1, layers: [...layers, layer], selectedIds: [id] });
}

export function addTextLayer(state: StudioState, text = ""): StudioState {
  const layers = migrateLegacyLayers(state);
  const id = `ly_${state.layerSeq}`;
  const layer: StudioLayer = {
    ...blankLayer(id, "text", text || "Text"), side: state.printSide, text,
    x: 0.5, y: 0.5, fontId: state.fontId, customFontId: state.customFontId,
    fontSize: state.textSize, fontWeight: state.fontWeight, color: state.color,
  };
  return syncLegacyFields({ ...state, layerSeq: state.layerSeq + 1, layers: [...layers, layer], selectedIds: [id] });
}

export function upsertText(state: StudioState, text: string): StudioState {
  const layers = migrateLegacyLayers(state);
  const existing = layers.find((layer) => layer.kind === "text" && layer.side === state.printSide);
  if (existing) {
    const nextLayers = text.trim()
      ? layers.map((layer) => (layer.id === existing.id ? { ...layer, text } : layer))
      : layers.filter((layer) => layer.id !== existing.id);
    return syncLegacyFields({ ...state, layers: nextLayers, text: text.trim() ? text : "", selectedIds: text.trim() ? [existing.id] : [] });
  }
  if (!text.trim()) return syncLegacyFields({ ...state, layers, text: "" });
  const id = `ly_${state.layerSeq}`;
  const layer: StudioLayer = {
    ...blankLayer(id, "text", "Text"),
    side: state.printSide,
    text,
    x: state.textX,
    y: state.textY,
    fontId: state.fontId,
    customFontId: state.customFontId,
    fontSize: state.textSize,
    fontWeight: state.fontWeight,
    bold: state.textBold,
    italic: state.textItalic,
    align: state.textAlign,
    color: state.color,
    rotation: state.textRotation,
  };
  return syncLegacyFields({
    ...state,
    layerSeq: state.layerSeq + 1,
    layers: [...layers, layer],
    selectedIds: [id],
  });
}

export function addClipartLayer(state: StudioState, clipartId: string, name: string): StudioState {
  const layers = migrateLegacyLayers(state);
  const id = `ly_${state.layerSeq}`;
  const layer: StudioLayer = {
    ...blankLayer(id, "clipart", name || "Clipart"),
    side: state.printSide,
    clipartId,
    w: 0.28,
    h: 0.28,
    x: Math.min(0.8, 0.4 + layers.filter((item) => item.kind === "clipart").length * 0.08),
    y: 0.72,
  };
  return syncLegacyFields({
    ...state,
    layerSeq: state.layerSeq + 1,
    layers: [...layers, layer],
    selectedIds: [id],
  });
}

export function duplicateLayers(state: StudioState, ids: string[]): StudioState {
  const copies: StudioLayer[] = [];
  let seq = state.layerSeq;
  const groupMap = new Map<string, string>();
  for (const layer of state.layers) {
    if (!ids.includes(layer.id)) continue;
    const id = `ly_${seq++}`;
    let groupId = layer.groupId;
    if (groupId) {
      if (!groupMap.has(groupId)) groupMap.set(groupId, `g_${seq}`);
      groupId = groupMap.get(groupId) ?? null;
    }
    copies.push({
      ...layer,
      id,
      name: `${layer.name} copy`,
      x: Math.min(0.92, layer.x + 0.08),
      y: Math.min(0.92, layer.y + 0.08),
      groupId,
    });
  }
  return syncLegacyFields({
    ...state,
    layerSeq: seq,
    layers: [...state.layers, ...copies],
    selectedIds: copies.map((item) => item.id),
  });
}

export function removeLayers(state: StudioState, ids: string[]): StudioState {
  const removable = new Set(state.layers.filter((layer) => ids.includes(layer.id) && !layer.locked).map((layer) => layer.id));
  const removedText = state.layers.some((layer) => removable.has(layer.id) && layer.kind === "text");
  const layers = state.layers.filter((layer) => !removable.has(layer.id));
  const clearLegacyText = removedText && !layers.some((layer) => layer.kind === "text");
  return syncLegacyFields({
    ...state,
    layers,
    ...(clearLegacyText ? { text: "" } : {}),
    selectedIds: state.selectedIds.filter((id) => !removable.has(id)),
  });
}

export function moveLayer(state: StudioState, id: string, toIndex: number): StudioState {
  const from = state.layers.findIndex((layer) => layer.id === id);
  if (from < 0) return state;
  const next = [...state.layers];
  const [item] = next.splice(from, 1);
  const index = Math.max(0, Math.min(next.length, toIndex));
  next.splice(index, 0, item);
  return syncLegacyFields({ ...state, layers: next });
}

export function zShift(state: StudioState, ids: string[], dir: "front" | "back" | "forward" | "backward"): StudioState {
  let layers = [...state.layers];
  const set = new Set(ids);
  if (dir === "front") {
    const moving = layers.filter((layer) => set.has(layer.id));
    layers = [...layers.filter((layer) => !set.has(layer.id)), ...moving];
  } else if (dir === "back") {
    const moving = layers.filter((layer) => set.has(layer.id));
    layers = [...moving, ...layers.filter((layer) => !set.has(layer.id))];
  } else if (dir === "forward") {
    for (let i = layers.length - 2; i >= 0; i -= 1) {
      if (set.has(layers[i].id) && !set.has(layers[i + 1].id)) {
        [layers[i], layers[i + 1]] = [layers[i + 1], layers[i]];
      }
    }
  } else {
    for (let i = 1; i < layers.length; i += 1) {
      if (set.has(layers[i].id) && !set.has(layers[i - 1].id)) {
        [layers[i], layers[i - 1]] = [layers[i - 1], layers[i]];
      }
    }
  }
  return syncLegacyFields({ ...state, layers });
}

export function groupSelected(state: StudioState): StudioState {
  const ids = state.selectedIds;
  if (ids.length < 2) return state;
  const groupId = `g_${state.layerSeq}`;
  return syncLegacyFields({
    ...state,
    layerSeq: state.layerSeq + 1,
    layers: state.layers.map((layer) => (ids.includes(layer.id) ? { ...layer, groupId } : layer)),
  });
}

export function ungroupSelected(state: StudioState): StudioState {
  const groups = new Set(state.layers.filter((layer) => state.selectedIds.includes(layer.id) && layer.groupId).map((layer) => layer.groupId as string));
  return syncLegacyFields({
    ...state,
    layers: state.layers.map((layer) => (layer.groupId && groups.has(layer.groupId) ? { ...layer, groupId: null } : layer)),
  });
}

export function alignLayers(
  state: StudioState,
  ids: string[],
  mode: "left" | "centerX" | "right" | "top" | "centerY" | "bottom",
): StudioState {
  const items = state.layers.filter((layer) => ids.includes(layer.id));
  if (!items.length) return state;
  const minX = Math.min(...items.map((layer) => layer.x - layer.w / 2));
  const maxX = Math.max(...items.map((layer) => layer.x + layer.w / 2));
  const minY = Math.min(...items.map((layer) => layer.y - layer.h / 2));
  const maxY = Math.max(...items.map((layer) => layer.y + layer.h / 2));
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  return syncLegacyFields({
    ...state,
    layers: state.layers.map((layer) => {
      if (!ids.includes(layer.id) || layer.locked) return layer;
      if (mode === "left") return { ...layer, x: (items.length === 1 ? 0 : minX) + layer.w / 2 };
      if (mode === "right") return { ...layer, x: (items.length === 1 ? 1 : maxX) - layer.w / 2 };
      if (mode === "centerX") return { ...layer, x: items.length === 1 ? 0.5 : midX };
      if (mode === "top") return { ...layer, y: (items.length === 1 ? 0 : minY) + layer.h / 2 };
      if (mode === "bottom") return { ...layer, y: (items.length === 1 ? 1 : maxY) - layer.h / 2 };
      return { ...layer, y: items.length === 1 ? 0.5 : midY };
    }),
  });
}

export function distributeLayers(state: StudioState, ids: string[], axis: "h" | "v"): StudioState {
  const items = state.layers.filter((layer) => ids.includes(layer.id) && !layer.locked).sort((a, b) => (axis === "h" ? a.x - b.x : a.y - b.y));
  if (items.length < 3) return state;
  const first = items[0];
  const last = items[items.length - 1];
  const span = axis === "h" ? last.x - first.x : last.y - first.y;
  const step = span / (items.length - 1);
  const pos = new Map(items.map((layer, index) => [layer.id, (axis === "h" ? first.x : first.y) + step * index]));
  return syncLegacyFields({
    ...state,
    layers: state.layers.map((layer) => {
      const value = pos.get(layer.id);
      if (value === undefined) return layer;
      return axis === "h" ? { ...layer, x: value } : { ...layer, y: value };
    }),
  });
}

export function layerOverflow(layer: StudioLayer) {
  const left = layer.x - layer.w / 2;
  const right = layer.x + layer.w / 2;
  const top = layer.y - layer.h / 2;
  const bottom = layer.y + layer.h / 2;
  return left < -0.02 || top < -0.02 || right > 1.02 || bottom > 1.02;
}
