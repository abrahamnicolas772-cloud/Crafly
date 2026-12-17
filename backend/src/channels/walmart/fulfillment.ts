import { randomUUID } from "node:crypto";
import { pool } from "../../db/pool.js";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { getFreshWalmartCredentials } from "./oauth.js";

type Line = { lineNumber?: string; orderLineQuantity?: { amount?: string; unitOfMeasurement?: string };
  orderLineStatuses?: { orderLineStatus?: Array<{ status?: string; statusQuantity?: { amount?: string } }> | { status?: string; statusQuantity?: { amount?: string } } } };
type Order = { purchaseOrderId?: string; shipNode?: { type?: string }; shipNodeType?: string; shippingInfo?: { methodCode?: string }; orderLines?: { orderLine?: Line[] | Line } };
const list = <T>(value: T[] | T | undefined): T[] => value ? Array.isArray(value) ? value : [value] : [];

export async function syncWalmartFulfillment(tenantId: string, orderId: string) {
  const order = (await pool.query(`SELECT external_order_id, platform, workshop_stage, shipping_carrier, shipping_tracking, shipped_at
    FROM orders WHERE id=$1 AND tenant_id=$2`, [orderId, tenantId])).rows[0];
  if (!order || order.platform !== "walmart" || order.workshop_stage !== "shipped" || !order.shipping_carrier || !order.shipping_tracking || !order.shipped_at)
    throw new AppError(409, "Une expédition Walmart complète est requise.", "FULFILLMENT_NOT_READY");
  if (!/^[a-zA-Z0-9_-]+$/.test(order.external_order_id)) throw new AppError(400, "Identifiant Walmart invalide.", "INVALID_ORDER_ID");
  const credentials = await getFreshWalmartCredentials(tenantId);
  const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json",
    "WM_SEC.ACCESS_TOKEN": credentials.accessToken, "WM_QOS.CORRELATION_ID": randomUUID(),
    "WM_SVC.NAME": "Walmart Marketplace", "WM_MARKET": env.WALMART_MARKET };
  if (env.WALMART_CONSUMER_CHANNEL_TYPE) headers["WM_CONSUMER.CHANNEL.TYPE"] = env.WALMART_CONSUMER_CHANNEL_TYPE;
  const url = `https://marketplace.walmartapis.com/v3/orders/${encodeURIComponent(order.external_order_id)}`;
  let remote: Order;
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error();
    remote = ((await response.json()) as { order: Order }).order;
    if (!remote || remote.purchaseOrderId !== order.external_order_id) throw new Error();
  } catch { throw new AppError(502, "Impossible de vérifier la commande Walmart.", "WALMART_PREFLIGHT_FAILED"); }
  const lines = list(remote.orderLines?.orderLine);
  // Only full, acknowledged seller-fulfilled lines are eligible.
  if ((remote.shipNode?.type ?? remote.shipNodeType) !== "SellerFulfilled" || !remote.shippingInfo?.methodCode || !lines.length ||
    lines.some((line) => {
      const statuses = list(line.orderLineStatuses?.orderLineStatus);
      return !line.lineNumber || !/^\d+$/.test(String(line.orderLineQuantity?.amount ?? "")) ||
        Number(line.orderLineQuantity?.amount) <= 0 || statuses.length !== 1 ||
        statuses[0].status !== "Acknowledged" || Number(statuses[0].statusQuantity?.amount) !== Number(line.orderLineQuantity?.amount);
    })) throw new AppError(409, "Vérifiez les lignes, l’accusé de réception et le mode d’expédition dans Walmart.", "WALMART_REVIEW_REQUIRED");
  const claim = await pool.query(`INSERT INTO marketplace_fulfillment_attempts (order_id, tenant_id, state)
    VALUES ($1,$2,'sending') ON CONFLICT (order_id) DO UPDATE SET state='sending', message=NULL, updated_at=now()
    WHERE marketplace_fulfillment_attempts.tenant_id=$2 AND marketplace_fulfillment_attempts.state='rejected' RETURNING order_id`, [orderId, tenantId]);
  if (!claim.rowCount) throw new AppError(409, "Synchronisation déjà envoyée ou à vérifier.", "FULFILLMENT_ALREADY_ATTEMPTED");
  try {
    const response = await fetch(`${url}/shipping`, { method: "POST", headers: { ...headers, "WM_QOS.CORRELATION_ID": randomUUID() },
      signal: AbortSignal.timeout(20000), body: JSON.stringify({ orderShipment: { orderLines: { orderLine: lines.map((line) => ({
        lineNumber: line.lineNumber, orderLineStatuses: { orderLineStatus: [{ status: "Shipped",
          statusQuantity: { unitOfMeasurement: "Each", amount: line.orderLineQuantity!.amount },
          trackingInfo: { shipDateTime: new Date(order.shipped_at).getTime(), carrierName: { carrier: order.shipping_carrier },
            methodCode: remote.shippingInfo!.methodCode, trackingNumber: order.shipping_tracking } }] },
      })) } } }) });
    const result = await response.json() as { order?: Order };
    const confirmed = list(result.order?.orderLines?.orderLine);
    if (!response.ok || result.order?.purchaseOrderId !== order.external_order_id || confirmed.length !== lines.length ||
      confirmed.some((line) => !lines.some((original) => original.lineNumber === line.lineNumber) ||
        !list(line.orderLineStatuses?.orderLineStatus).length ||
        !list(line.orderLineStatuses?.orderLineStatus).every((s) => s.status === "Shipped")))
      throw new Error();
    await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='synced', updated_at=now() WHERE order_id=$1 AND tenant_id=$2`, [orderId, tenantId]);
    return { state: "synced" };
  } catch {
    await pool.query(`UPDATE marketplace_fulfillment_attempts SET state='unknown', updated_at=now() WHERE order_id=$1 AND tenant_id=$2 AND state='sending'`, [orderId, tenantId]);
    throw new AppError(502, "Résultat incertain. Vérifiez Walmart avant toute nouvelle tentative.", "WALMART_FULFILLMENT_UNKNOWN");
  }
}
