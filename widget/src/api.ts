export async function uploadPhoto(apiBase: string, apiKey: string, tenantId: string, blob: Blob) {
  const body = new FormData();
  body.set("file", blob, "photo.jpg");
  body.set("kind", "original");
  const res = await fetch(`${apiBase}/v1/uploads?tenantId=${encodeURIComponent(tenantId)}`, {
    method: "POST",
    headers: { "X-Api-Key": apiKey },
    body,
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()) as { id: string; url: string };
}

export async function createCustomization(
  apiBase: string,
  apiKey: string,
  tenantId: string,
  payload: {
    productId?: string;
    productTitle?: string;
    customerText: string;
    font: string;
    assetIds: string[];
    extra: Record<string, unknown>;
  },
) {
  const res = await fetch(`${apiBase}/v1/customizations?tenantId=${encodeURIComponent(tenantId)}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

async function errorMessage(res: Response) {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    return body.error?.message || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}
