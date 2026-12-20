/* Verdura — create a Stripe Checkout Session (Vercel serverless function)
   Env required: STRIPE_SECRET_KEY (sk_test_… for now, sk_live_… at launch)
   Optional:     STRIPE_TAX=off  (disable Stripe Tax if not yet activated in Dashboard)
   Security: prices are resolved from this server-side catalog — client-sent prices are IGNORED.
   Checkout policy: recurring subscriptions require an account; one-time gifts may use guest checkout.
   IMPORTANT: accountEmail below only mirrors the local simulation. In production, do not trust a
   client-sent email — derive the user + Stripe Customer from the verified auth session server-side
   and pass Stripe's `customer:` instead of `customer_email:`. */
const Stripe = require("stripe");

const CATALOG = {
  "seedling":     { name: "Seedling — Verdura plant subscription", type: "subscription", monthly: 2900, prepaid: 7800 },
  "sprout":       { name: "Sprout — Verdura plant subscription",   type: "subscription", monthly: 4900, prepaid: 13200 },
  "canopy":       { name: "Canopy — Verdura plant subscription",   type: "subscription", monthly: 8900, prepaid: 24000 },
  "gift-starter": { name: "Starter Gift Box (gift box)",         type: "once", once: 4500 },
  "gift-pet":     { name: "Pet-Safe Gift Box (gift box)",          type: "once", once: 5500 },
  "gift-3mo":     { name: "3-Month Gift Subscription (gift)",            type: "once", once: 13500 }
};
const FLAT_SHIPPING = 599;          // $5.99
const FREE_THRESHOLD = 6000;        // free shipping over $60 (assumption: merchandise subtotal)

const PRODUCTION_CHECKOUT_ENABLED = false; // Keep disabled until server auth and payments are fully implemented.
module.exports = async (req, res) => {
  if (!PRODUCTION_CHECKOUT_ENABLED) return res.status(503).json({ error: "Real checkout is not available in this test environment." });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return res.status(501).json({ error: "Stripe is not configured (STRIPE_SECRET_KEY missing)" });

  try {
    const stripe = new Stripe(key);
    const { items, accountEmail } = req.body || {};
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: "Cart is empty" });
    const normalizedAccountEmail = typeof accountEmail === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(accountEmail.trim())
      ? accountEmail.trim().toLowerCase() : null;

    let subtotal = 0, hasSubscription = false, hasPrepaid = false;
    const line_items = items.map((it) => {
      const sku = CATALOG[it.id];
      if (!sku) throw new Error(`Unknown product: ${it.id}`);
      const qty = Math.min(Math.max(parseInt(it.qty, 10) || 1, 1), 10);
      const price_data = { currency: "usd", tax_behavior: "exclusive", product_data: { name: sku.name } };
      if (sku.type === "subscription") {
        hasSubscription = true;
        const prepaid = it.billing === "prepaid";
        if (prepaid) hasPrepaid = true;
        price_data.unit_amount = prepaid ? sku.prepaid : sku.monthly;
        price_data.recurring = { interval: "month", interval_count: prepaid ? 3 : 1 };
        price_data.product_data.name += prepaid ? " (3 months prepaid)" : " (monthly)";
      } else {
        price_data.unit_amount = sku.once;
      }
      subtotal += price_data.unit_amount * qty;
      return { price_data, quantity: qty };
    });

    if (hasSubscription && !normalizedAccountEmail) {
      return res.status(401).json({ error: "An account is required for subscription checkout", code: "ACCOUNT_REQUIRED" });
    }

    const freeShipping = subtotal >= FREE_THRESHOLD || hasPrepaid;
    const origin = req.headers.origin || `https://${req.headers.host}`;

    const session = await stripe.checkout.sessions.create({
      mode: hasSubscription ? "subscription" : "payment",
      line_items,
      // Logged-in customers do not re-enter an email; Stripe uses the account email for receipts.
      ...(normalizedAccountEmail ? { customer_email: normalizedAccountEmail } : {}),
      allow_promotion_codes: true, // customers enter WELCOME10 etc. directly in Stripe Checkout
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: [{
        shipping_rate_data: {
          type: "fixed_amount",
          fixed_amount: { amount: freeShipping ? 0 : FLAT_SHIPPING, currency: "usd" },
          display_name: freeShipping ? "Free shipping" : "Standard shipping (3–5 business days)"
        }
      }],
      // Stripe Tax: requires activation + CA/NY registrations in Dashboard → Settings → Tax.
      ...(process.env.STRIPE_TAX !== "off" ? { automatic_tax: { enabled: true } } : {}),
      success_url: `${origin}/checkout-success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout-cancel.html`,
      metadata: { source: "verdura-website" }
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error("Checkout error:", err);
    return res.status(500).json({ error: err.message || "Checkout failed" });
  }
};
