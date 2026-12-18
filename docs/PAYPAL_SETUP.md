# CustomifyPro PayPal setup

Start with PayPal sandbox. No live payment has been enabled or tested.

1. Create a REST app and six recurring plans in PayPal sandbox. Use USD 14.99, 39.99 and 119.99 monthly, or 179.88, 479.88 and 1439.88 annually.
2. Register the webhook at https://crafly-api-production.up.railway.app/v1/webhooks/paypal for subscription activation, suspension, cancellation and expiration.
3. Set these protected Railway variables:
   - `PAYPAL_MODE=sandbox`
   - `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`
   - `PAYPAL_PLAN_STARTER_MONTHLY`, `PAYPAL_PLAN_PRO_MONTHLY`, `PAYPAL_PLAN_SCALE_MONTHLY`
   - `PAYPAL_PLAN_STARTER_ANNUAL`, `PAYPAL_PLAN_PRO_ANNUAL`, `PAYPAL_PLAN_SCALE_ANNUAL`
4. Deploy the backend and frontend together. Test checkout using a sandbox buyer and verify webhook delivery, plan and quota.
5. Test cancellation and failed payments. Configure separate live credentials and plans only after testing.

The server verifies webhook signatures with PayPal and retrieves the current subscription before updating the tenant. Never put secrets in chat or source control.

Official documentation [Subscriptions](https://developer.paypal.com/subscriptions/about) and [webhooks](https://developer.paypal.com/api/webhooks/overview).
