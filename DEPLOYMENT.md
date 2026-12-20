# Verdura — Deployment & Handover Runbook

> **Important: earlier Vercel/Stripe instructions below are outdated for the current Netlify test build.** Main accounts use Supabase, checkout is demo-only and the Vercel checkout API is disabled. Read `ACCOUNTS.md` and `SUPABASE-SETUP.md`; Netlify functions, verified server-side auth, Stripe/webhooks and fulfillment remain unfinished. Do not take real payments yet.


_Last updated: pre-launch (Stripe in TEST mode). Owner after handover: Verdura team._

## TL;DR deploy checklist
1. Push this folder to a Git repo **owned by the client** (or run `vercel` CLI from it).
2. Accept the client's Vercel team invite → Import the repo (Framework preset: *Other*; build command is preset in `vercel.json`: `npm run build` → pre-renders `/plants/[slug]/`).
3. Confirm env vars in **Vercel → Project → Settings → Environment Variables** (names in `.env.example`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (after step 5), `STRIPE_TAX`.
4. First deploy → test on the `*.vercel.app` URL (checkout with card `4242 4242 4242 4242`, any future date/CVC; promo `WELCOME10` at Stripe Checkout).
5. Stripe Dashboard → Developers → Webhooks → endpoint `https://verdura.co/api/stripe-webhook` (events listed in `api/stripe-webhook.js`) → copy signing secret to `STRIPE_WEBHOOK_SECRET` → redeploy.
6. Point the domain (Namecheap): **A** `@` → `76.76.21.21`; **CNAME** `www` → `cname.vercel-dns.com`. Add both hostnames in Vercel → Domains. SSL is automatic.
7. Stripe Dashboard pre-launch: activate **Stripe Tax** + add **CA & NY registrations** (Settings → Tax); enable **Customer Portal** (Settings → Billing → Customer portal: allow pause/cancel/payment-method updates); create the `WELCOME10` promotion code (10% off, first subscription invoice).
8. Swap Drive assets (see table) + final legal copy → redeploy.
9. Launch week: replace Stripe **test** keys with **live** keys in Vercel env (and live webhook secret), run one real low-value order + refund test, remove the dev's Vercel access.

## How it works
- **Frontend:** static HTML/CSS/JS. Content lives in `data.js` (plans, plants, gifts, testimonials, Instagram grid, founders).
- **Payments:** cart → `POST /api/create-checkout-session` (Vercel serverless, secret key from env) → Stripe Checkout (subscription or one-time; mixed carts OK) → `/checkout-success.html` / `/checkout-cancel.html`. Prices are re-resolved *server-side* from a catalog in `api/create-checkout-session.js` — keep it in sync with `data.js` prices. Shipping: $5.99 flat, free if subtotal ≥ $60 or any prepaid plan (also enforced server-side). Promo codes are entered in Stripe Checkout (`allow_promotion_codes`). If the API is unreachable (local static preview), the site falls back to a clearly-labelled demo checkout.
- **Subscriptions ops:** Stripe Billing handles renewals/dunning; customers self-serve via the Billing Customer Portal (link lives in Stripe invoices once enabled). **Fulfillment is not automated yet** — `api/stripe-webhook.js` logs events; connect it to the ops mailbox / packing workflow before real volume.
- **Email:** newsletter popup + footer POST to Klaviyo list `Wk3L9p` (set the list to double opt-in if desired). Klaviyo onsite tracking loads only with marketing consent. Set up a **branded sending domain (DKIM/SPF at Namecheap)** for deliverability.
- **Analytics/privacy:** GA4 (`G-VERDURA2024` — *verify real ID*), Hotjar (`3891024`) and Klaviyo tracking load **only after consent**. Bottom-left banner → Accept / Preferences (granular). Choices saved in localStorage; "Cookie settings" in the footer reopens preferences. Funnel events already fire: `quiz_start/answer/complete, add_to_cart, view_cart, begin_checkout, purchase_completed, generate_lead, photo_attached…`
- **SEO:** `/plants/[slug]/` pages are pre-rendered at build from `data.js` (unique title/meta/canonical/OG + Article & Breadcrumb schema). `sitemap.xml` + `robots.txt` included — submit sitemap in Google Search Console. Legacy `plant.html` is `noindex`.

## Asset drop-in map (from client Drive)
Replace files keeping the same names — no code changes needed:
| Drive asset | Site file |
|---|---|
| Primary logo SVG | _new:_ wire into header (`app.js` logo) when received |
| Sarah headshot | `images/founder-June.jpg` (placeholder now) |
| Marcus headshot | `images/founder-sam.jpg` (placeholder now) |
| Elena headshot | `images/founder-Alex.jpg` (placeholder now) |
| Product photos | `images/plant-*.jpg`, `images/hero.jpg`, `images/box.jpg`, `images/greenhouse.jpg` |
| Privacy Policy.md | paste into `privacy.html` (skeleton ready) |
| Terms of Service.md | paste into `terms.html` (skeleton ready) |
Founder names/roles/bios: edit `window.FOUNDERS` in `data.js` (About page renders from it).

## Routine edits after handover (client team)
- **Monthly Instagram refresh:** replace 6 files or edit `window.INSTAGRAM` in `data.js` → redeploy.
- **Add a plant:** append to `window.PLANTS` in `data.js` + photo in `images/` → redeploy (build generates the page + library card; add one line to `sitemap.xml`).
- **Prices:** change in BOTH `data.js` (display) and `api/create-checkout-session.js` CATALOG (charged) → redeploy.
- **Paused/cancelled subs, refunds:** Stripe Dashboard. **Coupons:** Stripe Dashboard → Products → Coupons.

## Known placeholders / assumptions (confirm before launch)
1. **Credentials as received look like placeholders** (truncated `pk_test_…`, `G-VERDURA2024`, Klaviyo "Secret…" public key, Drive slug link). Client says real keys are in Vercel env + Bitwarden — verify each one works; rotate anything that was ever pasted into email/chat.
2. Free-shipping threshold uses the **merchandise subtotal before the 10% discount** (server mirrors this).
3. Shipping collection is **US-only** in Checkout (matches CA/NY nexus); ask before enabling other countries (tax/customs implications).
4. Prepaid = one charge every 3 months (recurring `interval_count: 3`).
5. Contact form has **no backend yet** (`CONFIG.CONTACT_ENDPOINT = null`) — submissions currently demo-store locally. Pick Formspree (paid tier for photo uploads) on the client account.
6. Founder photos/bios, product photography, logo and legal copy are placeholders until Drive assets are actually downloaded (link must be a real share link).
7. No automated fulfillment/CRM sync from webhooks yet (see above).
