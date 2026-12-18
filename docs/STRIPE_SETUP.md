# CustomifyPro Stripe setup

Start in Stripe test mode. No live payment is enabled by this document.

## Railway backend variables

- `STRIPE_SECRET_KEY` — Stripe secret key, stored in the protected variable manager.
- `STRIPE_WEBHOOK_SECRET` — signing secret for the specific webhook endpoint.
- `STRIPE_PRICE_STARTER_MONTHLY`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_SCALE_MONTHLY` — recurring USD prices of 14.99, 39.99 and 119.99 per month.
- Annual equivalents use `_ANNUAL` and annual totals of 179.88, 479.88 and 1439.88 USD.
- `APP_URL` — https://customifypro.com

## Stripe dashboard

1. Create the three products and recurring prices in test mode. Set the matching price IDs in Railway.
2. Register the webhook at https://crafly-api-production.up.railway.app/v1/webhooks/stripe for `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`. Copy its signing secret directly into Railway.
3. Configure the customer billing portal for subscription management and cancellation.
4. Redeploy the backend. Sign in as a merchant owner, choose a plan and use Stripe test payment details. Check webhook delivery, subscription status and quota in the dashboard.
5. Test cancellation and failed payment behavior. Verify canceled accounts lose paid entitlements and can access billing settings.
6. After reviewing test results, repeat with separate live keys, prices and webhook signing secret. Never paste secrets into chat or commit them.

## Current limitations

Checkout and portal code exist, and the webhook validates signatures and deduplicates events. A real Stripe checkout and delivery have not been verified. Do not enable live billing until testing is complete. Accounts without a subscription currently retain Starter access; decide whether a paid subscription is required for Starter before launch.
