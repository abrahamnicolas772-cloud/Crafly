# Etsy integration setup

The Etsy connector uses Etsy Open API v3 OAuth 2.0 Authorization Code with PKCE. API credentials are read only by the backend and are never returned to the browser.

## Etsy Developer Portal

Create an Etsy app and register this exact redirect URL:

`https://crafly-api-production.up.railway.app/v1/channels/etsy/callback`

The connector requests only these scopes:

- `shops_r` — identify the authorized seller shop.
- `transactions_r` — read paid, non-canceled shop receipts and their line items.

For CustomifyPro to connect other sellers’ shops, the Etsy app needs the appropriate commercial access. Etsy notes that personal access is limited to the app owner’s shop. No Etsy access has been verified until a seller completes OAuth and the first receipt sync succeeds.

## Railway API environment

Set these variables on the API service (not the Next.js frontend):

```env
ETSY_API_KEY=<Etsy App API Key keystring>
ETSY_SHARED_SECRET=<Etsy App shared secret>
ETSY_REDIRECT_URI=https://crafly-api-production.up.railway.app/v1/channels/etsy/callback
```

The API encrypts connected shop tokens using the existing credential encryption service. Keep the shared secret in Railway variables only. The database schema migration runs with the API startup migration.

## Current connector behavior

- OAuth state is signed and short-lived; PKCE verifier is stored encrypted while authorization is pending.
- Access tokens refresh before they expire.
- Initial/manual sync imports up to 50 paid, non-canceled Etsy receipts.
- Customer email is not requested or stored. Etsy API commercial apps may need separate permission for buyer email, so this integration intentionally does not request it.
- Etsy does not currently have a webhook handler in this connector; use the Integrations page’s manual sync action.
