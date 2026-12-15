import type { Order } from "@/lib/types";
import type { ProductionFile } from "@/components/studio/production-export";

export function orderProductionFiles(order: Order): ProductionFile[] {
  return (order.customizations ?? []).flatMap((item) => item.extra?.productionFiles ?? []);
}

export function productionFileOwner(order: Order, id: string) {
  return order.customizations?.find((item) => item.extra?.productionFiles?.some((file) => file.id === id))?.id;
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index++) {
    const byte = bytes[index];
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function fetchProductionFile(file: ProductionFile) {
  const response = await fetch(`/api/production-files/${encodeURIComponent(file.id)}`);
  if (!response.ok) throw new Error("Production file unavailable.");
  return response.blob();
}

export async function productionZip(files: ProductionFile[]) {
  const local: BlobPart[] = [], central: BlobPart[] = [];
  let offset = 0, centralSize = 0;
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    const data = new Uint8Array(await (await fetchProductionFile(file)).arrayBuffer());
    const name = new TextEncoder().encode(`${index + 1}-${file.name.replace(/[^a-zA-Z0-9_.-]/g, "-")}`);
    const crc = crc32(data);
    const header = new Uint8Array(30 + name.length), h = new DataView(header.buffer);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); header.set(name, 30);
    const directory = new Uint8Array(46 + name.length), d = new DataView(directory.buffer);
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint32(16, crc, true);
    d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, name.length, true); d.setUint32(42, offset, true); directory.set(name, 46);
    local.push(header, data); central.push(directory); offset += header.length + data.length; centralSize += directory.length;
  }
  const end = new Uint8Array(22), e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, centralSize, true); e.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: "application/zip" });
}
