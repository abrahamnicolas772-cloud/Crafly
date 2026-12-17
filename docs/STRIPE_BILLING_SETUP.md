# Stripe billing setup

Configure these server-side variables in Railway. Use matching test or live credentials and prices.

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_STARTER_MONTHLY` ($14.99/month)
- `STRIPE_PRICE_PRO_MONTHLY` ($39.99/month)
- `STRIPE_PRICE_SCALE_MONTHLY` ($119.99/month)
- Optional annual prices `STRIPE_PRICE_STARTER_ANNUAL`, `STRIPE_PRICE_PRO_ANNUAL`, `STRIPE_PRICE_SCALE_ANNUAL`

Create recurring prices in Stripe. Configure a webhook endpoint at the public API URL `/v1/webhooks/stripe` for `customer.subscription.created`, `customer.subscription.updated`, and `customer.subscription.deleted`. Enable the customer portal in Stripe. Keep secrets in Railway variables.

Merchants start checkout from the pricing page and manage existing subscriptions in Settings. Verify with Stripe test mode, including a failed renewal, cancellation, and portal plan change, before switching to live credentials. Existing manually assigned tenants without Stripe subscriptions retain their access.
