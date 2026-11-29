/* Verdura — Stripe webhook receiver (Vercel serverless function)
   After first deploy: Stripe Dashboard → Developers → Webhooks → add endpoint
   https://verdura.co/api/stripe-webhook  (events: checkout.session.completed,
   invoice.paid, customer.subscription.deleted, invoice.payment_failed)
   then put the signing secret in env STRIPE_WEBHOOK_SECRET and redeploy.
   TODO(client ops): connect fulfillment here — email ops, create the packing
   list, sync to Klaviyo/CRM. Until then events are logged + visible in Stripe. */
const Stripe = require("stripe");

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const secret = process.env.STRIPE_SECRET_KEY;
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !whSecret) return res.status(501).json({ error: "Webhook not configured" });

  const stripe = new Stripe(secret);
  let event;
  try {
    event = stripe.webhooks.constructEvent(await readRawBody(req), req.headers["stripe-signature"], whSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).json({ error: "Invalid signature" });
  }

  switch (event.type) {
    case "checkout.session.completed":
      console.log(" New order/subscription:", event.data.object.id, event.data.object.customer_email);
      // TODO: trigger fulfillment (pack first box, notify ops)
      break;
    case "invoice.paid":
      console.log(" Subscription invoice paid:", event.data.object.id);
      // TODO: queue next monthly box (skip the very first — handled above)
      break;
    case "invoice.payment_failed":
      console.log(" Payment failed (Stripe dunning will retry):", event.data.object.id);
      break;
    case "customer.subscription.deleted":
      console.log(" Subscription cancelled:", event.data.object.id);
      break;
    default:
      console.log("Unhandled event:", event.type);
  }
  return res.status(200).json({ received: true });
}

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
