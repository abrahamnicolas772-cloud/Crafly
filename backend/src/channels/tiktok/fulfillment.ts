import { pool } from "../../db/pool.js";
import { AppError } from "../../errors.js";
import { callTikTokShopApi } from "./client.js";
import { getFreshTikTokCredentials } from "./oauth.js";
import { getTikTokOrderDetails } from "./sync.js";

type Provider = { id: string; name: string };

async function context(tenantId: string, orderId: string) {
  const order = (await pool.query(`SELECT external_order_id, platform, workshop_stage, shipping_tracking
    FROM orders WHERE id=$1 AND tenant_id=$2`, [orderId, tenantId])).rows[0];
  if (!order || order.platform !== "tiktok" || order.workshop_stage !== "shipped" || !order.shipping_tracking)
    throw new AppError(409, "Une expédition TikTok complète est requise.", "FULFILLMENT_NOT_READY");
  if (!/^[A-Za-z0-9._/-]{4,50}$/.test(order.shipping_tracking)) throw new AppError(400, "Numéro de suivi TikTok invalide.", "INVALID_TRACKING");
  const credentials = await getFreshTikTokCredentials(tenantId);
  if (!credentials.grantedScopes.some((s) => s.toLowerCase() === "seller.logistics"))
    throw new AppError(409, "Activez Logistics Basic et réautorisez TikTok Shop.", "TIKTOK_SCOPE_REQUIRED");
  if (!/^\d+$/.test(order.external_order_id)) throw new AppError(400, "Identifiant TikTok invalide.", "INVALID_ORDER_ID");
  for (const shop of credentials.shops) {
    const details = await getTikTokOrderDetails(credentials.accessToken, shop, [order.external_order_id]);
    const detail = details.find((item) => String(item.id ?? item.order_id) === order.external_order_id);
    if (!detail) continue;
    // The order-level update is only for already shipped, unsplit seller shipments.
    if (detail.fulfillment_type !== "FULFILLMENT_BY_SELLER" || detail.order_status !== "IN_TRANSIT" ||
      !/^\d+$/.test(String(detail.delivery_option_id ?? "")) ||
      (Array.isArray(detail.packages) && detail.packages.length > 1) ||
      (Array.isArray(detail.package_list) && detail.package_list.length > 1))
      throw new AppError(409, "Vérifiez le type et l’état de l’expédition dans TikTok Shop.", "TIKTOK_SHIPMENT_REVIEW");
    const result = await callTikTokShopApi<{ data?: { shipping_providers?: Provider[] } }>({
      path: `/logistics/202309/delivery_options/${detail.delivery_option_id}/shipping_providers`,
      accessToken: credentials.accessToken, query: { shop_cipher: shop.cipher },
    });
    return { order, credentials, shop, providers: result.data?.shipping_providers ?? [] };
  }
  throw new AppError(404, "Commande introuvable dans les boutiques TikTok connectées.", "TIKTOK_ORDER_NOT_FOUND");
}

export async function listTikTokProviders(tenantId: string, orderId: string) {
  return (await context(tenantId, orderId)).providers;
}

export async function syncTikTokTracking(tenantId: string, orderId: string, providerId: string) {
  const { order, credentials, shop, providers } = await context(tenantId, orderId);
  if (!providers.some((p) => p.id === providerId)) throw new AppError(400, "Transporteur TikTok invalide.", "INVALID_PROVIDER");
  const claim = await pool.query(`INSERT INTO marketplace_fulfillment_attempts (order_id, tenant_id, state)
    VALUES ($1,$2,'sending') ON CONFLICT (order_id) DO UPDATE SET state='sending', updated_at=now()
    WHERE marketplace_fulfillment_attempts.tenant_id=$2 AND marketplace_fulfillment_attempts.state='rejected' RETURNING order_id`, [orderId, tenantId]);
  if (!claim.rowCount) throw new AppError(409, "Synchronisation déjà envoyée ou à vérifier.", "FULFILLMENT_ALREADY_ATTEMPTED");
  try {
    await callTikTokShopApi({ path: `/fulfillment/202309/orders/${order.external_order_id}/shipping_info/update`,
      accessToken: credentials.accessToken, query: { shop_cipher: shop.cipher },
      body: { tracking_number: order.shipping_tracking, shipping_provider_id: providerId } });
    await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='synced', updated_at=now() WHERE order_id=$1 AND tenant_id=$2`, [orderId, tenantId]);
    return { state: "synced" };
  } catch {
    await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='unknown', updated_at=now() WHERE order_id=$1 AND tenant_id=$2 AND state='sending'`, [orderId, tenantId]);
    throw new AppError(502, "Résultat incertain. Vérifiez TikTok Shop avant toute nouvelle tentative.", "TIKTOK_TRACKING_UNKNOWN");
  }
}
