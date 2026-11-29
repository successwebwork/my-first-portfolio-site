/* ============================================================
   Verdura accounts — LOCAL SIMULATION (Level 2 preview)
   ------------------------------------------------------------
   This simulates the production architecture entirely in the
   browser so the client can evaluate the experience:
     localStorage "DB"      -> Supabase/Postgres in production
     local auth (hashed pw) -> Supabase Auth / Clerk in production
     recordPurchase()       -> Stripe webhook handler in production
     Portal modal           -> Stripe Customer Portal session
     claim-by-email         -> verified-email claim in production
   Accounts exist ONLY in this browser. Never use real passwords.
   ============================================================ */
(() => {
"use strict";
const DB_KEY = "vd_db_v1", SESSION_KEY = "vd_session", FLASH_KEY = "vd_flash";
const aq = (s, el = document) => el.querySelector(s);
const aqq = (s, el = document) => [...el.querySelectorAll(s)];
const aesc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const amoney = (n) => "$" + Number(n).toFixed(2).replace(/\.00$/, "");
const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const nowISO = () => new Date().toISOString();
const addMonths = (d, m) => { const x = new Date(d); x.setMonth(x.getMonth() + m); return x.toISOString(); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString(); };
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—");
const normEmail = (e) => String(e || "").trim().toLowerCase();
/* ---------- local database ---------- */
function emptyDB() { return { users: [], customers: [], subscriptions: [], invoices: [] }; }
function getDB() {
  try { const db = JSON.parse(localStorage.getItem(DB_KEY)) || emptyDB();
    for (const k of ["users", "customers", "subscriptions", "invoices"]) if (!Array.isArray(db[k])) db[k] = [];
    return db;
  } catch { return emptyDB(); }
}
function saveDB(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
async function hashPassword(password, salt) {
  const msg = salt + "::" + password;
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(msg));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h1 = 5381, h2 = 52711; // non-crypto fallback for non-secure contexts (simulation only)
  for (let i = 0; i < msg.length; i++) { h1 = (h1 * 33 ^ msg.charCodeAt(i)) >>> 0; h2 = (h2 * 31 ^ msg.charCodeAt(i)) >>> 0; }
  return "fb" + h1.toString(16) + h2.toString(16);
}
function createCustomer(db, { email, name = "", userId = null }) {
  const c = { id: uid("cus_demo"), email: normEmail(email), name, userId,
    paymentMethod: { brand: "Visa", last4: "4242", exp: "12/28" }, createdAt: nowISO() };
  db.customers.push(c); return c;
}
function syncQuiz(db, user) {
  try { const q = JSON.parse(localStorage.getItem("vd_quiz") || "null"); if (q) user.quizProfile = q; } catch {}
}
function setSession(user) { localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id, email: user.email, loginAt: nowISO() })); }
function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; } }
function currentUser(db = getDB()) { const s = getSession(); return s ? db.users.find((u) => u.id === s.userId) || null : null; }
function refreshStatuses(db) {
  const now = Date.now();
  for (const s of db.subscriptions)
    if (s.cancelAtPeriodEnd && s.currentPeriodEnd && new Date(s.currentPeriodEnd).getTime() < now) { s.status = "cancelled"; s.cancelAtPeriodEnd = false; }
}
/* ---------- auth ---------- */
async function signup({ name, email, password }) {
  email = normEmail(email);
  if (!name?.trim()) throw new Error("Please enter your name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Please enter a valid email address.");
  if (!password || password.length < 8) throw new Error("Password must be at least 8 characters.");
  const db = getDB();
  if (db.users.some((u) => u.email === email)) throw new Error("An account with this email already exists. Please log in instead.");
  const salt = uid("salt");
  const user = { id: uid("user"), name: name.trim(), email, salt, passHash: await hashPassword(password, salt),
    createdAt: nowISO(), stripeCustomerId: null, address: null, quizProfile: null };
  /* Claim-by-email: link any guest Stripe customer created at checkout with this email.
     Production: only after email verification. */
  let cust = db.customers.find((c) => c.email === email && !c.userId);
  let claimed = 0;
  if (cust) { cust.userId = user.id; if (!cust.name) cust.name = user.name; claimed = db.subscriptions.filter((s) => s.customerId === cust.id).length; }
  else cust = createCustomer(db, { email, name: user.name, userId: user.id });
  user.stripeCustomerId = cust.id;
  syncQuiz(db, user);
  db.users.push(user); saveDB(db); setSession(user);
  return { user, claimed };
}
async function login(email, password) {
  email = normEmail(email);
  const db = getDB();
  const user = db.users.find((u) => u.email === email);
  if (!user || (await hashPassword(password || "", user.salt)) !== user.passHash) throw new Error("Email or password is incorrect.");
  setSession(user); return user;
}
function logout() { localStorage.removeItem(SESSION_KEY); }
async function resetPassword(email, newPassword) {
  if (!newPassword || newPassword.length < 8) throw new Error("Password must be at least 8 characters.");
  const db = getDB(); const user = db.users.find((u) => u.email === normEmail(email));
  if (!user) throw new Error("No account found with that email address.");
  user.salt = uid("salt"); user.passHash = await hashPassword(newPassword, user.salt); saveDB(db); return true;
}
/* ---------- purchases (simulates the Stripe webhook) ---------- */
function ensureCustomer(db, { email = "", name = "", user = null }) {
  if (user) {
    let c = db.customers.find((x) => x.id === user.stripeCustomerId) || db.customers.find((x) => x.userId === user.id);
    if (!c) { c = createCustomer(db, { email: user.email, name: user.name, userId: user.id }); user.stripeCustomerId = c.id; }
    return c;
  }
  email = normEmail(email);
  return db.customers.find((x) => x.email === email && email) || createCustomer(db, { email, name });
}
function recordPurchase({ items = [], email = "", user = null } = {}) {
  if (!items.length) return null;
  const db = getDB();
  const u = user || currentUser(db);
  const cust = ensureCustomer(db, { email: u?.email || email, name: u?.name || "", user: u });
  const created = [];
  for (const it of items) {
    const qty = Math.max(1, it.qty || 1);
    for (let i = 0; i < qty; i++) {
      let subId = null;
      if (it.type === "subscription") {
        const months = it.billing === "prepaid" ? 3 : 1;
        const sub = { id: uid("sub_demo"), customerId: cust.id, planId: it.id, planName: (it.name || "").replace(" subscription", ""),
          amount: it.price, billing: it.billing || "monthly", status: "active", cancelAtPeriodEnd: false, pendingPlan: null,
          firstPlant: /first plant:\s*(.+)$/i.exec(it.variant || "")?.[1] || null,
          startedAt: nowISO(), currentPeriodEnd: addMonths(nowISO(), months), nextDelivery: addDays(nowISO(), 3), skipped: 0 };
        db.subscriptions.push(sub); created.push(sub); subId = sub.id;
      }
      db.invoices.push({ id: uid("in_demo"), customerId: cust.id, subscriptionId: subId,
        description: `${it.name}${it.variant ? " — " + it.variant : ""}`, amount: it.price, status: "paid", date: nowISO() });
    }
  }
  saveDB(db);
  return { customer: cust, subscriptions: created };
}
function recordPendingPurchase() {
  let pending = null;
  try { pending = JSON.parse(localStorage.getItem("vd_pending_order") || "null"); } catch {}
  if (!pending?.items?.length || !pending.email) return false; // guest email unknown without webhook (production handles this)
  recordPurchase({ items: pending.items, email: pending.email });
  localStorage.removeItem("vd_pending_order");
  return true;
}
/* ---------- demo seed ---------- */
async function seedDemo() {
  const db = getDB();
  let user = db.users.find((u) => u.email === "demo@verdura.co");
  if (!user) {
    const salt = uid("salt");
    user = { id: uid("user"), name: "Demo Customer", email: "demo@verdura.co", salt,
      passHash: await hashPassword("demo1234", salt), createdAt: addDays(nowISO(), -35), stripeCustomerId: null,
      address: { line1: "1200 Garden Street", city: "Austin", state: "TX", zip: "78704", country: "US" },
      quizProfile: { light: "medium", pets: true, experience: 1, effort: 1, travel: "sometimes", vibe: "trailing", tier: "sprout", plant: "spider-plant" } };
    const cust = createCustomer(db, { email: user.email, name: user.name, userId: user.id });
    user.stripeCustomerId = cust.id;
    const started = addDays(nowISO(), -35);
    db.subscriptions.push({ id: uid("sub_demo"), customerId: cust.id, planId: "sprout", planName: "Sprout", amount: 49,
      billing: "monthly", status: "active", cancelAtPeriodEnd: false, pendingPlan: null, firstPlant: "Spider Plant",
      startedAt: started, currentPeriodEnd: addDays(nowISO(), 25), nextDelivery: addDays(nowISO(), 5), skipped: 0 });
    const subId = db.subscriptions[db.subscriptions.length - 1].id;
    db.invoices.push({ id: uid("in_demo"), customerId: cust.id, subscriptionId: subId, description: "Sprout subscription — first box (incl. shipping)", amount: 54.99, status: "paid", date: started });
    db.invoices.push({ id: uid("in_demo"), customerId: cust.id, subscriptionId: subId, description: "Sprout subscription — monthly renewal (incl. shipping)", amount: 54.99, status: "paid", date: addDays(nowISO(), -5) });
    db.users.push(user); saveDB(db);
  }
  setSession(user); return user;
}
/* ---------- account data + subscription actions ---------- */
function getAccountData() {
  const db = getDB(); refreshStatuses(db);
  const user = currentUser(db); if (!user) { saveDB(db); return null; }
  syncQuiz(db, user);
  const customer = db.customers.find((c) => c.id === user.stripeCustomerId) || db.customers.find((c) => c.userId === user.id) || null;
  const subscriptions = customer ? db.subscriptions.filter((s) => s.customerId === customer.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt)) : [];
  const invoices = customer ? db.invoices.filter((i) => i.customerId === customer.id).sort((a, b) => b.date.localeCompare(a.date)) : [];
  saveDB(db);
  return { user, customer, subscriptions, invoices };
}
function withSub(subId, fn) {
  const db = getDB(); const user = currentUser(db); if (!user) throw new Error("Not logged in.");
  const sub = db.subscriptions.find((s) => s.id === subId && s.customerId === user.stripeCustomerId);
  if (!sub) throw new Error("Subscription not found.");
  fn(sub, db); saveDB(db); return sub;
}
const pauseSub = (id) => withSub(id, (s) => { s.status = "paused"; s.pausedAt = nowISO(); });
const resumeSub = (id) => withSub(id, (s) => { s.status = "active"; s.cancelAtPeriodEnd = false;
  if (!s.currentPeriodEnd || new Date(s.currentPeriodEnd) < new Date()) s.currentPeriodEnd = addMonths(nowISO(), s.billing === "prepaid" ? 3 : 1);
  s.nextDelivery = addDays(nowISO(), 3); });
