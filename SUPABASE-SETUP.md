# Important update: main account integration is now active in the test build

The main Verdura login, sign-up, logout and profile now use Supabase. See `ACCOUNTS.md` for current behavior and build requirements. The separate test page below remains useful. This does **not** connect real checkout, subscriptions or billing; those require separate work.

# Verdura: isolated Supabase test setup

The separate test page exercises the same Supabase test project. The main account login/profile is now integrated, while checkout, Stripe and webhooks remain unconnected and the storefront is not production-ready. Do not use real customer information. Account data from the existing simulation is not transferred.

## 1. Upload files and build with Netlify
Push the updated folder to your GitHub repository. The new or changed files are:
- `package.json` and `package-lock.json` (dependency and build configuration)
- `scripts/supabase-entry.js` and `scripts/build-supabase.js`
- `supabase-test.html` and `supabase-test.js`
- `supabase/profile-schema.sql`
- `SUPABASE-SETUP.md`
- `supabase-config.js` (blank, generated during deployment)
- `supabase-sdk.js` (browser bundle, also regenerated during deployment)

In Netlify, use build command `npm run build` and publish directory `.` when the site is at the repository root. If your repository has a different base/publish directory, adapt accordingly. This build also pre-renders the plant pages. Check the deploy log for a successful build. Never upload your local `node_modules` directory.

In Netlify Site configuration → Environment variables add these *public* values from your own test project:
- `VERDURA_SUPABASE_URL`: the HTTPS project URL shown in Supabase Connect.
- `VERDURA_SUPABASE_PUBLISHABLE_KEY`: the publishable key (`sb_publishable_…`); a legacy public `anon` key is also supported.

These values are deliberately published to the browser at build time. They are not secrets. Do not use a `sb_secret_…` key, `service_role` key, database password, Stripe key or any other secret for either variable. Redeploy after editing the variables. If neither variable is set, the test page stays disabled; if only one is set, the build fails. The build regenerates `supabase-config.js` and `supabase-sdk.js`.

## 2. Set up the test database
In the correct **test project**, go to SQL Editor → New query. Open `supabase/profile-schema.sql` in this repository, inspect its contents, and run it. It creates `public.verdura_profiles` with row-level security policies that permit an authenticated user to access only their own profile. It does not create order or payment tables. Don't run it in a different project accidentally.

## 3. Set up the auth URL
In your Supabase test project, Authentication → URL Configuration:
- Site URL: your actual Netlify test site's HTTPS base URL.
- Redirect URLs: add your actual Netlify site's HTTPS URL followed by `/login.html`, `/reset-password.html`, and `/supabase-test.html`, each as a separate allowed URL. For example, if the site is `https://your-site.netlify.app`, add `https://your-site.netlify.app/supabase-test.html`.
- If you test locally via a local HTTP server, add that *actual* local URL, for example `http://localhost:3000/supabase-test.html`.

Do not use the example domain literally. Avoid broad wildcards unless needed. Confirmation and password-reset emails return to this test page. Configure email confirmation and provider settings in Authentication; the built-in email sender is limited and should not be treated as production email.

## 4. Test
Open `https://YOUR-NETLIFY-SITE/supabase-test.html` (replace with your actual site URL). Register a test email you can access; if confirmation is enabled, follow the email link and log in. Save a name, reload the page, and log in from another browser to check the profile persists. Create a second test account and verify it cannot access the first user's profile (including direct API requests). Test password reset and log out. An authentication success does not prove that database row-level isolation is correct: independently test both users and review policies.

A generic registration message may also be shown for an existing account to avoid disclosing which emails exist. Supabase email confirmation, reset, and rate limits depend on the project settings.

## Client project
Create a separate project owned by the client. Apply the same reviewed migration there, set its own public URL/key in the client's Netlify deploy configuration, configure the client's domain/redirects and transactional email provider, and retest. Do not copy test users or test data into production. Limit access and use client-owned billing. The remaining work includes real subscription/dashboard data, secure server-side checkout identity, Netlify-native Stripe functions and verified webhooks, reliable fulfillment, email, and a security review before real sales.
