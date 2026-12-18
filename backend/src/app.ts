import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { apiKeysRouter } from "./routes/apiKeys.js";
import { authRouter } from "./routes/auth.js";
import { channelsRouter, shopifyWebhookHandler, tikTokWebhookHandler } from "./routes/channels.js";
import { customizationsRouter } from "./routes/customizations.js";
import { healthRouter } from "./routes/health.js";
import { ordersRouter } from "./routes/orders.js";
import { platformsRouter } from "./routes/platforms.js";
import { uploadsRouter } from "./routes/uploads.js";
import { walmartWebhookHandler } from "./channels/walmart/webhook.js";
import { tenantConfigRouter } from "./routes/tenantConfig.js";
import { adminRouter } from "./routes/admin.js";
import { platformSettingsRouter } from "./routes/platformSettings.js";
import { studioDraftsRouter } from "./routes/studioDrafts.js";
import { studioCartRouter } from "./routes/studioCart.js";
import { getTenantAllowedOrigins } from "./services/allowed-origins.js";
import { billingRouter, stripeWebhook } from "./routes/billing.js";
import { paypalRouter, paypalWebhook } from "./routes/paypal.js";
import { contactRouter } from "./routes/contact.js";

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  const allowedOrigins = new Set(env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean));
  if (env.NODE_ENV !== "production") allowedOrigins.add("http://localhost:3000");
  app.use(
    cors((req, callback) => {
      const origin = req.header("Origin");
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, { origin: origin || false, allowedHeaders: ["Content-Type", "X-Api-Key", "Authorization", "X-Shopify-Hmac-Sha256", "X-Shopify-Shop-Domain", "X-Shopify-Topic", "X-Tt-Signature"] });
        return;
      }
      const tenantId = new URL(req.originalUrl, "http://localhost").searchParams.get("tenantId");
      if (!tenantId || !/^[0-9a-f-]{36}$/i.test(tenantId)) {
        callback(null, { origin: false });
        return;
      }
      void getTenantAllowedOrigins(tenantId).then((origins) => {
        callback(null, {
          origin: origins.has(origin) ? origin : false,
          allowedHeaders: ["Content-Type", "X-Api-Key", "Authorization"],
          methods: ["GET", "POST", "OPTIONS"],
        });
      }).catch(() => callback(null, { origin: false }));
    }),
  );
  app.post("/v1/webhooks/shopify", express.raw({ type: "*/*", limit: "2mb" }), (req, res, next) => {
    void shopifyWebhookHandler(req, res).catch(next);
  });
  app.post("/v1/webhooks/tiktok", express.raw({ type: "*/*", limit: "2mb" }), (req, res, next) => {
    void tikTokWebhookHandler(req, res).catch(next);
  });
  app.post("/v1/webhooks/walmart", express.raw({ type: "*/*", limit: "2mb" }), (req, res, next) => {
    void walmartWebhookHandler(req, res).catch(next);
  });
  app.post("/v1/webhooks/stripe", ...stripeWebhook);
  app.use("/v1/uploads/render-export", express.json({ limit: "26mb" }));
  app.use(express.json({ limit: "8mb" }));
  app.post("/v1/webhooks/paypal", paypalWebhook);

  app.use(healthRouter);
  app.use("/v1/auth", authRouter);
  app.use("/v1/contact", contactRouter);
  app.use("/v1/billing", billingRouter);
  app.use("/v1/paypal", paypalRouter);
  app.use("/v1/admin", adminRouter);
  app.use("/v1/platform", platformSettingsRouter);
  app.use("/v1/studio/drafts", studioDraftsRouter);
  app.use("/v1/studio/cart", studioCartRouter);
  app.use("/v1/api-keys", apiKeysRouter);
  app.use("/v1/tenant-config", tenantConfigRouter);
  app.use("/v1/uploads", uploadsRouter);
  app.use("/v1/customizations", customizationsRouter);
  app.use("/v1/orders", ordersRouter);
  app.use("/v1/platforms", platformsRouter);
  app.use("/v1/channels", channelsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
