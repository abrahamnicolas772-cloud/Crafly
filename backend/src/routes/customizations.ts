import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireAuth, requireStaff, requireWidgetOrigin } from "../middleware/auth.js";

export const customizationsRouter = Router();

const CreateSchema = z.object({
  productId: z.string().optional(),
  productTitle: z.string().optional(),
  customerText: z.string().max(500).optional(),
  font: z.string().max(80).optional(),
  extra: z.record(z.string(), z.unknown()).optional(),
  assetIds: z.array(z.string().uuid()).optional(),
  orderId: z.string().uuid().optional(),
});

customizationsRouter.post("/", requireAuth, requireWidgetOrigin, async (req, res) => {
  const body = CreateSchema.parse(req.body);
  const inserted = await pool.query(
    `INSERT INTO customizations
      (tenant_id, order_id, product_id, product_title, customer_text, font, extra, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 'received')
     RETURNING *`,
    [
      req.auth!.tenantId,
      body.orderId ?? null,
      body.productId ?? null,
      body.productTitle ?? null,
      body.customerText ?? null,
      body.font ?? null,
      JSON.stringify(body.extra ?? {}),
    ],
  );
  const customization = inserted.rows[0];

  if (body.assetIds?.length) {
    await pool.query(
      `UPDATE assets SET customization_id = $1
       WHERE tenant_id = $2 AND id = ANY($3::uuid[])`,
      [customization.id, req.auth!.tenantId, body.assetIds],
    );
  }

  res.status(201).json(await loadCustomization(customization.id, req.auth!.tenantId));
});

customizationsRouter.get("/", requireStaff, async (req, res) => {
  const result = await pool.query(
    `SELECT c.*,
            COALESCE(json_agg(a.*) FILTER (WHERE a.id IS NOT NULL), '[]') AS assets
     FROM customizations c
     LEFT JOIN assets a ON a.customization_id = c.id
     WHERE c.tenant_id = $1
     GROUP BY c.id
     ORDER BY c.created_at DESC
     LIMIT 100`,
    [req.auth!.tenantId],
  );
  res.json({ data: result.rows });
});

customizationsRouter.get("/:id", requireAuth, async (req, res) => {
  const row = await loadCustomization(routeParam(req.params.id), req.auth!.tenantId);
  if (!row) {
    throw new AppError(404, "Customization not found", "NOT_FOUND");
  }
  res.json(row);
});

customizationsRouter.post("/:id/export", requireStaff, async (req, res) => {
  const result = await pool.query(
    `UPDATE customizations SET status = 'exported'
     WHERE id = $1 AND tenant_id = $2
     RETURNING *`,
    [routeParam(req.params.id), req.auth!.tenantId],
  );
  if (!result.rowCount) {
    throw new AppError(404, "Customization not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});

async function loadCustomization(id: string, tenantId: string) {
  const result = await pool.query(
    `SELECT c.*,
            COALESCE(json_agg(a.*) FILTER (WHERE a.id IS NOT NULL), '[]') AS assets
     FROM customizations c
     LEFT JOIN assets a ON a.customization_id = c.id
     WHERE c.id = $1 AND c.tenant_id = $2
     GROUP BY c.id`,
    [id, tenantId],
  );
  return result.rows[0] ?? null;
}
