/* ============================================================
   Verdura app.js
   INTEGRATION POINTS (production): search "TODO(prod)" —
   GA4_ID, KLAVIYO form endpoint, Stripe (replace demo checkout),
   Instagram token feed, contact form endpoint.
   ============================================================ */
const CONFIG = {
  GA4_ID: "G-VERDURA2024",             // client-provided — verify (real GA4 IDs look like G-AB12CD34EF)
  HOTJAR_ID: 3891024,                  // client-provided
  KLAVIYO_PUBLIC_KEY: "SecretKlaviyo_Verdura_9821", // verify this is the PUBLIC key — a private key must be rotated & never shipped client-side
  KLAVIYO_LIST_ID: "Wk3L9p",           // "Main Subscriber List - 10% Off Welcome"
  KLAVIYO_ENDPOINT: "https://manage.kmail-lists.com/subscriptions/subscribe",
  STRIPE_PUBLISHABLE_KEY: "pk_test_51Nx...VerduraTestKey99", // truncated placeholder; Checkout redirect is created server-side (api/create-checkout-session) with the secret key
  CONTACT_ENDPOINT: null,              // STILL MISSING — Formspree (client account) or own backend; must accept file uploads for leaf photos
  PROMO_CODE: "WELCOME10",
  SHIPPING_FLAT: 5.99,
  FREE_SHIP_THRESHOLD: 60
};
window.dataLayer = window.dataLayer || [];
function track(event, data={}){ window.dataLayer.push({event, ...data}); if(window.gtag) gtag("event", event, data); console.info("[analytics]", event, data); }
const $ = (s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
const money = n => "$" + n.toFixed(2).replace(/\.00$/,"");
const esc = s => String(s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ROOT = location.pathname.includes("/plants/") ? "../../" : ""; // pre-rendered plant pages live 2 levels deep

/* ---------- Shared header / footer / cart / popup ---------- */
const leafSVG = `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2C9 6 4 11 4 19a12 12 0 0 0 24 0C28 11 23 6 16 2Z" fill="#0C3B34"/><path d="M16 7v18M16 13c-3 0-5-2-5.5-5M16 18c3 0 5-2 5.5-5" stroke="#BCD9A8" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
const NAV = [["index.html","Home"],["shop.html","Shop"],["library.html","Plant Library"],["about.html","About"],["faq.html","FAQ"],["contact.html","Contact"]];
function chrome(){
  const page = location.pathname.includes("/plants/") ? "library.html" : (location.pathname.split("/").pop() || "index.html");
  const header = document.createElement("header"); header.className="site";
  header.innerHTML = `<div class="wrap nav">
    <a class="logo" href="${ROOT}index.html" aria-label="Verdura home">${leafSVG}Verdura</a>
    <nav class="links" id="navLinks" aria-label="Main">${NAV.map(([h,l])=>`<a href="${ROOT}${h}" ${h===page?'aria-current="page"':""}>${l}</a>`).join("")}</nav>
    <div class="nav-actions">
      <a class="btn small nav-quiz" href="${ROOT}quiz.html" aria-label="Take the Quiz"><span class="nav-quiz-full">Take the Quiz</span><span class="nav-quiz-short" aria-hidden="true">Quiz</span></a>
      <button class="acct-icon" id="authIconBtn" type="button" aria-label="Log in"><span class="ic i-user" aria-hidden="true"></span></button>
      <button class="cart-btn" id="cartBtn" aria-label="Open cart"><span class='ic i-cart' aria-hidden='true'></span> <span class="cart-label">Cart</span> <span class="cart-count" id="cartCount">0</span></button>
      <button class="burger" id="burger" type="button" aria-label="Open menu" aria-controls="navLinks" aria-expanded="false"><span class='ic i-menu' aria-hidden='true'></span></button>
    </div></div>`;
  document.body.prepend(header);
  const menuButton = $("#burger"), menu = $("#navLinks");
  function setMenuOpen(open){
    menu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  menuButton.onclick = ()=> setMenuOpen(!menu.classList.contains("open"));
  document.addEventListener("keydown", e=>{ if(e.key==="Escape" && menu.classList.contains("open")){ setMenuOpen(false); menuButton.focus(); } });
  document.addEventListener("click", e=>{ if(menu.classList.contains("open") && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenuOpen(false); });
  window.addEventListener("resize", ()=>{ if(window.innerWidth > 1100 && menu.classList.contains("open")) setMenuOpen(false); });
  refreshAuthNav();

  const footer = document.createElement("footer");
  footer.innerHTML = `<div class="wrap"><div class="foot-grid">
    <div class="foot-brand"><a class="logo" href="${ROOT}index.html" style="color:var(--cream)">${leafSVG}Verdura</a>
      <p>Monthly houseplant subscriptions matched to your light conditions, space, and experience.</p></div>
    <nav class="foot-col" aria-label="Explore Verdura"><h4>Explore</h4>
      <a href="${ROOT}index.html">Home</a>
      <a href="${ROOT}shop.html">Shop</a>
      <a href="${ROOT}library.html">Plant Library</a>
      <a href="${ROOT}quiz.html">Plant Quiz</a>
    </nav>
    <nav class="foot-col" aria-label="Support"><h4>Support</h4>
      <a href="${ROOT}about.html">About</a>
      <a href="${ROOT}faq.html">FAQ</a>
      <a href="${ROOT}contact.html">Contact</a>
      <a href="${ROOT}account.html">Account</a>
    </nav>
    <div class="foot-newsletter"><h4>Newsletter</h4><p>Plant care advice and new varieties once a week. Receive 10% off your first box when you subscribe.</p>
      <form class="foot-news js-lead-form"><input type="email" required placeholder="you@example.com" aria-label="Email address"><button class="btn small" type="submit">Join</button></form>
      <div class="foot-social" aria-label="Social links">
        <a href="#" aria-label="Instagram"><span class='ic i-camera' aria-hidden='true'></span>Instagram</a>
        <a href="#" aria-label="TikTok"><span class='ic i-music' aria-hidden='true'></span>TikTok</a>
        <a href="#" aria-label="Pinterest"><span class='ic i-pin' aria-hidden='true'></span>Pinterest</a>
      </div></div>
  </div>
  <div class="foot-bottom"><span>© ${new Date().getFullYear()} Verdura. All rights reserved.</span><span><a href="${ROOT}privacy.html" style="display:inline">Privacy Policy</a> · <a href="${ROOT}terms.html" style="display:inline">Terms</a> · <a href="#" id="cookieSettings" style="display:inline">Cookie settings</a></span><span>100% compostable packaging · Carbon-neutral shipping</span></div></div>`;
  document.body.append(footer);

  /* cart drawer */
  const ui = document.createElement("div");
  ui.innerHTML = `
  <div class="overlay" id="overlay"></div>
  <aside class="drawer" id="drawer" aria-label="Shopping cart">
    <header><h3 style="margin:0">Your cart <span class='ic i-basket' aria-hidden='true'></span></h3><button class="burger" id="drawerX" aria-label="Close cart">×</button></header>
    <div class="cart-items" id="cartItems"></div>
    <footer>
      <div class="field" style="display:flex;gap:8px"><input id="promoIn" placeholder="Promo code (try WELCOME10)" aria-label="Promo code"><button class="btn small ghost" id="promoBtn">Apply</button></div>
      <div class="row"><span>Subtotal</span><b id="ctSub">$0</b></div>
      <div class="row" id="ctDiscRow" style="display:none;color:var(--clay)"><span>Welcome discount (10%)</span><b id="ctDisc">−$0</b></div>
      <div class="row"><span>Shipping</span><b id="ctShip">—</b></div>
      <div class="row" style="font-size:1.1rem"><span>Total due today</span><b id="ctTotal">$0</b></div>
      <button class="btn" id="checkoutBtn" style="width:100%;margin-top:10px">Checkout →</button>
      <p id="checkoutAccountNote" class="checkout-note" aria-live="polite"></p>
      <p class="checkout-note">Subscriptions renew automatically until paused or cancelled. Taxes are calculated at checkout.</p>
    </footer>
  </aside>
  <div class="modal" id="payModal" role="dialog" aria-modal="true" aria-label="Checkout"><div class="modal-card" id="payCard"></div></div>
  <div class="modal" id="loginModal" role="dialog" aria-modal="true" aria-label="Log in"><div class="modal-card login-card">
    <button class="modal-x" id="loginModalX" type="button" aria-label="Close log in">×</button>
    <span class="eyebrow">Account</span>
    <h3 style="font-size:1.7rem;margin-top:6px">Log in</h3>
    <p style="color:var(--ink-soft)">Log in to manage your subscription, address, and billing. Local simulation — accounts exist only in this browser.</p>
    <form id="directLoginForm">
      <div class="field"><label for="dlEmail">Email address</label><input id="dlEmail" type="email" required autocomplete="email" placeholder="you@example.com"></div>
      <div class="field"><label for="dlPass">Password</label><input id="dlPass" type="password" required autocomplete="current-password" placeholder="Your password"></div>
      <div class="form-error" id="dlErr"></div>
      <button class="btn" type="submit" style="width:100%">Log in</button>
    </form>
    <button class="btn ghost small" id="dlDemoBtn" type="button" style="width:100%;margin-top:10px">Load demo account</button>
    <p style="margin:16px 0 0;font-size:.95rem">New to Verdura? <a href="${ROOT}signup.html"><b>Sign up</b></a><br>
    <a href="${ROOT}login.html">Forgot password / open full log in page</a></p>
  </div></div>
  <aside class="popup" id="popup" aria-label="Email signup offer">
    <button class="x" id="popX" aria-label="Dismiss">×</button>
    <span class="eyebrow"><span class='ic i-leaf' aria-hidden='true'></span> Newsletter offer</span>
    <h3>Get 10% off your first box</h3>
    <p style="font-size:.95rem;color:var(--ink-soft)">Subscribe for plant care advice once a week. Unsubscribe at any time.</p>
    <form class="js-lead-form" data-popup="1"><input type="email" required placeholder="you@example.com" aria-label="Email address"><button class="btn small" type="submit">Claim 10% off</button></form>
    <div class="code" id="popCode" style="display:none">WELCOME10</div>
  </aside>
  <div class="toast" id="toast"></div>`;
  document.body.append(ui);
  $("#cartBtn").onclick = openCart;
  $("#drawerX").onclick = closeCart;
  $("#overlay").onclick = closeCart;
  $("#promoBtn").onclick = applyPromo;
  $("#checkoutBtn").onclick = startCheckout;
  $("#payModal").addEventListener("click", e=>{ if(e.target.id==="payModal") closeCheckout(); });
  const _lm = $("#loginModal");
  _lm?.addEventListener("click", e=>{ if(e.target===_lm) closeLoginModal(); });
  $("#loginModalX")?.addEventListener("click", closeLoginModal);
  $("#directLoginForm")?.addEventListener("submit", async (e)=>{
    e.preventDefault();
    const err = $("#dlErr"); if (err) err.style.display = "none";
    if (!window.VerduraAuth) { location.href = ROOT + "login.html"; return; }
    try {
      const user = await VerduraAuth.login($("#dlEmail").value, $("#dlPass").value);
      closeLoginModal(); refreshAuthNav(); toast(`Logged in as ${user.email}`);
      if (resumeCheckoutIfReady()) return;
      if (location.pathname.endsWith("account.html")) location.reload();
      if (location.pathname.endsWith("login.html") || location.pathname.endsWith("signup.html")) location.href = ROOT + "account.html";
    } catch (ex) { if (err) { err.textContent = ex.message; err.style.display = "block"; } }
  });
  $("#dlDemoBtn")?.addEventListener("click", async ()=>{
    if (!window.VerduraAuth) { location.href = ROOT + "login.html"; return; }
    await VerduraAuth.seedDemo(); closeLoginModal(); refreshAuthNav(); if (!resumeCheckoutIfReady()) location.href = ROOT + "account.html";
  });
  $("#popX").onclick = ()=>{ $("#popup").classList.remove("show"); localStorage.setItem("vd_pop","dismissed"); };
  $$(".js-lead-form").forEach(f=> f.addEventListener("submit", leadSubmit));
  schedulePopup();
  renderCart();
  resumeCheckoutIfReady();
}
let toastTimer;
function toast(msg){ const t=$("#toast"); if(!t) return; t.innerHTML=msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),2600); }

/* ---------- Email capture (Klaviyo-ready stub) ---------- */
async function leadSubmit(e){
  e.preventDefault();
  const form=e.target, email=form.querySelector("input[type=email]").value.trim();
  if(CONFIG.KLAVIYO_ENDPOINT){ try{ await fetch(CONFIG.KLAVIYO_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({g:CONFIG.KLAVIYO_LIST_ID, email, $source:"Verdura website"})}); }catch(_){} }
  const leads = JSON.parse(localStorage.getItem("vd_leads")||"[]"); leads.push({email, at:new Date().toISOString()}); localStorage.setItem("vd_leads", JSON.stringify(leads));
  localStorage.setItem("vd_pop","subscribed");
  track("generate_lead", {method: form.dataset.popup ? "popup" : "inline"});
  if(form.dataset.popup){ form.style.display="none"; $("#popCode").style.display="block"; $("#popCode").insertAdjacentHTML("beforebegin",'<p style="font-weight:700;color:var(--forest)">Thank you for subscribing. Use this code at checkout:</p>'); setTimeout(()=>$("#popup").classList.remove("show"), 6000); }
  else { form.reset(); toast("Subscribed. Your discount code is WELCOME10"); }
}
function schedulePopup(){
  if(localStorage.getItem("vd_pop")) return;
  const show=()=>{ if(!localStorage.getItem("vd_pop")){ $("#popup").classList.add("show"); track("popup_view"); } };
  setTimeout(show, 25000);                                              // gentle delay
  document.addEventListener("mouseout", e=>{ if(!e.relatedTarget && e.clientY<8) show(); }); // exit-intent
}

/* ---------- Cart ---------- */
let cart = JSON.parse(localStorage.getItem("vd_cart")||"[]");
let promo = localStorage.getItem("vd_promo")==="1";
function saveCart(){ localStorage.setItem("vd_cart", JSON.stringify(cart)); }
window.addToCart = function(item){
  const found = cart.find(c=>c.id===item.id && c.variant===item.variant);
  if(found) found.qty++; else cart.push({...item, qty:1});
  saveCart(); renderCart(); track("add_to_cart", {item_id:item.id, value:item.price});
  toast(`Added to cart: ${item.name}`); openCart();
};
function cartTotals(){
  const sub = cart.reduce((s,c)=>s+c.price*c.qty,0);
  const disc = promo ? sub*0.10 : 0;
  const freeShip = sub >= CONFIG.FREE_SHIP_THRESHOLD || cart.some(c=>c.billing==="prepaid");
  const ship = !cart.length ? 0 : (freeShip ? 0 : CONFIG.SHIPPING_FLAT);
  return {sub, disc, ship, total: sub-disc+ship};
}
function renderCart(){
  const box=$("#cartItems"); if(!box) return;
  $("#cartCount").textContent = cart.reduce((s,c)=>s+c.qty,0);
  if(!cart.length){ box.innerHTML = `<div class="empty"><p style="font-size:2.4rem"><span class='ic i-cactus' aria-hidden='true'></span></p><p><b>Your cart is empty.</b></p><a class="btn small" href="${ROOT}shop.html">Browse plans</a></div>`; }
  else box.innerHTML = cart.map((c,i)=>`<div class="cart-item"><div><b>${esc(c.name)}</b><small>${esc(c.variant||"")}</small>
    <div class="qty"><button onclick="chQty(${i},-1)" aria-label="Decrease">−</button><span>${c.qty}</span><button onclick="chQty(${i},1)" aria-label="Increase">+</button>
    <button onclick="rmItem(${i})" style="width:auto;border-radius:99px;padding:0 10px">Remove</button></div></div><b>${money(c.price*c.qty)}</b></div>`).join("");
  const t=cartTotals();
  $("#ctSub").textContent=money(t.sub); $("#ctTotal").textContent=money(t.total);
  $("#ctShip").innerHTML = !cart.length ? "—" : (t.ship===0 ? "Free <span class='ic i-party' aria-hidden='true'></span>" : money(t.ship));
  $("#ctDiscRow").style.display = promo && t.sub ? "flex":"none"; $("#ctDisc").textContent="−"+money(t.disc);
  const checkoutBtn = $("#checkoutBtn"), checkoutNote = $("#checkoutAccountNote"), checkoutUserNow = currentCheckoutUser(), needsAccount = cartRequiresAccount();
  checkoutBtn.disabled = !cart.length;
  checkoutBtn.textContent = needsAccount && !checkoutUserNow ? "Log in to checkout →" : "Checkout →";
  if (checkoutNote) {
    checkoutNote.hidden = !cart.length;
    checkoutNote.textContent = !cart.length ? "" : checkoutUserNow ? `Logged in as ${checkoutUserNow.email}.` : needsAccount ? "An account is required for subscription checkout." : "Guest checkout is available for one-time gift orders.";
  }
}
window.chQty=(i,d)=>{ cart[i].qty+=d; if(cart[i].qty<1) cart.splice(i,1); saveCart(); renderCart(); };
window.rmItem=i=>{ cart.splice(i,1); saveCart(); renderCart(); };
function applyPromo(){
  const v=$("#promoIn").value.trim().toUpperCase();
  if(v===CONFIG.PROMO_CODE){ promo=true; localStorage.setItem("vd_promo","1"); renderCart(); toast("Welcome discount applied."); track("promo_applied"); }
  else toast("That code is not valid. Please check and try again.");
}
function openCart(){ $("#drawer").classList.add("show"); $("#overlay").classList.add("show"); track("view_cart"); }
function closeCart(){ $("#drawer").classList.remove("show"); $("#overlay").classList.remove("show"); }

/* ---------- Demo checkout (Stripe-ready) ---------- */
const CHECKOUT_INTENT_KEY = "vd_checkout_intent";
let checkoutAfterLogin = false;
function currentCheckoutUser(){
  try { return window.VerduraAuth?.currentUser?.() || JSON.parse(localStorage.getItem("vd_session") || "null"); }
  catch (_) { return null; }
}
function cartRequiresAccount(){ return cart.some(c=>c.type==="subscription"); }
function rememberCheckoutReturn(){
  checkoutAfterLogin = true;
  try { sessionStorage.setItem(CHECKOUT_INTENT_KEY, JSON.stringify({ returnTo: location.href, at: Date.now() })); } catch (_) {}
}
function readCheckoutIntent(){
  try {
    const intent = JSON.parse(sessionStorage.getItem(CHECKOUT_INTENT_KEY) || "null");
    if (!intent?.at || Date.now() - intent.at > 30 * 60 * 1000) { sessionStorage.removeItem(CHECKOUT_INTENT_KEY); return null; }
    return intent;
  } catch (_) { return null; }
}
function resumeCheckoutIfReady(){
  if (!cart.length || !currentCheckoutUser()) return false;
  const shouldResume = checkoutAfterLogin || !!readCheckoutIntent();
  if (!shouldResume) return false;
  checkoutAfterLogin = false;
  try { sessionStorage.removeItem(CHECKOUT_INTENT_KEY); } catch (_) {}
  if (!cartRequiresAccount()) return false;
  setTimeout(()=>startCheckout(), 50);
  return true;
}
function openSubscriptionAccountGate(){
  if(!cart.length) return;
  rememberCheckoutReturn();
  closeCart();
  track("checkout_account_required", {value: cartTotals().total, items: cart.length});
  const t = cartTotals();
  $("#payCard").innerHTML = `
    <span class="eyebrow">Account required</span>
    <h3 class="checkout-title">Log in to start your subscription</h3>
    <p class="checkout-copy">Your cart contains a recurring subscription. An account keeps your deliveries, delivery address, billing, invoices, and pause/skip controls in one place.</p>
    <div class="checkout-summary" aria-label="Cart summary">
      ${cart.map(c=>`<div class="checkout-row"><span>${esc(c.name)} <small>· ${esc(c.variant||"")} × ${c.qty}</small></span><b>${money(c.price*c.qty)}</b></div>`).join("")}
      ${promo?`<div class="checkout-row checkout-discount"><span>WELCOME10</span><b>−${money(t.disc)}</b></div>`:""}
      <div class="checkout-row checkout-total"><span>Due today</span><b>${money(t.total)}</b></div>
    </div>
    <div class="checkout-actions">
      <button class="btn" id="gateLoginBtn" type="button">Log in to continue</button>
      <a class="btn ghost" id="gateSignupBtn" href="${ROOT}signup.html">Sign up</a>
    </div>
    <button class="btn ghost small checkout-keep" type="button" onclick="closeCheckout()">Keep browsing</button>
    <p class="checkout-note">One-time gift boxes can still be purchased as a guest when no recurring subscription is in the cart.</p>`;
  $("#payModal").classList.add("show");
  $("#gateLoginBtn")?.addEventListener("click", ()=>{ closeCheckout(); openLoginModal(); });
  $("#gateSignupBtn")?.addEventListener("click", rememberCheckoutReturn);
}
window.openSubscriptionAccountGate = openSubscriptionAccountGate;
window.resumeCheckoutIfReady = resumeCheckoutIfReady;
async function startCheckout(){
  if(!cart.length) return;
  const user = currentCheckoutUser();
  if(cartRequiresAccount() && !user){ openSubscriptionAccountGate(); return; }
  toast("Redirecting to secure checkout…");
  try {
    localStorage.setItem("vd_pending_order", JSON.stringify({ items: cart, email: user?.email || null, at: new Date().toISOString() }));
  } catch (_) {}
  try{
    const r = await fetch("/api/create-checkout-session", {method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({
        items: cart.map(c=>({id:c.id, qty:c.qty, billing:c.billing || (c.type==="subscription" ? "monthly" : undefined)})),
        accountEmail: user?.email || undefined
      })});
    if(r.ok){ const d = await r.json(); if(d.url){ track("begin_checkout",{value:cartTotals().total, via:"stripe"}); location.href = d.url; return; } }
    throw new Error("no session");
  }catch(_){
    /* Static preview has no serverless runtime — fall back to the demo checkout */
    openDemoCheckout();
  }
}
window.startCheckout = startCheckout;
function openDemoCheckout(){
  if(!cart.length) return;
  const user = currentCheckoutUser(), hasSub = cartRequiresAccount();
  if(hasSub && !user){ openSubscriptionAccountGate(); return; }
  closeCart(); track("begin_checkout", {value: cartTotals().total});
  const t=cartTotals();
  const identity = user
    ? `<div class="checkout-account"><span class="ic i-user" aria-hidden="true"></span><span>Checking out as <b>${esc(user.email)}</b><br><small>Receipts and subscription updates will use your account email.</small></span></div>`
    : `<div class="field"><label for="payEmail">Email for receipt and delivery updates</label><input id="payEmail" type="email" required autocomplete="email" placeholder="you@example.com"><p class="checkout-field-note">Guest checkout is available for one-time gift orders.</p></div>`;
  $("#payCard").innerHTML = `
    <h3 style="font-size:1.7rem">Checkout</h3>
    <div class="demo-note"><span class='ic i-flask' aria-hidden='true'></span> <b>Static-preview fallback:</b> the Stripe serverless endpoint is not reachable in this preview, so this demo form stands in. On Vercel, checkout redirects to Stripe Checkout (test mode) — pay there with card 4242 4242 4242 4242. No real payment happens here.</div>
    <div class="checkout-summary">
      ${cart.map(c=>`<div class="checkout-row"><span>${esc(c.name)} <small>· ${esc(c.variant||"")} × ${c.qty}</small></span><b>${money(c.price*c.qty)}</b></div>`).join("")}
      ${promo?`<div class="checkout-row checkout-discount"><span>WELCOME10</span><b>−${money(t.disc)}</b></div>`:""}
      <div class="checkout-row checkout-total"><span>Due today</span><b>${money(t.total)}</b></div>
    </div>
    ${hasSub?`<p class="checkout-note">Then ${money(cart.filter(c=>c.type==="subscription").reduce((s,c)=>s+c.price*c.qty,0))}/month. Pause or cancel anytime from your account.</p>`:""}
    <form id="payForm" class="checkout-form">
      ${identity}
      <div class="field"><label for="payCardNum">Card (demo — use 4242 4242 4242 4242)</label><input id="payCardNum" inputmode="numeric" required placeholder="4242 4242 4242 4242" value="4242 4242 4242 4242"></div>
      <div class="checkout-fields"><div class="field"><label for="payExpiry">Expiry</label><input id="payExpiry" required placeholder="12 / 28" value="12 / 28"></div><div class="field"><label for="payCvc">CVC</label><input id="payCvc" required placeholder="123" value="123"></div></div>
      <button class="btn" style="width:100%" type="submit" id="payBtn">Pay ${money(t.total)}${hasSub?" & start my subscription":""}</button>
      <button class="btn ghost small checkout-keep" type="button" onclick="closeCheckout()">Keep browsing</button>
    </form>`;
  $("#payModal").classList.add("show");
  $("#payForm").onsubmit = e=>{
    e.preventDefault(); const b=$("#payBtn"); b.disabled=true; b.innerHTML="Processing… <span class='ic i-sprout' aria-hidden='true'></span>";
    setTimeout(()=>{
      track("purchase", {value:t.total, items:cart.length});
      const checkoutEmail = user?.email || $("#payEmail")?.value.trim() || "";
      if (window.VerduraAuth) VerduraAuth.recordPurchase({ items: cart, email: checkoutEmail });
      const accountAction = user
        ? `<a class="btn ghost" href="${ROOT}account.html">${hasSub ? "Manage subscription" : "View account"}</a>`
        : `<a class="btn ghost" href="${ROOT}shop.html">Continue shopping</a>`;
      $("#payCard").innerHTML = `<div style="text-align:center;padding:16px 0"><p style="font-size:3.4rem;margin:0"><span class='ic i-party' aria-hidden='true'></span><span class='ic i-potplant' aria-hidden='true'></span></p><h3 style="font-size:1.8rem">Order confirmed</h3>
      <p>Order <b>#VD-${Math.floor(1000+Math.random()*9000)}</b> confirmed (demo). A confirmation email would be sent to ${esc(checkoutEmail)}, and the first box would ship within 2–3 business days.</p>
      <p style="color:var(--ink-soft)">Care information for your new plant is available in the Plant Library.</p>
      <a class="btn" href="${ROOT}library.html">Browse the Plant Library</a> ${accountAction}</div>`;
      cart=[]; saveCart(); renderCart();
    }, 1100);
  };
}
window.closeCheckout=()=> $("#payModal").classList.remove("show");

/* ---------- Pricing (home + shop) ---------- */
let billing = "monthly"; // or "prepaid" = 3 months, 10% off
function planPrice(p){ return billing==="monthly" ? {amt:p.monthly, per:"/month", note:"Billed monthly · pause anytime"} : {amt:Math.round(p.monthly*3*0.9), per:"/3 months", note:`Prepaid · save ${money(p.monthly*3*0.1)}`}; }
window.renderPlans = function(){
  $$(".js-plans").forEach(el=>{
    el.innerHTML = window.PLANS.map(p=>{ const pr=planPrice(p); return `
    <article class="price-card ${p.popular?"popular":""}">
      ${p.popular?`<span class="tag-pop">${iconSpan("i-star")} Most popular</span>`:""}
      <p style="font-size:2.2rem;margin:0">${p.emoji}</p>
      <h3 style="font-size:1.7rem">${p.name}</h3>
      <p style="color:var(--ink-soft)">${p.tagline}</p>
      <p class="price">${money(pr.amt)}<small>${pr.per}</small></p>
      <p class="save-note">${pr.note}</p>
      <ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul>
      <button class="btn" onclick="addToCart({id:'${p.id}',name:'${p.name} subscription',variant:'${billing==="monthly"?"Monthly billing":"3 months prepaid (−10%)"}',price:${pr.amt},type:'subscription',billing:'${billing}'})">Subscribe to ${p.name}</button>
    </article>`;}).join("");
  });
};
window.setBilling = function(b){
  billing=b; track("billing_toggle",{billing:b});
  $$(".toggle button").forEach(x=>x.classList.toggle("active", x.dataset.billing===b));
  renderPlans();
};
window.renderGifts = function(){
  $$(".js-gifts").forEach(el=> el.innerHTML = window.GIFTS.map(g=>`
    <article class="gift"><p class="e">${g.emoji}</p><h3>${g.name}</h3><p style="color:var(--ink-soft)">${g.desc}</p>
    <p class="price" style="font-size:1.9rem">${money(g.price)}<small> one-time</small></p>
    <button class="btn ghost" onclick="addToCart({id:'${g.id}',name:'${g.name}',variant:'One-off gift box',price:${g.price},type:'gift'})">Add gift box</button></article>`).join(""));
};
window.renderTestimonials = function(){
  $$(".js-testimonials").forEach(el=> el.innerHTML = window.TESTIMONIALS.map(t=>`
    <blockquote class="testi"><p class="stars" aria-label="5 stars"><span class='ic i-star' aria-hidden='true'></span><span class='ic i-star' aria-hidden='true'></span><span class='ic i-star' aria-hidden='true'></span><span class='ic i-star' aria-hidden='true'></span><span class='ic i-star' aria-hidden='true'></span></p><p>“${t.quote}”</p>
    <div class="who"><span class="avatar" style="background:${t.color}">${t.initials}</span><span><b>${t.name}</b><small>${t.meta}</small></span></div></blockquote>`).join(""));
};

/* ---------- Plant Library ---------- */
const DIFF_LABEL={easy:"Easy",moderate:"Moderate",diva:"Advanced"}, LIGHT_LABEL={low:"Low light",medium:"Medium light",bright:"Bright light"};
const DIFF_ICON={easy:"i-sprout",moderate:"i-leaf",diva:"i-sparkle"}, LIGHT_ICON={low:"i-moon",medium:"i-cloudsun",bright:"i-sun"};
const iconSpan=(cls)=>`<span class="ic ${cls}" aria-hidden="true"></span>`;
function plantCard(p){
  const media = p.img ? `<img src="${ROOT}${p.img}" alt="${p.name} in a pot" loading="lazy">` : `<div class="plant-art" style="background:var(--sage-soft)" aria-hidden="true">${p.art}</div>`;
  const url = `${ROOT}plants/${p.id}/index.html`;
  return `<article class="plant-card"><a class="card-media" href="${url}" aria-label="${p.name} care guide">${media}</a><div class="body">
    <h3><a href="${url}">${p.name}</a></h3><p class="latin">${p.latin}</p><p style="color:var(--ink-soft);font-size:.96rem">${p.blurb}</p>
    <div class="chips"><span class="chip">${iconSpan(LIGHT_ICON[p.light])} ${LIGHT_LABEL[p.light]}</span><span class="chip">${iconSpan(DIFF_ICON[p.difficulty])} ${DIFF_LABEL[p.difficulty]}</span>${p.petSafe?`<span class="chip pet">${iconSpan("i-paw")} Pet-safe</span>`:""}</div>
    <a class="more" href="${url}">Read the care guide →</a></div></article>`;
}
window.initLibrary = function(){
  const grid=$("#plantGrid"); if(!grid) return;
  const q=new URLSearchParams(location.search);
  ["fSearch","fLight","fDiff","fPet"].forEach(id=>{ const el=$("#"+id); const v=q.get(id.replace("f","").toLowerCase()); if(el&&v) el.value=v; });
  function apply(){
    const s=$("#fSearch").value.toLowerCase(), l=$("#fLight").value, d=$("#fDiff").value, pet=$("#fPet").value;
    const list=window.PLANTS.filter(p=>
      (!s || (p.name+" "+p.latin+" "+p.blurb).toLowerCase().includes(s)) &&
      (!l || p.light===l) && (!d || p.difficulty===d) && (!pet || p.petSafe));
    grid.innerHTML = list.length ? list.map(plantCard).join("") :
      `<div class="empty"><p style="font-size:2.4rem"><span class='ic i-search' aria-hidden='true'></span><span class='ic i-cactus' aria-hidden='true'></span></p><p><b>No plants match these filters.</b></p><p style="color:var(--ink-soft)">Try broadening your search, or take the quiz for a recommendation based on your home.</p><a class="btn small" href="${ROOT}quiz.html">Take the Plant Quiz</a></div>`;
    $("#libCount").textContent = `${list.length} of ${window.PLANTS.length} plants`;
  }
  ["fSearch","fLight","fDiff","fPet"].forEach(id=> $("#"+id).addEventListener("input", apply));
  apply(); track("view_library");
};
window.initPlantDetail = function(){
  const host=$("#plantDetail"); if(!host) return;
  const id=new URLSearchParams(location.search).get("id");
  const p=window.PLANTS.find(x=>x.id===id) || window.PLANTS[0];
  document.title = `${p.name} Care Guide — Verdura Plant Library`;
  const media = p.img ? `<div class="arch"><img src="${ROOT}${p.img}" alt="${p.name}"></div>` : `<div class="plant-art rounded" style="background:var(--sage-soft);aspect-ratio:4/4.2;font-size:7rem">${p.art}</div>`;
  host.innerHTML = `<p><a href="${ROOT}library.html">← All plants</a></p><div class="detail-grid">
    <div>${media}</div>
    <div><span class="eyebrow">Plant Library · Care Guide</span><h1 style="font-size:clamp(2.2rem,5vw,3.2rem)">${p.name}</h1>
    <p class="latin" style="font-size:1.05rem">${p.latin}</p><p class="lead">${p.blurb}</p>
    <div class="care-facts">
      <div class="fact"><small>Light</small><p class="ico">${iconSpan(LIGHT_ICON[p.light])}</p><b>${LIGHT_LABEL[p.light]}</b></div>
      <div class="fact"><small>Water</small><p class="ico"><span class='ic i-drop' aria-hidden='true'></span></p><b>${p.water}</b></div>
      <div class="fact"><small>Difficulty</small><p class="ico">${iconSpan(DIFF_ICON[p.difficulty])}</p><b>${DIFF_LABEL[p.difficulty]}</b></div>
      <div class="fact"><small>Pets</small><p class="ico"><span class='ic i-paw' aria-hidden='true'></span></p><b>${p.petSafe?"Pet-safe <span class='ic i-checkc' aria-hidden='true'></span>":"Keep from pets"}</b></div>
      <div class="fact"><small>Size</small><p class="ico"><span class='ic i-ruler' aria-hidden='true'></span></p><b>${p.size}</b></div>
      <div class="fact"><small>In your box?</small><p class="ico"><span class='ic i-box' aria-hidden='true'></span></p><b>Matched via the quiz</b></div>
    </div>
    <h3>Care instructions</h3><p>${p.care}</p>
    <div class="demo-note" style="background:var(--sage-soft);border-color:var(--sage);color:var(--forest)"><span class='ic i-bulb' aria-hidden='true'></span> <b>Verdura tip:</b> ${p.tip}</div>
    <div class="hero-cta"><a class="btn" href="${ROOT}quiz.html">Is this plant right for me? Take the quiz</a><a class="btn ghost" href="${ROOT}shop.html">See subscription plans</a></div>
    </div></div>
    <h2 style="margin-top:64px">You might also like</h2><div class="plant-grid">${window.PLANTS.filter(x=>x.id!==p.id && (x.light===p.light||x.petSafe===p.petSafe)).slice(0,3).map(plantCard).join("")}</div>`;
  const ld=document.createElement("script"); ld.type="application/ld+json";
  ld.textContent=JSON.stringify({"@context":"https://schema.org","@type":"Article",headline:`${p.name} Care Guide`,about:p.latin,author:{"@type":"Organization",name:"Verdura"}});
  document.head.append(ld); track("view_plant",{plant:p.id});
};

/* ---------- Quiz ---------- */
const QUIZ = [
  { key:"light", q:"How much natural light does the space receive?", opts:[
    {e:iconSpan("i-sun"), t:"Bright — near a sunny window", v:"bright"}, {e:iconSpan("i-cloudsun"), t:"Medium — a few feet from a window", v:"medium"}, {e:iconSpan("i-moon"), t:"Low — north-facing or an interior room", v:"low"} ]},
  { key:"experience", q:"What is your experience with houseplants?", opts:[
    {e:iconSpan("i-sprout"), t:"Beginner — few or no plants have lasted", v:0}, {e:iconSpan("i-leaf"), t:"Some experience — I keep a few plants", v:1}, {e:iconSpan("i-farmer"), t:"Experienced — I keep a large collection", v:2} ]},
  { key:"travel", q:"How often are you away from home?", opts:[
    {e:iconSpan("i-home"), t:"Rarely", v:"rarely"}, {e:iconSpan("i-suitcase"), t:"Occasionally — a trip every month or two", v:"sometimes"}, {e:iconSpan("i-plane"), t:"Frequently — away most weeks", v:"often"} ]},
  { key:"pets", q:"Do you have pets that could reach the plant?", opts:[
    {e:iconSpan("i-cat"), t:"Yes — cats or dogs", v:true}, {e:iconSpan("i-ban"), t:"No pets", v:false} ]},
  { key:"effort", q:"How much routine care would you prefer?", opts:[
    {e:iconSpan("i-clock"), t:"Minimal — occasional watering only", v:0}, {e:iconSpan("i-leaf"), t:"Moderate — a short weekly routine", v:1}, {e:iconSpan("i-lotus"), t:"Regular — I enjoy detailed plant care", v:2} ]},
  { key:"vibe", q:"Which style of plant do you prefer?", opts:[
    {e:iconSpan("i-palm"), t:"Large statement plant", v:"statement"}, {e:iconSpan("i-vine"), t:"Trailing plant", v:"trailing"}, {e:iconSpan("i-potplant"), t:"Compact plant for a desk or shelf", v:"compact"} ]}
];
window.initQuiz = function(){
  const host=$("#quiz"); if(!host) return;
  let step=0; const answers={};
  track("quiz_start");
  function render(){
    if(step>=QUIZ.length) return result();
    const item=QUIZ[step];
    host.innerHTML = `<div class="progress"><i style="width:${(step/QUIZ.length)*100}%"></i></div>
      <span class="eyebrow">Question ${step+1} of ${QUIZ.length}</span>
      <h2 style="font-size:1.8rem;margin-top:8px">${item.q}</h2>
      <div class="quiz-opts">${item.opts.map((o,i)=>`<button class="quiz-opt" data-i="${i}"><span class="e">${o.e}</span>${o.t}</button>`).join("")}</div>
      <div class="quiz-nav">${step>0?'<button class="btn ghost small" id="qBack">← Back</button>':"<span></span>"}<span style="color:var(--ink-soft);font-size:.9rem">Takes about 45 seconds</span></span></div>`;
    $$(".quiz-opt",host).forEach(b=> b.onclick=()=>{ answers[item.key]=item.opts[+b.dataset.i].v; track("quiz_answer",{step:step+1,key:item.key}); step++; render(); });
    const back=$("#qBack"); if(back) back.onclick=()=>{ step--; render(); };
  }
  function result(){
    const score = answers.experience + answers.effort;
    const tier = score<=1 ? window.PLANS[0] : score>=3 ? window.PLANS[2] : window.PLANS[1];
    const vibePref = { statement:["monstera","fiddle-leaf","bird-of-paradise"], trailing:["pothos","string-of-pearls","spider-plant"], compact:["peperomia","snake-plant","zz-plant","prayer-plant"] }[answers.vibe];
    const scored = window.PLANTS.map(p=>{
      let s=0;
      if(answers.pets && !p.petSafe) s-=100;
      const li={low:0,medium:1,bright:2}; s -= Math.abs(li[p.light]-li[answers.light])*2;
      if(answers.travel==="often" && p.difficulty!=="easy") s-=5;
      if(answers.experience===0 && p.difficulty==="diva") s-=6;
      if(answers.effort===0 && p.difficulty!=="easy") s-=3;
      if(vibePref.includes(p.id)) s+=3;
      return {p,s};
    }).sort((a,b)=>b.s-a.s);
    const plant=scored[0].p;
    localStorage.setItem("vd_quiz", JSON.stringify({...answers, tier:tier.id, plant:plant.id, at:new Date().toISOString()}));
    track("quiz_complete",{tier:tier.id, plant:plant.id});
    const reasons=[`${LIGHT_LABEL[answers.light].toLowerCase()} spot`, answers.pets?"pet-safe for your furry ones":null, answers.travel==="often"?"tolerant of irregular watering":null, answers.experience===0?"suitable for beginners":null].filter(Boolean);
    host.innerHTML = `<div style="text-align:center"><span class="eyebrow">Your recommendation</span>
      <h2 style="margin-top:8px">Recommended plan: <span class="hl">${tier.name}</span></h2>
      <p class="lead">${tier.tagline}</p></div>
      <div class="result-plant">${plant.img?`<img src="${ROOT}${plant.img}" alt="${plant.name}">`:`<div style="font-size:4rem;width:110px;text-align:center">${plant.art}</div>`}
        <div><small style="text-transform:uppercase;letter-spacing:.1em;font-weight:700;color:var(--clay)">Your starter plant</small>
        <h3 style="margin:.1em 0">${plant.name}</h3><p style="margin:0;color:var(--ink-soft)">${plant.blurb} Chosen for your ${reasons.join(", ")}.</p>
        <a href="${ROOT}plants/${plant.id}/index.html">Read its care guide →</a></div></div>
      <p class="center" style="font-size:1.15rem"><b>${tier.name}</b> · ${money(tier.monthly)}/month · pause or cancel anytime</p>
      <ul style="max-width:430px;margin:0 auto 22px">${tier.features.slice(0,4).map(f=>`<li>${f}</li>`).join("")}</ul>
      <div class="hero-cta" style="justify-content:center">
        <button class="btn" onclick="addToCart({id:'${tier.id}',name:'${tier.name} subscription',variant:'Monthly billing · first plant: ${plant.name}',price:${tier.monthly},type:'subscription',billing:'monthly'})">Start with ${tier.name} — ${money(tier.monthly)}/mo</button>
        <a class="btn ghost" href="${ROOT}shop.html">Compare all plans</a></div>
      <p class="center" style="margin-top:20px"><button class="btn ghost small" id="qRedo">↺ Retake the quiz</button></p>`;
    $("#qRedo").onclick=()=>{ step=0; render(); };
  }
  render();
};

/* ---------- FAQ accordion + contact form ---------- */
document.addEventListener("click", e=>{
  const q=e.target.closest(".faq-q"); if(q) q.parentElement.classList.toggle("open");
});
window.initContact = function(){
  const f=$("#contactForm"); if(!f) return;
  /* --- plant-photo attachments: click, drag & drop, previews, limits --- */
  const fileIn=$("#cFiles"), zone=$("#uploadZone"), thumbs=$("#thumbs");
  let picked=[];
  const MAX_FILES=3, MAX_MB=10;
  function syncInput(){ const dt=new DataTransfer(); picked.forEach(file=>dt.items.add(file)); fileIn.files=dt.files; }
  function renderThumbs(){
    thumbs.innerHTML = picked.map((file,i)=>`<span class="thumb"><img src="${URL.createObjectURL(file)}" alt="Attached plant photo ${i+1}: ${esc(file.name)}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i+1}">×</button></span>`).join("");
    $$("[data-rm]",thumbs).forEach(b=> b.onclick=ev=>{ ev.stopPropagation(); picked.splice(+b.dataset.rm,1); syncInput(); renderThumbs(); });
  }
  function addFiles(list){
    let rejected=0;
    [...list].forEach(file=>{
      if(!file.type.startsWith("image/") || file.size>MAX_MB*1024*1024 || picked.length>=MAX_FILES){ rejected++; return; }
      picked.push(file);
    });
    if(rejected) toast(`Photos must be images under ${MAX_MB}MB, with a maximum of ${MAX_FILES} per message.`);
    if(picked.length) track("photo_attached",{count:picked.length});
    syncInput(); renderThumbs();
  }
  if(zone && fileIn){
    zone.addEventListener("click", ()=> fileIn.click());
    zone.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); fileIn.click(); } });
    fileIn.addEventListener("change", ()=> addFiles(fileIn.files));
    ["dragenter","dragover"].forEach(ev=> zone.addEventListener(ev, e=>{ e.preventDefault(); zone.classList.add("dragover"); }));
    ["dragleave","drop"].forEach(ev=> zone.addEventListener(ev, e=>{ e.preventDefault(); zone.classList.remove("dragover"); }));
    zone.addEventListener("drop", e=> addFiles(e.dataTransfer.files));
  }
  f.addEventListener("submit", async e=>{
    e.preventDefault();
    const photoCount=picked.length;
    /* FormData(f) includes the photos automatically (multipart) — in production they upload
       to CONFIG.CONTACT_ENDPOINT (Formspree/backend must accept file fields). */
    if(CONFIG.CONTACT_ENDPOINT){ try{ await fetch(CONFIG.CONTACT_ENDPOINT,{method:"POST",body:new FormData(f)}); }catch(_){} }
    track("contact_submit",{photos:photoCount}); f.reset(); picked=[]; if(thumbs) renderThumbs();
    const ok=$("#contactOk");
    ok.innerHTML = photoCount
      ? `<span class='ic i-leaf' aria-hidden='true'></span> Message and ${photoCount} photo${photoCount>1?"s":""} received. Our team will reply within one business day.`
      : "<span class='ic i-leaf' aria-hidden='true'></span> Message received. Our team will reply within one business day.";
    ok.style.display="block"; toast("Message sent. We reply within one business day.");
  });
};

document.addEventListener("DOMContentLoaded", ()=>{
  chrome();
  initConsent();
  if($(".js-instagram")) renderInstagram();
  if($(".js-founders") || $(".js-team")) renderFounders();
  if($(".js-plans")) renderPlans();
  if($(".js-gifts")) renderGifts();
  if($(".js-testimonials")) renderTestimonials();
  initLibrary(); initPlantDetail(); initQuiz(); initContact();
  track("page_view",{page:document.title});
});

/* ---------- Instagram curated grid (data.js) ---------- */
window.renderInstagram = function(){
  $$(".js-instagram").forEach(el=> el.innerHTML = window.INSTAGRAM.map(i=>
    `<a href="${ROOT}library.html" aria-label="${esc(i.alt)} — Verdura on Instagram"><img src="${i.img}" alt="${esc(i.alt)}" loading="lazy"></a>`).join(""));
};

/* ---------- Founders (data.js) ---------- */
window.renderFounders = function(){
  $$(".js-founders").forEach(el=> el.innerHTML = window.FOUNDERS.map(f=>`
    <figure class="founder"><div class="founder-photo"><img src="${f.img}" alt="${f.name}, Verdura co-founder" loading="lazy"></div>
    <figcaption><span class="signature">${f.signature}</span><span class="founder-role">${f.name} · ${f.role}</span></figcaption></figure>`).join(""));
  $$(".js-team").forEach(el=> el.innerHTML = window.FOUNDERS.map(f=>`
    <div class="team"><img class="avatar" src="${f.img}" alt="${f.name}" loading="lazy"><h3>${f.name}</h3><p><b>${f.role}</b></p>
    <p style="color:var(--ink-soft)">${f.bio}</p></div>`).join(""));
};

/* ---------- Cookie consent + tracker loading ---------- */
function loadTrackers(prefs){
  if(prefs.analytics && !window.__gaLoaded){ window.__gaLoaded = true;
    const sc = document.createElement("script"); sc.async = true;
    sc.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.GA4_ID}`; document.head.append(sc);
    window.gtag = function(){ window.dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", CONFIG.GA4_ID);
  }
  if(prefs.heatmaps && !window.__hjLoaded){ window.__hjLoaded = true;
    (function(h,o,t,j,a,r){ h.hj = h.hj || function(){ (h.hj.q = h.hj.q || []).push(arguments); };
      h._hjSettings = { hjid: CONFIG.HOTJAR_ID, hjsv: 6 }; a = o.getElementsByTagName("head")[0];
      r = o.createElement("script"); r.async = 1; r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv; a.appendChild(r);
    })(window, document, "https://static.hotjar.com/c/hotjar-", ".js?sv=");
  }
  if(prefs.marketing && !window.__klLoaded){ window.__klLoaded = true;
    const sc = document.createElement("script"); sc.async = true;
    sc.src = `https://static.klaviyo.com/onsite/js/klaviyo.js?company_id=${CONFIG.KLAVIYO_PUBLIC_KEY}`; document.head.append(sc);
  }
}
function initConsent(){
  const banner = document.createElement("div");
  banner.className = "consent"; banner.setAttribute("role","dialog"); banner.setAttribute("aria-label","Cookie consent");
  banner.innerHTML = `<p style="margin:0 0 12px"><span class='ic i-cookie' aria-hidden='true'></span> We use cookies to improve your experience, analyze traffic, and remember your preferences.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" id="consentAccept">Accept</button><button class="btn small ghost" id="consentPrefs">Preferences</button></div>`;
  document.body.append(banner);
  const modal = document.createElement("div");
  modal.className = "modal"; modal.setAttribute("role","dialog"); modal.setAttribute("aria-label","Cookie preferences");
  modal.innerHTML = `<div class="modal-card"><h3 style="font-size:1.5rem">Cookie preferences <span class='ic i-cookie' aria-hidden='true'></span></h3>
    <p style="color:var(--ink-soft)">Essential cookies (your cart, your choices here) are always on. Everything else is entirely your call.</p>
    <label class="pref-row"><span><b>Analytics</b><small>Google Analytics — helps us understand how visitors use the site</small></span><input type="checkbox" id="prefAnalytics"></label>
    <label class="pref-row"><span><b>Heatmaps</b><small>Hotjar — anonymous usage data that helps us improve page layouts</small></span><input type="checkbox" id="prefHeatmaps"></label>
    <label class="pref-row"><span><b>Email personalization</b><small>Klaviyo — personalizes newsletter content if you subscribe</small></span><input type="checkbox" id="prefMarketing"></label>
    <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="btn small" id="prefSave">Save preferences</button><button class="btn small ghost" id="prefAll">Accept all</button></div></div>`;
  document.body.append(modal);
  const save = (prefs)=>{ localStorage.setItem("vd_consent", JSON.stringify({...prefs, ts:new Date().toISOString()})); banner.classList.remove("show"); modal.classList.remove("show"); loadTrackers(prefs); track("consent_saved", prefs); };
  banner.querySelector("#consentAccept").onclick = ()=> save({analytics:true, heatmaps:true, marketing:true});
  banner.querySelector("#consentPrefs").onclick = ()=> openPrefs();
  modal.querySelector("#prefSave").onclick = ()=> save({analytics:$("#prefAnalytics").checked, heatmaps:$("#prefHeatmaps").checked, marketing:$("#prefMarketing").checked});
  modal.querySelector("#prefAll").onclick = ()=> save({analytics:true, heatmaps:true, marketing:true});
  modal.addEventListener("click", e=>{ if(e.target === modal) modal.classList.remove("show"); });
  window.openPrefs = function(){ const cur = JSON.parse(localStorage.getItem("vd_consent") || "{}");
    $("#prefAnalytics").checked = !!cur.analytics; $("#prefHeatmaps").checked = !!cur.heatmaps; $("#prefMarketing").checked = !!cur.marketing;
    modal.classList.add("show"); };
  const cs = document.getElementById("cookieSettings");
  if(cs) cs.addEventListener("click", e=>{ e.preventDefault(); openPrefs(); });
  const saved = localStorage.getItem("vd_consent");
  if(saved) loadTrackers(JSON.parse(saved)); else setTimeout(()=> banner.classList.add("show"), 1200);
}

/* ---------- Direct log in / log out (header) ---------- */
function refreshAuthNav(){
  const iconBtn = document.getElementById("authIconBtn");
  let sess = null; try { sess = JSON.parse(localStorage.getItem("vd_session") || "null"); } catch (_) {}
  if (iconBtn) {
    iconBtn.setAttribute("aria-label", sess ? "My account" : "Log in");
    iconBtn.title = sess ? "My account" : "Log in";
    iconBtn.onclick = sess ? ()=>{ location.href = ROOT + "account.html"; } : ()=> openLoginModal();
  }
  if (document.getElementById("checkoutBtn")) renderCart();
}
function openLoginModal(){
  const m = document.getElementById("loginModal");
  if (!m) { location.href = ROOT + "login.html"; return; }
  m.classList.add("show");
  setTimeout(()=> document.getElementById("dlEmail")?.focus(), 50);
}
function closeLoginModal(){ document.getElementById("loginModal")?.classList.remove("show"); }
function doLogout(){
  if (window.VerduraAuth) VerduraAuth.logout(); else localStorage.removeItem("vd_session");
  refreshAuthNav(); toast("Logged out.");
  if (location.pathname.endsWith("account.html")) location.href = ROOT + "login.html";
}
window.refreshAuthNav = refreshAuthNav;
window.openLoginModal = openLoginModal;
window.closeLoginModal = closeLoginModal;
window.doLogout = doLogout;
