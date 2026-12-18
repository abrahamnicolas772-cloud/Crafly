import { callTikTokShopApi } from "./client.js";
import type { TikTokCredentials } from "./oauth.js";

type ProductPage = {
  data?: {
    products?: Array<{ id?: string; title?: string; status?: string }>;
    next_page_token?: string;
  };
};

/** Read a bounded page of the authorized shop's catalog without retaining buyer data. */
export async function readTikTokProducts(credentials: TikTokCredentials) {
  const products: Array<{ id: string; title: string; status: string }> = [];
  for (const shop of credentials.shops) {
    const page = await callTikTokShopApi<ProductPage>({
      path: "/product/202309/products/search",
      method: "POST",
      accessToken: credentials.accessToken,
      query: { shop_cipher: shop.cipher, page_size: "20" },
      body: { status: "ALL" },
    });
    for (const product of page.data?.products ?? []) {
      if (product.id) products.push({ id: String(product.id), title: String(product.title ?? ""), status: String(product.status ?? "") });
    }
  }
  return products;
}
