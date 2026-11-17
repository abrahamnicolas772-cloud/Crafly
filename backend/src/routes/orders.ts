import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireStaff } from "../middleware/auth.js";

export const ordersRouter = Router();
ordersRouter.use(requireStaff);

ordersRouter.get("/", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : null;
  const result = await pool.query(
    `SELECT o.*,
            COALESCE(
              (SELECT json_agg(c.*) FROM customizations c WHERE c.order_id = o.id),
              '[]'
            ) AS customizations
     FROM orders o
     WHERE o.tenant_id = $1
       AND ($2::text IS NULL OR o.status = $2)
     ORDER BY o.created_at DESC
     LIMIT 100`,
    [req.auth!.tenantId, status],
  );
  res.json({ data: result.rows });
});

ordersRouter.get("/:id", async (req, res) => {
  const result = await pool.query(
    `SELECT o.*,
            COALESCE(
              (SELECT json_agg(c.*) FROM customizations c WHERE c.order_id = o.id),
              '[]'
            ) AS customizations
     FROM orders o
     WHERE o.id = $1 AND o.tenant_id = $2`,
    [routeParam(req.params.id), req.auth!.tenantId],
  );
  if (!result.rows[0]) {
    throw new AppError(404, "Order not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});

ordersRouter.patch("/:id/status", async (req, res) => {
  const body = z
    .object({
      status: z.enum(["received", "customizing", "ready", "sent_to_workshop", "fulfilled", "error"]),
    })
    .parse(req.body);
  const result = await pool.query(
    `UPDATE orders SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *`,
    [body.status, routeParam(req.params.id), req.auth!.tenantId],
  );
  if (!result.rowCount) {
    throw new AppError(404, "Order not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});
