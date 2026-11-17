# Customization Hub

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
| POST | `/v1/webhooks/shopify` | public (store lookup) |
| POST | `/v1/webhooks/tiktok` | public |
| POST | `/v1/webhooks/walmart` | public |
