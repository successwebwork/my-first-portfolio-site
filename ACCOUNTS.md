# Verdura Accounts — Level 2 Simulation & Production Mapping

## What was built (simulation)
A complete Level 2 account experience that runs **entirely in the browser** (`accounts.js`):
- **Pages:** `login.html`, `signup.html`, `account.html` (all `noindex`).
- **Local database:** `localStorage["vd_db_v1"]` with `users`, `customers`, `subscriptions`, `invoices` tables. Session in `vd_session`.
- **Auth:** email + password, salted SHA-256 hashing (WebCrypto), sign-out, simulated password reset, duplicate-account protection.
- **Checkout policy:** recurring subscriptions require an account before checkout, so deliveries, billing, invoices, address changes, and pause/skip/cancel controls are attached to the right customer. One-time gift boxes may be purchased as a guest. Claim-by-email is retained for earlier guest orders and gift-recipient linking (production: only after email verification).
- **Purchases:** the demo checkout calls `VerduraAuth.recordPurchase()`, which creates subscription + invoice records — the local stand-in for the Stripe webhook. The Stripe-hosted flow stashes the cart before redirect (`vd_pending_order`) and the success page records it on return for logged-in users.
- **Dashboard actions:** pause, resume, skip next delivery (shifts charge/delivery one month; prepaid shifts delivery only), cancel at period end (with undo), plan switching effective next cycle, delivery address editing, quiz profile display, order/invoice history, account deletion (cancels + anonymizes), demo-data reset.
- **Billing portal modal:** simulates the Stripe Customer Portal — update payment method (stores last4/expiry only) and download text receipts.
- **Demo account:** “Load demo account” on the log-in page (or `demo@verdura.co` / `demo1234`) — an active Sprout subscription with history, address, and quiz profile.

Try these flows: (1) demo account → pause/resume/skip/cancel/switch; (2) logged out → add a subscription → checkout shows the account gate → log in or sign up → checkout resumes without an editable email field; (3) logged out → add only a one-time gift → guest checkout asks only for the receipt/delivery email; (4) sign up first → check out → subscription appears automatically.

## Mapping to production
| Simulation piece | Production equivalent |
|---|---|
| localStorage DB (`vd_db_v1`) | Supabase/Postgres tables `users`, `customers`, `subscriptions`, `invoices` (same fields) |
| Local auth + SHA-256 | Supabase Auth or Clerk (hashing, verification, resets, sessions handled by provider) |
| `recordPurchase()` in browser | `api/stripe-webhook.js` handling `checkout.session.completed` / `customer.subscription.*` / `invoice.*`, writing to Postgres |
| `cus_demo_…` / `sub_demo_…` IDs | Real Stripe `cus_…` / `sub_…` IDs; checkout passes `customer:` for logged-in users to prevent duplicates |
| Portal modal | `POST /api/portal-session` (auth + ownership check server-side) → redirect to Stripe Customer Portal |
| Pause/skip/cancel/switch in JS | Authenticated API routes calling Stripe (`pause_collection`, `cancel_at_period_end`, price update), then webhook re-syncs the DB |
| Claim-by-email on signup | Allowed only with a **verified** email (provider verification), matching `customers.email` |
| Password reset in-page | Provider-emailed reset link |
| Demo seed button | Removed; replaced by real test accounts in Stripe test mode |

## Known simulation limits
- Accounts exist only in the browser/profile where they were created; clearing site data deletes them.
- Client-side hashing is illustrative only — it is **not** a security boundary.
- No email is actually sent (verification, receipts, reset links).
- Dates are simulated client-side; production dates come from Stripe subscription objects.
- “Next delivery” is estimated from billing dates; production needs fulfilment records (packed/shipped/tracking) to show real delivery status.
