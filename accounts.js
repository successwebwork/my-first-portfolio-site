/* Verdura — Supabase Auth + profile integration (test environment).
   Stripe subscriptions, invoices and checkout are NOT connected in this stage.
   Never use a service-role/secret key in the browser. */
(() => {
'use strict';
const root = location.pathname.includes('/plants/') ? '../../' : '';
const $ = (s, el=document) => el.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let client = null, user = null, initError = null, inRecovery = false, renderVersion = 0;
function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script'); script.src = root + path;
    script.onload = resolve; script.onerror = () => reject(new Error('Account service could not be loaded.'));
    document.head.appendChild(script);
  });
}
function notify() {
  window.refreshAuthNav?.();
  if ($('#acctRoot')) void renderAccount();
  if ($('#alreadyIn')) $('#alreadyIn').style.display = user ? 'block' : 'none';
  if ($('#resetPasswordForm') && inRecovery) showRecovery();
}
const ready = (async () => {
  try {
    await Promise.all([loadScript('supabase-config.js'), loadScript('supabase-sdk.js')]);
    const config = window.VERDURA_SUPABASE_CONFIG || {};
    if (!config.url || !config.publishableKey || !window.createVerduraSupabaseClient) throw new Error('Account service is not configured.');
    client = window.createVerduraSupabaseClient(config.url, config.publishableKey, {
      auth: {persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, storageKey:'verdura-supabase-test-auth'}
    });
    client.auth.onAuthStateChange((event, session) => {
      // Never await SDK operations in this callback: the auth lock may still be held.
      user = session?.user || null;
      if (event === 'PASSWORD_RECOVERY') inRecovery = true;
      if (event === 'SIGNED_OUT') inRecovery = false;
      setTimeout(notify, 0);
    });
    const {data,error} = await client.auth.getSession();
    if (error) throw error;
    user = data.session?.user || null;
  } catch (error) { initError = error; user = null; }
  return !initError;
})();
async function requireClient() {
  await ready;
  if (initError || !client) throw new Error('Account service is unavailable. Please try again later.');
  return client;
}
function currentUser(){ return user ? {id:user.id, email:user.email || '', name:user.user_metadata?.full_name || ''} : null; }
function callbackURL(page){ return new URL(root + page, location.href).href; }
async function login(email,password){
  const sb=await requireClient();
  const {data,error}=await sb.auth.signInWithPassword({email:String(email).trim(),password});
  if(error) throw error;
  user=data.user; notify();
  return currentUser();
}
async function signup({name,email,password}){
  const sb=await requireClient();
  const {data,error}=await sb.auth.signUp({email:String(email).trim(), password, options:{data:{full_name:String(name).trim()},emailRedirectTo:callbackURL('login.html')}});
  if(error) throw error;
  user=data.session?.user || null; notify();
  return {needsConfirmation:!data.session};
}
async function logout(){
  const sb=await requireClient(); const {error}=await sb.auth.signOut(); if(error) throw error;
  user=null; notify();
}
async function requestPasswordReset(email){
  const sb=await requireClient(); const {error}=await sb.auth.resetPasswordForEmail(String(email).trim(),{redirectTo:callbackURL('reset-password.html')}); if(error) throw error;
}
async function getProfile(){
  const sb=await requireClient(); if(!user) throw new Error('Please log in first.');
  const {data,error}=await sb.from('verdura_profiles').select('full_name').eq('id',user.id).maybeSingle();
  if(error) throw error;
  return data;
}
async function saveProfile(name){
  const sb=await requireClient(); if(!user) throw new Error('Please log in first.');
  name=String(name).trim(); if(!name || name.length>120) throw new Error('Enter a name of up to 120 characters.');
  const id=user.id, existing=await getProfile();
  if(!user || user.id!==id) throw new Error('Your session changed. Please log in again.');
  if(existing){
    const {data,error}=await sb.from('verdura_profiles').update({full_name:name}).eq('id',id).select('id').maybeSingle();
    if(error) throw error; if(!data) throw new Error('Profile could not be saved. Please try again.');
  } else {
    const {error}=await sb.from('verdura_profiles').insert({id,full_name:name});
    if(error) throw error;
  }
}
function setMessage(el,msg,isError=false){
  if(!el) return; el.textContent=msg; el.className=isError?'form-error':'ok-msg'; el.style.display='block';
}
function checkoutReturnURL(){
  try {
    const intent=JSON.parse(sessionStorage.getItem('vd_checkout_intent') || 'null');
    if(!intent?.at || Date.now()-intent.at>30*60*1000 || !intent.returnTo) return null;
    const target=new URL(intent.returnTo,location.href);
    return target.origin===location.origin ? target.href : null;
  } catch { return null; }
}
function formHandler(form,handler,errorEl){
  form?.addEventListener('submit',async e=>{e.preventDefault(); const button=form.querySelector('[type=submit]'); if(button) button.disabled=true; if(errorEl) errorEl.style.display='none';
    try{await handler();}catch(error){setMessage(errorEl,error.message||'Something went wrong. Please try again.',true);}finally{if(button) button.disabled=false;}
  });
}
function initLogin(){
  const form=$('#loginForm'); if(!form) return;
  const err=$('#loginErr'), ok=$('#loginOk');
  formHandler(form,async()=>{await login($('#liEmail').value,$('#liPass').value); $('#liPass').value=''; location.href=checkoutReturnURL()||'account.html';},err);
  $('#forgotLink')?.addEventListener('click',e=>{e.preventDefault();$('#resetWrap').style.display='block';$('#rsEmail').value=$('#liEmail').value;$('#rsEmail').focus();});
  formHandler($('#resetForm'),async()=>{await requestPasswordReset($('#rsEmail').value);setMessage(ok,'If that address can receive a reset email, check its inbox for the link.');},err);
  $('#signOutInline')?.addEventListener('click',async e=>{e.preventDefault();try{await logout();location.reload();}catch(error){setMessage(err,error.message,true);}});
}
function initSignup(){
  const form=$('#signupForm'); if(!form) return;
  const err=$('#signupErr'), ok=$('#signupOk');
  formHandler(form,async()=>{
    const result=await signup({name:$('#suName').value,email:$('#suEmail').value,password:$('#suPass').value});
    $('#suPass').value='';
    if(result.needsConfirmation){setMessage(ok,'If this address can be registered, check its inbox for a confirmation link, then log in.');}
    else location.href=checkoutReturnURL()||'account.html';
  },err);
}
async function renderAccount(){
  const rootEl=$('#acctRoot'); if(!rootEl) return;
  const version=++renderVersion;
  if(initError){rootEl.innerHTML='<div class="panel"><h3>Account service unavailable</h3><p>Please try again later.</p></div>';return;}
  if(!user){rootEl.innerHTML='<div class="panel acct-login-panel"><h3>Log in to view your account</h3><p>Access your profile from any device.</p><div class="hero-cta acct-login-actions"><a class="btn" href="login.html">Log in</a><a class="btn ghost" href="signup.html">Sign up</a></div></div>';return;}
  const active=user, initialName=user.user_metadata?.full_name || '';
  let profile=null, loadError=null;
  try { profile=await getProfile(); if (!profile && initialName) { await saveProfile(initialName); profile={full_name:initialName}; } } catch(error){ loadError=error; }
  if(version!==renderVersion || user?.id!==active.id) return;
  const name=profile?.full_name || initialName || '';
  const initials=(name || active.email || 'V').split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||'').join('');
  rootEl.innerHTML=`<section class="panel acct-overview" aria-label="Account overview">
    <div class="acct-person"><div class="acct-avatar" aria-hidden="true">${esc(initials)}</div><div class="acct-person-copy"><span class="acct-overview-label">Logged in as</span><h2>${esc(name||'Your account')}</h2><p>${esc(active.email)}</p></div></div>
    <button class="btn ghost small" id="accountLogout" type="button">Log out</button></section>
    <div class="acct-grid"><section class="acct-column"><div class="acct-section-head"><h2>Subscriptions and orders</h2></div>
      <div class="panel"><h3>Not connected yet</h3><p>Subscription management, billing, deliveries, and order history are not connected in this test. The checkout is a demonstration and does not place an order.</p><a class="btn small ghost" href="shop.html">Browse plans</a></div></section>
    <section class="acct-column"><div class="acct-section-head"><h2>Account settings</h2></div><div class="panel"><h3>Profile</h3>
      <p>Update the name saved with your account.</p><div id="profileMessage" role="status" aria-live="polite"></div>
      <form id="profileForm"><div class="field"><label for="profileName">Full name</label><input id="profileName" value="${esc(name)}" maxlength="120" autocomplete="name" required></div><button class="btn small" type="submit">Save changes</button></form></div></section></div>`;
  const message=$('#profileMessage'); if(loadError) setMessage(message,'Your profile could not be loaded. Please try again later.',true);
  formHandler($('#profileForm'),async()=>{await saveProfile($('#profileName').value);setMessage(message,'Profile saved.');},message);
  $('#accountLogout').addEventListener('click',()=>window.doLogout());
}
function showRecovery(){
  $('#resetPasswordNotice').textContent='Choose a new password for your account.';
  $('#resetPasswordForm').hidden=false;
}
function initRecovery(){
  const form=$('#resetPasswordForm'); if(!form) return;
  const error=$('#resetPasswordError');
  formHandler(form,async()=>{
    if(!inRecovery || !user) throw new Error('Open a valid password reset link from your email first.');
    const password=$('#newPassword').value; if(password!==$('#confirmPassword').value) throw new Error('Passwords do not match.');
    const sb=await requireClient(); const {error: updateError}=await sb.auth.updateUser({password}); if(updateError) throw updateError;
    inRecovery=false; form.hidden=true; $('#newPassword').value=''; $('#confirmPassword').value='';
    $('#resetPasswordNotice').textContent='Your password has been updated. You can now go to your account.';
    $('#resetDone').hidden=false;
  },error);
}
function initSuccess(){
  const cta=$('#accountCta'); if(cta) cta.innerHTML='<a class="btn ghost" href="shop.html">Return to shop</a>';
}
window.VerduraAuth={ready,currentUser,login,signup,logout,requestPasswordReset,getProfile,saveProfile};
document.addEventListener('DOMContentLoaded',()=>{
  initLogin();initSignup();initRecovery();initSuccess();
  ready.then(()=>{notify();window.resumeCheckoutIfReady?.(); if($('#resetPasswordForm') && !inRecovery && initError) $('#resetPasswordNotice').textContent='Account service is unavailable. Please try again later.';});
});
})();
