const MAX_BYTES = 1024 * 1024;
const MAX_UPLOAD = 12 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function validateImage(file: File) {
  if (!ALLOWED.includes(file.type) && !/\.(jpe?g|png|webp|gif)$/i.test(file.name)) {
    throw new Error("Format non supporté. Utilisez JPG, PNG, WebP ou GIF.");
  }
  if (file.size > MAX_UPLOAD) {
    throw new Error("Image trop lourde. Maximum 12 Mo.");
  }
}

export async function compressImage(file: File): Promise<Blob> {
  validateImage(file);
  const bitmap = await loadImage(file);
  let width = bitmap.width;
  let height = bitmap.height;
  const maxEdge = 1600;
  if (width > maxEdge || height > maxEdge) {
    const scale = maxEdge / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Compression impossible sur cet appareil.");

  for (let quality = 0.82; quality >= 0.45; quality -= 0.12) {
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvasToJpeg(canvas, quality);
    if (blob.size <= MAX_BYTES) {
      bitmap.close?.();
      return blob;
    }
  }

  width = Math.round(width * 0.7);
  height = Math.round(height * 0.7);
  canvas.width = width;
  canvas.height = height;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  return canvasToJpeg(canvas, 0.55);
}

function loadImage(file: File): Promise<HTMLImageElement & { close?: () => void }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Impossible de lire cette image."));
    };
    img.src = url;
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Compression échouée."))),
      "image/jpeg",
      quality,
    );
  });
}
