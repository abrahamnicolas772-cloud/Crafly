import { ingestImageFile, type ImageAsset } from "@/components/studio/image-edit";

export async function compressImageFile(file: File): Promise<{ src: string; name: string } & Partial<ImageAsset>> {
  const result = await ingestImageFile(file, 25, ["png", "jpeg", "jpg", "webp"]);
  if (!result.ok) throw new Error(result.error);
  return {
    src: result.asset.previewSrc,
    name: result.asset.fileName,
    ...result.asset,
  };
}
