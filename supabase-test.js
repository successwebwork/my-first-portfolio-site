/* Isolated, opt-in authentication test. It shares the test authentication session with the main account flow; it does not create orders. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const status = (text) => { $('sb-status').textContent = text; };
  const config = window.VERDURA_SUPABASE_CONFIG || {};
  if (!config.url || !config.publishableKey || typeof window.createVerduraSupabaseClient !== 'function') {
    status('Not configured. Set both public Supabase build variables in Netlify and redeploy. See SUPABASE-SETUP.md.');
    return;
  }
  const supabase = window.createVerduraSupabaseClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'verdura-supabase-test-auth' }
  });
  const callback = new URL('supabase-test.html', window.location.href).href;
  let currentUser = null;
  let recovering = false;
  const display = (id, show) => { $(id).hidden = !show; };
  function showLoggedOut(message) {
    currentUser = null;
    display('sb-auth', true); display('sb-profile', false); display('sb-recovery', false);
    status(message || 'Not logged in. Sign up or log in with a test account.');
  }
  async function loadProfile(user) {
    const { data, error } = await supabase.from('verdura_profiles').select('full_name').eq('id', user.id).maybeSingle();
    if (error) throw error;
    if (currentUser?.id === user.id) $('sb-name').value = data?.full_name || '';
  }
  async function renderSession(session) {
    if (recovering) { display('sb-auth', false); display('sb-profile', false); display('sb-recovery', true); return; }
    const user = session?.user;
    if (!user) { showLoggedOut(); return; }
    currentUser = user;
    display('sb-auth', false); display('sb-profile', true); display('sb-recovery', false);
    $('sb-email').textContent = `Logged in as ${user.email || 'test user'}`;
    status('Account connected. Loading your profile…');
    try { await loadProfile(user); status('Account connected. You can save your test profile below.'); }
    catch (error) { status('Account connected, but the profile could not be loaded. Check that the profile SQL was applied and its policies are enabled. ' + error.message); }
  }
  function bindForm(id, handler) {
    $(id).addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = event.currentTarget.querySelector('button[type="submit"]');
      button.disabled = true;
      try { await handler(); }
      catch (error) { status(error?.message || 'Something went wrong. Please try again.'); }
      finally { button.disabled = false; }
    });
  }
  bindForm('sb-signup', async () => {
    const email = $('sb-signup-email').value.trim();
    const { data, error } = await supabase.auth.signUp({ email, password: $('sb-signup-pass').value, options: { emailRedirectTo: callback } });
    if (error) throw error;
    $('sb-signup-pass').value = '';
    if (data.session) { await renderSession(data.session); }
    else status('If this email can be registered, check its inbox for a confirmation link, then return here and log in.');
  });
  bindForm('sb-login', async () => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: $('sb-login-email').value.trim(), password: $('sb-login-pass').value });
    if (error) throw error;
    $('sb-login-pass').value = '';
    await renderSession(data.session);
  });
  bindForm('sb-reset-request', async () => {
    const { error } = await supabase.auth.resetPasswordForEmail($('sb-reset-email').value.trim(), { redirectTo: callback });
    if (error) throw error;
    status('If the address can receive a reset email, check its inbox for the link.');
  });
  bindForm('sb-update-password', async () => {
    const { error } = await supabase.auth.updateUser({ password: $('sb-new-pass').value });
    if (error) throw error;
    $('sb-new-pass').value = ''; recovering = false;
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    await renderSession(data.session);
    status('Password updated.');
  });
  bindForm('sb-profile-form', async () => {
    if (!currentUser) throw new Error('Please log in first.');
    const userId = currentUser.id;
    const { data, error: lookupError } = await supabase.from('verdura_profiles').select('id').eq('id', userId).maybeSingle();
    if (lookupError) throw lookupError;
    const name = $('sb-name').value.trim();
    const operation = data
      ? supabase.from('verdura_profiles').update({ full_name: name }).eq('id', userId)
      : supabase.from('verdura_profiles').insert({ id: userId, full_name: name });
    const { error } = await operation;
    if (error) throw error;
    status('Test profile saved.');
  });
  $('sb-logout').addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();
    if (error) { status(error.message); return; }
    showLoggedOut('Logged out.');
  });
  supabase.auth.onAuthStateChange((event, session) => {
    // Keep the auth callback synchronous; the SDK lock must be released before further calls.
    if (event === 'PASSWORD_RECOVERY') {
      recovering = true; currentUser = session?.user || null;
      display('sb-auth', false); display('sb-profile', false); display('sb-recovery', true);
      status('Enter a new password.');
    } else if (event === 'SIGNED_OUT') { recovering = false; showLoggedOut(); }
  });
  (async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      await renderSession(data.session);
    } catch (error) { showLoggedOut('Could not initialize Supabase: ' + error.message); }
  })();
})();
