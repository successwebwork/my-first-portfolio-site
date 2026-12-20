# Verdura accounts — Supabase test integration

## Current scope
The main sign-up, header login popup, login page, logout and profile page use Supabase Auth and `public.verdura_profiles`. The isolated `supabase-test.html` remains available and uses the same Supabase test session storage. Test users created there may log into the main account flow with the same credentials. Profile rows are scoped by Row Level Security. The user's `full_name` is saved in the profile table; account email/password and email verification are handled by Supabase Auth.

Existing browser-only simulation accounts and `vd_db_v1` / `vd_session` are **not migrated or trusted**. Users must sign up again, or use their previously created Supabase test account. The cart remains in browser storage; checkout intent returns after authentication on the same browser for up to 30 minutes.

## Required settings
Netlify build-time `VERDURA_SUPABASE_URL` and `VERDURA_SUPABASE_PUBLISHABLE_KEY` must be set; run `npm run build` and publish `.`. These values are public. Never put `service_role`, `sb_secret_…`, SMTP, or Stripe secrets in browser configuration. The build creates `supabase-config.js` and the bundled SDK.

Apply `supabase/profile-schema.sql` to the intended project. Set Supabase Auth Site URL to the current site's HTTPS origin, and add exact redirect URLs for `/login.html`, `/reset-password.html`, and optionally `/supabase-test.html`. Email confirmations and password reset require configured email delivery; Supabase's default email is restricted to project team members and has low limits. Use a real transactional email provider before launch.

## Important limitations / safety
- Checkout is a **demonstration only**: no cards, charges, real orders, invoices, delivery, receipt or subscription are created. The old Vercel API scaffold is explicitly disabled with `PRODUCTION_CHECKOUT_ENABLED = false`.
- The account dashboard intentionally shows subscription/order features as **not connected**. Demo account loading and local subscription controls are not part of the Supabase account flow; legacy guest orders are not automatically claimed.
- The existing Vercel serverless scaffolds are not automatically functional on Netlify. Building Netlify functions, validating Supabase JWTs server-side, enforcing ownership, mapping verified users to Stripe customers, handling webhook verification/idempotency and fulfillment are separate required work.
- Client-side auth state is only for display; it is not a server-side security boundary. Do not re-enable real checkout until identity is verified server-side and the payment workflow is implemented and tested.
- The Supabase test page and main site share a test auth session. Clearing browser storage logs the user out; it does not delete their Supabase account. Profile/database isolation must be tested with multiple accounts, including write attempts in a safe environment.
- A test project must not hold real customer information. Use a separate client-owned project and independently configure RLS, auth redirect URLs, SMTP, billing, backups, secret management and a security review for production. Do not move test users/orders into production by accident.

## Test flows
1. Open header account icon logged out → direct login, with bottom Sign up link. Log in with an existing Supabase test user; icon should lead to My Account and Log out should work.
2. Sign up with an eligible email → confirmation email → login → profile shows name. Edit name → save → refresh and sign in from a separate browser.
3. Forgot password → email link → reset-password page → set new password → log in. Never send passwords to the developer.
4. Add a recurring subscription → log out → checkout gate → log in / sign up → cart remains and demonstration checkout resumes where same-browser intent remains valid; guest gift cart shows guest demo checkout.
5. Verify a second user cannot read or alter the first user's data. Verify missing SDK/config fails closed rather than trusting the legacy `vd_session`.
