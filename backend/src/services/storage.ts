import { createHmac, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../env.js";

export type StoredFile = {
  driver: "local" | "cloudinary";
  key: string;
  url: string;
  mimeType: string;
  byteSize: number;
};

export async function storeUpload(file: Express.Multer.File): Promise<StoredFile> {
  if (env.STORAGE_DRIVER === "cloudinary") {
    return storeCloudinary(file);
  }
  return storeLocal(file);
}

async function storeLocal(file: Express.Multer.File): Promise<StoredFile> {
  const ext = path.extname(file.originalname) || mimeToExt(file.mimetype);
  const key = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}${ext}`;
  const abs = path.join(env.UPLOAD_DIR, key);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, file.buffer);
  return {
    driver: "local",
    key,
    url: `${env.PUBLIC_BASE_URL}/uploads/${key}`,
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
  const toSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = createHmac("sha1", apiSecret).update(toSign).digest("hex");

  const form = new FormData();
  form.set(
    "file",
    new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
    file.originalname,
  );
  form.set("api_key", apiKey);
  form.set("timestamp", String(timestamp));
  form.set("signature", signature);
  form.set("folder", folder);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) {
    throw new Error(`Cloudinary upload failed: ${await response.text()}`);
  }
  const body = (await response.json()) as { public_id: string; secure_url: string };
  return {
    driver: "cloudinary",
    key: body.public_id,
    url: body.secure_url,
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
