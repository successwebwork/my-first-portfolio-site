> **Test-build update:** Main sign-up/login/profile now use Supabase; checkout is demo-only and the Vercel checkout scaffold is disabled. Subscription and billing integration is unfinished. See `ACCOUNTS.md` for current status. Older notes below may describe the prior simulation.

# Verdura — Build Handover Notes

## What's built (all working in the preview)
- **Homepage** — arch-shaped hero, How It Works (quiz → box → thrive), 3-tier pricing with monthly/prepaid toggle, 4 beta testimonials, Instagram-style grid, closing quiz CTA.
- **Shop** — Seedling / Sprout / Canopy cards + 3 one-off gift boxes, working cart drawer, WELCOME10 promo, demo checkout with order confirmation.
- **Plant Quiz** — 6 questions (light, track record, travel, pets, effort, vibe), progress bar, scores to a tier + a specific starter plant with reasoning. ~45 seconds. Fully feasible — done.
- **Plant Library** — 12 plants, live search + light/difficulty/pet-safe filters, individual care-guide pages (light/water/difficulty/pets/size facts, care narrative, tips, related plants).
- **About** — origin story, sustainability section, team cards.
- **FAQ** — accordion, incl. "Plant Care Emergencies" section; FAQ + Product schema markup included.
- **Contact** — validated form with topic routing, success state.
- **Site-wide** — sticky header, mobile menu, deep-forest footer with newsletter signup, slide-in 10%-off email popup (25s delay or exit-intent, dismiss-aware, never full-screen), analytics event layer (page views, quiz funnel, add-to-cart, checkout, purchase — see browser console), SEO meta/OG/canonicals, sitemap.xml, robots.txt.
- **Brand (v2 «Canopy & Sprout»)** — deep canopy teal, leaf green CTAs, sprout-lime highlights, fern-mist backgrounds, crisp white cards; DM Serif Display headings + DM Sans body; organic waves, arch imagery, hand-drawn vector icon set (no emojis), lime highlighter emphasis. Mobile-first, no frameworks = fast.

## Needs from the client before it can go truly "live" (cannot be faked)
1. **Payments** — a Stripe (or Shopify) business account + API keys, tax/shipping setup. Currently a clearly-labelled Stripe-style demo checkout; swap point is marked `TODO(prod)` in `app.js`.
2. **Email platform** — Klaviyo/Mailchimp account + form/list ID to drop into `CONFIG.KLAVIYO_ENDPOINT`. Signup UX, popup and promo code are already wired.
3. **Analytics** — GA4 Measurement ID (and Hotjar account if wanted). All key events already fire to `dataLayer`. Add a cookie-consent banner before enabling in the EU/UK.
4. **Instagram feed** — live auto-updating feeds need a Meta Business account + access token. Built as a curated grid in the meantime (also better for page speed).
5. **Assets & copy** — real logo vector files, their photography (AI placeholders used), real team photos/names, real testimonials, final pricing, shipping zones/rates, legal pages (privacy, terms, returns).
6. **Contact form backend** — point `CONFIG.CONTACT_ENDPOINT` at Formspree/their host.
7. **Domain + hosting** — DNS/SSL; a static host (Netlify/Vercel/Cloudflare Pages) is enough for this build.
8. **Production SEO step** — pre-render each plant guide to its own static URL (/plants/monstera/) from a CMS so Google indexes them individually; structure already designed for this.

## Stripe vs Shopify — recommendation
**Custom front-end (this build) + Stripe Billing.** The quiz-matched subscriptions, library and brand experience are Verdura's differentiator and easier to control custom; Stripe Checkout + Billing Portal handle recurring payments, taxes, dunning and self-serve pause/cancel without Shopify's monthly fee + subscription-app stack. Choose Shopify instead only if the team wants zero developer involvement post-launch and is happy with theme constraints.

## Deliberately NOT built (phase 2, as briefed)
Community forum (needs moderation/auth decisions), customer account area (to be paired with Stripe's billing portal), inventory/order admin (comes with Stripe/Shopify choice).

## Editing content
All plants, plans, gifts and testimonials live in `data.js` — edit once, site-wide update. In production this maps 1:1 to a headless CMS.
