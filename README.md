# CustomifyPro

B2B multi-tenant SaaS for personalized product orders across Shopify, TikTok Shop, and Walmart.

## Backend (Week 1 core)

Node.js + Express. Uses an embedded Postgres (PGlite) by default so you can run without Docker. Local disk storage; Cloudinary is optional.

### Windows (this machine)

PowerShell blocks `npm` (`npm.ps1` execution policy), and Docker is not installed. Use `npm.cmd`, or run `start.cmd`:

```bat
cd backend
npm.cmd install
start.cmd
```

To allow `npm` in PowerShell later:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### With Docker / real Postgres later

Set `DATABASE_URL=postgres://hub:hub@localhost:5432/customization_hub` in `backend/.env`, then `docker compose up -d`.

API: `http://localhost:4000/health`

Demo login after seed: `demo@hub.local` / `demo12345`. The seed command prints a widget API key.

### Shopify OAuth setup

To enable the Shopify connection, configure these values in `backend/.env`:

```env
SHOPIFY_API_KEY=your-shopify-client-id
SHOPIFY_API_SECRET=your-shopify-client-secret
SHOPIFY_SCOPES=read_orders
SHOPIFY_API_VERSION=2026-10
PUBLIC_URL=https://your-public-api-domain
APP_URL=https://customifypro.com
```

Add `${PUBLIC_URL}/v1/channels/shopify/callback` to the Shopify app's allowed redirect URLs and request the `read_orders` scope. After approval, CustomifyPro imports up to 50 recently updated orders Shopify makes available to the app, then registers `ORDERS_CREATE`, `ORDERS_UPDATED`, and `ORDERS_CANCELLED` webhooks at `${PUBLIC_URL}/v1/webhooks/shopify`. Merchants can repeat that sync from **Merchant → Integrations → Shopify → Synchroniser les commandes**; the page displays the last successful sync time. Shopify orders that are cancelled, unpaid, or refunded and TikTok orders marked `UNPAID`, `ON_HOLD`, or `CANCELLED` cannot be moved to production or exported. Shopify exposes the most recent 60 days by default; older orders require separate approval. For local development, Shopify must be able to reach the API through an HTTPS tunnel; `localhost` is not a public callback URL.

### TikTok Shop setup

The TikTok Shop seller OAuth flow, shop lookup, order import, order-status webhook, token refresh, and HMAC signing are implemented. To enable seller authorization, create a seller app in TikTok Shop Partner Center, enable the seller authorization and order information scopes, register `${PUBLIC_URL}/v1/channels/tiktok/callback` as its HTTPS redirect URL, and provide the seller authorization URL copied from Partner Center for the app's region:

```env
TIKTOK_SHOP_APP_KEY=your-app-key
TIKTOK_SHOP_APP_SECRET=your-app-secret
TIKTOK_SHOP_AUTH_URL=https://services.<region>.tiktokshop.com/open/authorize?service_id=your-service-id
```

TikTok Shop requires signed API calls, authorized shop ciphers, and an `ORDER_STATUS_CHANGE` webhook. CustomifyPro imports or reconciles up to 50 eligible orders updated in the most recent 30 days during initial authorization or manual synchronization. Merchants can repeat synchronization from **Merchant → Integrations → TikTok Shop → Synchroniser les commandes**; the integrations page displays its last successful sync time, and webhook updates continue between manual synchronizations. Orders marked `UNPAID`, `ON_HOLD`, or `CANCELLED` are blocked from production export or ready/fulfilled statuses. A real TikTok test shop is still required to validate Partner Center approval, region authorization, and live webhook delivery.

## Merchant dashboard

```bat
cd web
npm.cmd install
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the demo account.

### Main routes

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/v1/auth/register` | public |
| POST | `/v1/auth/login` | public |
| GET | `/v1/auth/me` | JWT |
| POST | `/v1/uploads` | JWT or `X-Api-Key` |
| POST | `/v1/customizations` | JWT or `X-Api-Key` |
| GET | `/v1/orders` | JWT |
| POST | `/v1/platforms` | JWT |
| POST | `/v1/channels/{shopify,tiktok}/sync` | JWT |
| POST | `/v1/webhooks/shopify` | public (store lookup) |
| POST | `/v1/webhooks/tiktok` | public |
| POST | `/v1/webhooks/walmart` | public |