const skipSub = (id) => withSub(id, (s) => { s.skipped = (s.skipped || 0) + 1;
  s.nextDelivery = addMonths(s.nextDelivery || nowISO(), 1);
  if (s.billing !== "prepaid") s.currentPeriodEnd = addMonths(s.currentPeriodEnd || nowISO(), 1); });
const cancelSub = (id) => withSub(id, (s) => { if (s.status === "paused") s.status = "cancelled"; else s.cancelAtPeriodEnd = true; });
const undoCancelSub = (id) => withSub(id, (s) => { s.cancelAtPeriodEnd = false; });
const switchPlanSub = (id, planId) => withSub(id, (s) => {
  const plan = (window.PLANS || []).find((p) => p.id === planId); if (!plan) throw new Error("Plan not found.");
  s.pendingPlan = { id: plan.id, name: plan.name, amount: s.billing === "prepaid" ? Math.round(plan.monthly * 3 * 0.9) : plan.monthly };
});
function updateAddress(addr) { const db = getDB(); const u = currentUser(db); if (!u) throw new Error("Not logged in."); u.address = addr; saveDB(db); }
function updatePaymentMethod(pm) { const db = getDB(); const u = currentUser(db); if (!u) throw new Error("Not logged in.");
  const c = db.customers.find((x) => x.id === u.stripeCustomerId); if (c) c.paymentMethod = pm; saveDB(db); }
