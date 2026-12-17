import { pool } from "../../db/pool.js";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { decryptCredentials } from "../../services/credentials.js";
import { normalizeShop } from "./oauth.js";

type GraphResult<T> = { data?: T; errors?: { message: string }[] };
type FulfillmentOrder = { id: string; status: string; supportedActions: { action: string }[] };

async function graphql<T>(shop: string, token: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://${shop}/admin/api/${env.SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Shopify API unavailable");
  const result = await response.json() as GraphResult<T>;
  if (result.errors?.length || !result.data) throw new Error("Shopify GraphQL request failed");
  return result.data;
}

// Called only after an explicit merchant action. An uncertain mutation is never retried automatically.
export async function syncShopifyFulfillment(tenantId: string, orderId: string) {
  const order = (await pool.query(`SELECT external_order_id, platform, workshop_stage, shipping_carrier, shipping_tracking
    FROM orders WHERE id=$1 AND tenant_id=$2`, [orderId, tenantId])).rows[0];
  if (!order || order.platform !== "shopify" || order.workshop_stage !== "shipped" || !order.shipping_carrier || !order.shipping_tracking)
    throw new AppError(409, "Une expédition Shopify complète est requise.", "FULFILLMENT_NOT_READY");
  const connection = (await pool.query(`SELECT credentials FROM channel_connections WHERE tenant_id=$1 AND channel='shopify' AND status='connected'`, [tenantId])).rows[0];
  if (!connection) throw new AppError(409, "Connectez Shopify avant la synchronisation.", "SHOPIFY_NOT_CONNECTED");
  const credentials = decryptCredentials<{ shop?: string; accessToken?: string; scope?: string }>(connection.credentials);
  if (!credentials.shop || !credentials.accessToken || !credentials.scope?.split(",").includes("write_merchant_managed_fulfillment_orders"))
    throw new AppError(409, "Réautorisez Shopify avec les permissions de traitement des commandes.", "SHOPIFY_SCOPE_REQUIRED");
  if (!/^\d+$/.test(order.external_order_id)) throw new AppError(409, "Identifiant Shopify invalide.", "INVALID_ORDER_ID");
  const shop = normalizeShop(credentials.shop);
  const existing = (await pool.query(`SELECT state FROM marketplace_fulfillment_attempts WHERE order_id=$1 AND tenant_id=$2`, [orderId, tenantId])).rows[0];
  if (existing && existing.state !== "rejected") throw new AppError(409, "Synchronisation déjà envoyée ou à vérifier dans Shopify.", "FULFILLMENT_ALREADY_ATTEMPTED");

  let fulfillmentOrders: FulfillmentOrder[];
  try {
    const data = await graphql<{ order: { fulfillmentOrders: { nodes: FulfillmentOrder[]; pageInfo: { hasNextPage: boolean } } } | null }>(
      shop, credentials.accessToken, `query WorkshopFulfillment($id: ID!) {
        order(id: $id) { fulfillmentOrders(first: 50) { nodes { id status supportedActions { action } } pageInfo { hasNextPage } } }
      }`, { id: `gid://shopify/Order/${order.external_order_id}` });
    if (!data.order || data.order.fulfillmentOrders.pageInfo.hasNextPage) throw new Error("Order unavailable");
    fulfillmentOrders = data.order.fulfillmentOrders.nodes;
  } catch {
    throw new AppError(502, "Impossible de vérifier la commande Shopify et ses permissions.", "SHOPIFY_PREFLIGHT_FAILED");
  }
  // Never fulfill multiple locations or a partially inaccessible order automatically.
  if (fulfillmentOrders.length !== 1 || fulfillmentOrders[0].status !== "OPEN" || !fulfillmentOrders[0].supportedActions.some((action) => action.action === "CREATE_FULFILLMENT"))
    throw new AppError(409, "Vérifiez les emplacements et commandes de traitement dans Shopify.", "SHOPIFY_FULFILLMENT_REVIEW");

  const claim = await pool.query(`INSERT INTO marketplace_fulfillment_attempts (order_id, tenant_id, state)
    VALUES ($1,$2,'sending') ON CONFLICT (order_id) DO UPDATE SET state='sending', message=NULL, updated_at=now()
    WHERE marketplace_fulfillment_attempts.tenant_id=$2 AND marketplace_fulfillment_attempts.state='rejected' RETURNING order_id`, [orderId, tenantId]);
  if (!claim.rowCount) throw new AppError(409, "Synchronisation déjà en cours ou à vérifier.", "FULFILLMENT_ALREADY_ATTEMPTED");
  try {
    const data = await graphql<{ fulfillmentCreate: { fulfillment: { id: string; status: string } | null; userErrors: { message: string }[] } }>(
      shop, credentials.accessToken, `mutation WorkshopFulfill($input: FulfillmentInput!) {
        fulfillmentCreate(fulfillment: $input) { fulfillment { id status } userErrors { message } }
      }`, { input: { lineItemsByFulfillmentOrder: [{ fulfillmentOrderId: fulfillmentOrders[0].id }],
        trackingInfo: { company: order.shipping_carrier, number: order.shipping_tracking }, notifyCustomer: false } });
    const result = data.fulfillmentCreate;
    if (result.userErrors.length && !result.fulfillment) {
      await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='rejected', message=$1, updated_at=now() WHERE order_id=$2 AND tenant_id=$3`,
        [result.userErrors.map((e) => e.message).join("; ").slice(0, 500), orderId, tenantId]);
      throw new AppError(409, "Shopify a refusé la demande. Vérifiez la commande dans Shopify.", "SHOPIFY_FULFILLMENT_REJECTED");
    }
    if (!result.fulfillment || result.fulfillment.status !== "SUCCESS") throw new Error("Unconfirmed fulfillment");
    await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='synced', remote_id=$1, message=NULL, updated_at=now()
      WHERE order_id=$2 AND tenant_id=$3`, [result.fulfillment.id, orderId, tenantId]);
    return { state: "synced" };
  } catch (error) {
    if (error instanceof AppError) throw error;
    await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='unknown', message='Verify in Shopify before retrying', updated_at=now()
      WHERE order_id=$1 AND tenant_id=$2 AND state='sending'`, [orderId, tenantId]);
    throw new AppError(502, "Résultat incertain. Vérifiez Shopify avant toute nouvelle tentative.", "SHOPIFY_FULFILLMENT_UNKNOWN");
  }
}
