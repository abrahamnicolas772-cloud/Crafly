import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../env.js";
import { AppError } from "../errors.js";

export type StoredFile = {
  driver: "local" | "cloudinary";
  key: string;
  url: string;
  mimeType: string;
  byteSize: number;
};

export async function storeUpload(file: Express.Multer.File): Promise<StoredFile> {
  validateImageUpload(file);
  if (env.STORAGE_DRIVER === "cloudinary") {
    return storeCloudinary(file);
  }
  return storeLocal(file);
}

async function storeLocal(file: Express.Multer.File): Promise<StoredFile> {
  const ext = mimeToExt(file.mimetype);
  const key = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}${ext}`;
  const abs = path.join(env.UPLOAD_DIR, key);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, file.buffer);
  return {
    driver: "local",
    key,
    url: signedLocalUploadUrl(key),
    mimeType: file.mimetype,
    byteSize: file.size,
  };
}

async function storeCloudinary(file: Express.Multer.File): Promise<StoredFile> {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;
  if (!cloud || !apiKey || !apiSecret) {
    throw new Error("Cloudinary env vars are missing");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "customization-hub";
  const toSign = `folder=${folder}&timestamp=${timestamp}&type=authenticated`;
  const uploadSignature = createHmac("sha1", apiSecret).update(toSign).digest("hex");

  const form = new FormData();
  form.set(
    "file",
    new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
    file.originalname,
  );
  form.set("api_key", apiKey);
  form.set("timestamp", String(timestamp));
  form.set("signature", uploadSignature);
  form.set("folder", folder);
  form.set("type", "authenticated");

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/authenticated`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) {
    throw new Error(`Cloudinary upload failed: ${await response.text()}`);
  }
  const body = (await response.json()) as { public_id: string; format: string };
  const deliverySignature = createHmac("sha1", apiSecret)
    .update(`${body.public_id}.${body.format}${apiSecret}`)
    .digest("base64url")
    .slice(0, 8);
  const url = `https://res.cloudinary.com/${cloud}/image/authenticated/s--${deliverySignature}--/${body.public_id}.${body.format}`;
  return {
    driver: "cloudinary",
    key: body.public_id,
    url,
    mimeType: file.mimetype,
    byteSize: file.size,
  };
}

function mimeToExt(mime: string) {
  if (mime === "image/png") return ".png";
  if (mime === "image/jpeg") return ".jpg";
  if (mime === "image/webp") return ".webp";
  return "";
}

export function validateImageUpload(file: Express.Multer.File) {
  const bytes = file.buffer;
  const valid = file.mimetype === "image/jpeg"
    ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : file.mimetype === "image/png"
      ? bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : file.mimetype === "image/webp"
        ? bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"
        : false;
  if (!valid) {
    throw new AppError(400, "Formats acceptés : images JPEG, PNG ou WebP valides.", "INVALID_IMAGE");
  }
}

export function signedLocalUploadUrl(key: string) {
  const expires = Math.floor(Date.now() / 1000) + 15 * 60;
  const signature = createHmac("sha256", env.JWT_SECRET).update(`${key}:${expires}`).digest("base64url");
  return `${env.PUBLIC_BASE_URL.replace(/\/$/, "")}/v1/uploads/${key}?expires=${expires}&signature=${signature}`;
}

export function verifyLocalUploadSignature(key: string, expires: string, signature: string) {
  const expiration = Number(expires);
  if (!Number.isSafeInteger(expiration) || expiration <= Math.floor(Date.now() / 1000) || expiration > Math.floor(Date.now() / 1000) + 16 * 60) return false;
  const expected = createHmac("sha256", env.JWT_SECRET).update(`${key}:${expiration}`).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return false; }
  if (supplied.length !== expected.length) return false;
  return timingSafeEqual(expected, supplied);
}