function deleteAccount() {
  const db = getDB(); const u = currentUser(db); if (!u) return;
  db.subscriptions.forEach((s) => { if (s.customerId === u.stripeCustomerId) { s.status = "cancelled"; s.cancelAtPeriodEnd = false; } });
  const c = db.customers.find((x) => x.id === u.stripeCustomerId);
  if (c) { c.userId = null; c.email = `deleted-${c.id}@example.invalid`; c.name = "Deleted customer"; }
  db.users = db.users.filter((x) => x.id !== u.id); saveDB(db); logout();
}
function resetDemoData() { localStorage.removeItem(DB_KEY); logout(); }

/* ==================== page rendering ==================== */
function flash(msg) { localStorage.setItem(FLASH_KEY, msg); }
function takeFlash() { const m = localStorage.getItem(FLASH_KEY); localStorage.removeItem(FLASH_KEY); return m; }
function checkoutReturnURL() { try { const intent = JSON.parse(sessionStorage.getItem("vd_checkout_intent") || "null"); return intent?.returnTo || null; } catch { return null; } }
function formErr(el, msg) { if (el) { el.textContent = msg; el.style.display = "block"; } }
function badge(sub) {
  if (sub.status === "cancelled") return `<span class="badge cancelled">Cancelled</span>`;
  if (sub.status === "paused") return `<span class="badge paused">Paused</span>`;
  if (sub.cancelAtPeriodEnd) return `<span class="badge pending">Cancels on ${fmtDate(sub.currentPeriodEnd)}</span>`;
  return `<span class="badge active">Active</span>`;
}
function subCard(s) {
  const period = s.billing === "prepaid" ? "/3 months (prepaid)" : "/month";
  const plans = (window.PLANS || []).filter((p) => p.id !== s.planId);
  let actions = "";
  if (s.status === "active" && !s.cancelAtPeriodEnd)
    actions = `<button class="btn small ghost" data-action="pause" data-id="${s.id}">Pause</button>
      <button class="btn small ghost" data-action="skip" data-id="${s.id}">Skip next delivery</button>
      <button class="btn small danger" data-action="cancel" data-id="${s.id}">Cancel subscription</button>`;
  else if (s.status === "active" && s.cancelAtPeriodEnd)
    actions = `<button class="btn small" data-action="undo-cancel" data-id="${s.id}">Keep my subscription</button>`;
  else if (s.status === "paused")
    actions = `<button class="btn small" data-action="resume" data-id="${s.id}">Resume</button>
      <button class="btn small danger" data-action="cancel" data-id="${s.id}">Cancel subscription</button>`;
  const switcher = s.status !== "cancelled" ? `<div class="field sub-switch">
      <select id="switch-${s.id}" aria-label="Switch plan">${plans.map((p) => `<option value="${p.id}">Switch to ${p.name} — ${amoney(s.billing === "prepaid" ? Math.round(p.monthly * 3 * 0.9) : p.monthly)}${period}</option>`).join("")}</select>
      <button class="btn small ghost" data-action="switch" data-id="${s.id}">Apply</button></div>` : "";
  return `<article class="panel sub-panel">
    <div class="sub-head">
      <div class="sub-title"><h3>${aesc(s.planName)} plan</h3><small>Subscription ${s.id}</small></div>${badge(s)}</div>
    <div class="sub-details">
      <div class="kv"><span>Price</span><b>${amoney(s.amount)}${period}</b></div>
      <div class="kv"><span>Started</span><b>${fmtDate(s.startedAt)}</b></div>
      <div class="kv"><span>${s.status === "paused" ? "Billing" : "Next billing date"}</span><b>${s.status === "paused" ? "Paused" : fmtDate(s.currentPeriodEnd)}</b></div>
      <div class="kv"><span>Next delivery (estimated)</span><b>${s.status === "active" ? fmtDate(s.nextDelivery) : "—"}</b></div>
      ${s.firstPlant ? `<div class="kv"><span>First plant</span><b>${aesc(s.firstPlant)}</b></div>` : ""}
    </div>
    ${s.pendingPlan ? `<p class="ok-msg sub-pending">Plan change scheduled: switches to <b>${aesc(s.pendingPlan.name)} (${amoney(s.pendingPlan.amount)}${period})</b> on ${fmtDate(s.currentPeriodEnd)}.</p>` : ""}
    <div class="actions sub-actions">${actions}
      <button class="btn small ghost" data-action="portal"><span class="ic i-card" aria-hidden="true"></span> Manage billing</button></div>
    ${switcher}
    <p class="sub-note">Pause stops billing and deliveries until resumed. Skip moves the next ${s.billing === "prepaid" ? "delivery" : "charge and delivery"} by one month. Cancellation takes effect at the end of the current billing period.</p>
  </article>`;
}
function openPortal() {
  const data = getAccountData(); if (!data?.customer) return;
  const pm = data.customer.paymentMethod || { brand: "Visa", last4: "4242", exp: "12/28" };
  const m = document.createElement("div"); m.className = "modal show"; m.id = "portalModal";
  m.innerHTML = `<div class="modal-card" style="max-width:540px">
    <span class="eyebrow">Stripe Customer Portal — simulation</span>
    <h3 style="font-size:1.6rem;margin-top:6px">Billing</h3>
    <div class="demo-note">In production this is Stripe's hosted portal (opened via a server-created portal session). Card details never touch Verdura's servers.</div>
    <h4 style="margin:0 0 8px">Payment method</h4>
    <p style="margin-top:0">${aesc(pm.brand)} ending in <b>${aesc(pm.last4)}</b> · expires ${aesc(pm.exp)}</p>
    <form id="pmForm"><div style="display:grid;grid-template-columns:1.6fr 1fr;gap:10px">
      <div class="field"><label>New card number (demo)</label><input id="pmNum" inputmode="numeric" placeholder="4242 4242 4242 4242" required></div>
      <div class="field"><label>Expiry</label><input id="pmExp" placeholder="12/28" required></div></div>
      <button class="btn small" type="submit">Update payment method</button></form>
    <h4 style="margin:22px 0 8px">Invoice history</h4>
    ${data.invoices.length ? `<div class="table-scroll"><table class="inv"><thead><tr><th>Date</th><th>Description</th><th>Amount</th><th></th></tr></thead><tbody>
      ${data.invoices.map((i) => `<tr><td>${fmtDate(i.date)}</td><td>${aesc(i.description)}</td><td>${amoney(i.amount)}</td><td><button class="btn small ghost" data-dl="${i.id}">Receipt</button></td></tr>`).join("")}
      </tbody></table></div>` : "<p>No invoices yet.</p>"}
    <button class="btn ghost small" id="portalClose" style="margin-top:18px;width:100%">Return to account</button></div>`;
  document.body.append(m);
  m.addEventListener("click", (e) => { if (e.target === m) m.remove(); });
  aq("#portalClose", m).onclick = () => m.remove();
  aq("#pmForm", m).onsubmit = (e) => { e.preventDefault();
    const num = aq("#pmNum", m).value.replace(/\D/g, "");
    updatePaymentMethod({ brand: "Card", last4: num.slice(-4) || "4242", exp: aq("#pmExp", m).value.trim() });
    m.remove(); renderAccount(); if (window.toast) toast("Payment method updated (simulation)."); };
  aqq("[data-dl]", m).forEach((b) => b.onclick = () => {
    const inv = getAccountData().invoices.find((x) => x.id === b.dataset.dl); if (!inv) return;
    const txt = `VERDURA — RECEIPT (SIMULATION)\nInvoice: ${inv.id}\nDate: ${fmtDate(inv.date)}\nDescription: ${inv.description}\nAmount paid: ${amoney(inv.amount)}\nStatus: ${inv.status}`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); a.download = inv.id + ".txt"; a.click(); URL.revokeObjectURL(a.href);
  });
}
function quizSummary(q) {
  if (!q) return `<p class="empty-copy">No quiz profile saved yet.</p><a class="btn small" href="quiz.html">Take the plant quiz</a>`;
  const light = { low: "Low light", medium: "Medium light", bright: "Bright light" }[q.light] || q.light;
  const exp = ["Beginner", "Some experience", "Experienced"][q.experience] || "—";
  const plant = (window.PLANTS || []).find((p) => p.id === q.plant);
  const plan = (window.PLANS || []).find((p) => p.id === q.tier);
  return `<div class="kv"><span>Light</span><b>${aesc(light)}</b></div>
    <div class="kv"><span>Pets at home</span><b>${q.pets ? "Yes — pet-safe plants only" : "No"}</b></div>
    <div class="kv"><span>Experience</span><b>${exp}</b></div>
    <div class="kv"><span>Recommended plan</span><b>${plan ? aesc(plan.name) : "—"}</b></div>
    <div class="kv"><span>Starter plant</span><b>${plant ? aesc(plant.name) : "—"}</b></div>
    <p class="panel-link"><a class="btn small ghost" href="quiz.html">Retake quiz</a></p>`;
}
function renderAccount() {
  const root = aq("#acctRoot"); if (!root) return;
  const data = getAccountData();
  if (!data) {
    root.innerHTML = `<div class="panel acct-login-panel">
      <h3>Log in to view your account</h3>
      <p class="empty-copy">Subscriptions are managed from an account. If you have an earlier guest order, create an account with the same email address used at checkout and it will be linked automatically.</p>
      <div class="hero-cta acct-login-actions"><a class="btn" href="login.html">Log in</a><a class="btn ghost" href="signup.html">Sign up</a></div></div>`;
    return;
  }
  const { user, customer, subscriptions, invoices } = data;
  const flashMsg = takeFlash();
  const addr = user.address || {};
  const initials = String(user.name || user.email || "Verdura").trim().split(/\s+/).slice(0, 2).map((part) => (part[0] || "").toUpperCase()).join("") || "V";
  const activeCount = subscriptions.filter((sub) => sub.status === "active").length;
  const pausedCount = subscriptions.filter((sub) => sub.status === "paused").length;
  const subscriptionSummary = subscriptions.length ? `${activeCount} active${pausedCount ? ` · ${pausedCount} paused` : ""}` : "None";
  const nextDelivery = subscriptions.filter((sub) => sub.status === "active" && sub.nextDelivery).map((sub) => sub.nextDelivery).sort()[0];
  root.innerHTML = `
  ${flashMsg ? `<div class="ok-msg acct-flash" role="status">${aesc(flashMsg)}</div>` : ""}
  <section class="panel acct-overview" aria-label="Account overview">
    <div class="acct-person">
      <div class="acct-avatar" aria-hidden="true">${aesc(initials)}</div>
      <div class="acct-person-copy"><span class="acct-overview-label">Logged in as</span><h2>${aesc(user.name)}</h2><p>${aesc(user.email)}</p></div>
    </div>
    <dl class="acct-stats">
      <div><dt>Subscriptions</dt><dd>${aesc(subscriptionSummary)}</dd></div>
      <div><dt>Next delivery</dt><dd>${nextDelivery ? fmtDate(nextDelivery) : "—"}</dd></div>
      <div><dt>Member since</dt><dd>${fmtDate(user.createdAt)}</dd></div>
      <div><dt>Customer ID</dt><dd class="acct-customer-id">${aesc(customer?.id || "—")}</dd></div>
    </dl>
    <button class="btn small ghost acct-signout" id="signOutBtn" type="button">Log out</button>
  </section>
  <div class="acct-grid">
    <div class="acct-column acct-main">
      <div class="acct-section-head"><h2>Subscriptions</h2><span class="acct-count">${subscriptions.length} ${subscriptions.length === 1 ? "subscription" : "subscriptions"}</span></div>
      ${subscriptions.length ? subscriptions.map(subCard).join("") : `<div class="panel"><p class="empty-copy">No active subscription on this account.</p><div class="actions panel-link"><a class="btn small" href="shop.html">View plans</a><a class="btn small ghost" href="quiz.html">Take the quiz</a></div></div>`}
      <div class="acct-section-head"><h2>Order history</h2><span class="acct-count">${invoices.length} ${invoices.length === 1 ? "order" : "orders"}</span></div>
      <div class="panel">${invoices.length ? `<div class="table-scroll"><table class="inv"><thead><tr><th>Date</th><th>Description</th><th>Status</th><th>Amount</th></tr></thead><tbody>
        ${invoices.map((i) => `<tr><td>${fmtDate(i.date)}</td><td>${aesc(i.description)}</td><td>${aesc(i.status)}</td><td>${amoney(i.amount)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="empty-copy">No orders yet.</p>`}</div>
    </div>
    <aside class="acct-column acct-side" aria-label="Account settings">
      <div class="acct-section-head"><h2>Account settings</h2></div>
      <div class="panel"><h3 class="panel-title">Delivery address</h3>
        <form id="addrForm">
          <div class="field"><label for="adLine1">Street address</label><input id="adLine1" autocomplete="street-address" value="${aesc(addr.line1 || "")}" placeholder="1200 Garden Street"></div>
          <div class="addr-grid">
            <div class="field"><label for="adCity">City</label><input id="adCity" autocomplete="address-level2" value="${aesc(addr.city || "")}"></div>
            <div class="field"><label for="adState">State</label><input id="adState" autocomplete="address-level1" value="${aesc(addr.state || "")}"></div>
            <div class="field"><label for="adZip">ZIP</label><input id="adZip" autocomplete="postal-code" inputmode="numeric" value="${aesc(addr.zip || "")}"></div></div>
          <button class="btn small" type="submit">Save address</button>
          <p class="form-note">Address changes apply to the next unshipped box.</p></form></div>
      <div class="panel"><h3 class="panel-title">Your plant profile</h3>${quizSummary(user.quizProfile)}</div>
      <div class="panel danger-panel"><h3 class="panel-title">Account controls (demo)</h3>
        <div class="actions"><button class="btn small ghost" id="resetDemoBtn" type="button">Reset demo data</button>
        <button class="btn small danger" id="deleteAcctBtn" type="button">Delete account</button></div>
        <p class="form-note">Deleting an account cancels its subscriptions immediately in this simulation and anonymizes the billing record.</p></div>
    </aside>
  </div>`;
  aq("#signOutBtn")?.addEventListener("click", () => { if (window.doLogout) doLogout(); else { logout(); location.href = "login.html"; } });
  aq("#addrForm")?.addEventListener("submit", (e) => { e.preventDefault();
    updateAddress({ line1: aq("#adLine1").value.trim(), city: aq("#adCity").value.trim(), state: aq("#adState").value.trim(), zip: aq("#adZip").value.trim(), country: "US" });
    if (window.toast) toast("Delivery address saved."); });
  aq("#resetDemoBtn")?.addEventListener("click", () => { if (confirm("Clear all locally simulated accounts and subscriptions in this browser?")) { resetDemoData(); location.href = "login.html"; } });
  aq("#deleteAcctBtn")?.addEventListener("click", () => { if (confirm("Delete your account? Subscriptions will be cancelled (simulation).")) { deleteAccount(); flash("Account deleted (simulation)."); location.href = "login.html"; } });
  aqq("[data-action]", root).forEach((b) => b.addEventListener("click", () => {
    const { action, id } = b.dataset;
    try {
      if (action === "portal") return openPortal();
      if (action === "cancel" && !confirm("Cancel this subscription? It remains active until the end of the current billing period (paused subscriptions cancel immediately).")) return;
      if (action === "pause") pauseSub(id);
      if (action === "resume") resumeSub(id);
      if (action === "skip") skipSub(id);
      if (action === "cancel") cancelSub(id);
      if (action === "undo-cancel") undoCancelSub(id);
      if (action === "switch") switchPlanSub(id, aq("#switch-" + CSS.escape(id))?.value);
      renderAccount(); if (window.toast) toast("Subscription updated.");
    } catch (err) { if (window.toast) toast(err.message); }
  }));
}
/* ---------- auth pages ---------- */
function initLogin() {
  const form = aq("#loginForm"); if (!form) return;
  const err = aq("#loginErr"), ok = aq("#loginOk");
  const m = takeFlash(); if (m && ok) { ok.textContent = m; ok.style.display = "block"; }
  if (currentUser()) { aq("#alreadyIn")?.style.setProperty("display", "block"); }
  form.addEventListener("submit", async (e) => { e.preventDefault(); err.style.display = "none";
    try { await login(aq("#liEmail").value, aq("#liPass").value); location.href = checkoutReturnURL() || "account.html"; }
    catch (ex) { formErr(err, ex.message); } });
  aq("#seedDemoBtn")?.addEventListener("click", async () => { await seedDemo(); location.href = checkoutReturnURL() || "account.html"; });
  aq("#forgotLink")?.addEventListener("click", (e) => { e.preventDefault(); aq("#resetWrap").style.display = "block"; });
  aq("#resetForm")?.addEventListener("submit", async (e) => { e.preventDefault(); err.style.display = "none";
    try { await resetPassword(aq("#rsEmail").value, aq("#rsPass").value); if (ok) { ok.textContent = "Password updated (simulation). In production, a reset link would be emailed instead of accepting a new password directly."; ok.style.display = "block"; } aq("#resetWrap").style.display = "none"; }
    catch (ex) { formErr(err, ex.message); } });
  aq("#signOutInline")?.addEventListener("click", () => { logout(); location.reload(); });
}
function initSignup() {
  const form = aq("#signupForm"); if (!form) return;
  const err = aq("#signupErr");
  form.addEventListener("submit", async (e) => { e.preventDefault(); err.style.display = "none";
    try {
      const { claimed } = await signup({ name: aq("#suName").value, email: aq("#suEmail").value, password: aq("#suPass").value });
      flash(claimed ? `Account created and linked to ${claimed} existing subscription(s) from your guest checkout.` : "Account created. Welcome to Verdura.");
      location.href = checkoutReturnURL() || "account.html";
    } catch (ex) { formErr(err, ex.message); } });
}
function initAccount() { if (aq("#acctRoot")) renderAccount(); }
function initSuccess() {
  const cta = aq("#accountCta"); if (!cta) return;
  let pending = null;
  try { pending = JSON.parse(localStorage.getItem("vd_pending_order") || "null"); } catch {}
  const pendingHasSubscription = !!pending?.items?.some((item) => item.type === "subscription");
  recordPendingPurchase();
  if (currentUser()) {
    cta.innerHTML = `<a class="btn" href="account.html">${pendingHasSubscription ? "Manage your subscription" : "View your account"}</a>`;
  } else if (pendingHasSubscription) {
    cta.innerHTML = `<div class="panel" style="text-align:left"><h3 style="margin-top:0">Link this subscription to an account</h3>
       <p style="color:var(--ink-soft)">Create a free account with the same email address used at checkout to pause, skip, or cancel, update your address and payment method, and view invoices.</p>
       <a class="btn small" href="signup.html">Sign up</a> <a class="btn small ghost" href="login.html">Log in</a></div>`;
  } else {
    cta.innerHTML = `<div class="panel" style="text-align:left"><h3 style="margin-top:0">Order updates</h3>
       <p style="color:var(--ink-soft)">Your receipt and delivery updates will be sent to the email address used at checkout. An account is required only when starting a recurring subscription.</p>
       <a class="btn small ghost" href="shop.html">Continue shopping</a></div>`;
  }
}
document.addEventListener("DOMContentLoaded", () => { initLogin(); initSignup(); initAccount(); initSuccess(); });

window.VerduraAuth = { signup, login, logout, resetPassword, currentUser, seedDemo, recordPurchase, recordPendingPurchase,
  getAccountData, pauseSub, resumeSub, skipSub, cancelSub, undoCancelSub, switchPlanSub, updateAddress, updatePaymentMethod,
  deleteAccount, resetDemoData, _getDB: getDB };
})();
