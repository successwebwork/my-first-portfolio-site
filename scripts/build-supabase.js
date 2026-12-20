/* Generate public browser configuration. Never place server/secret keys here. */
const fs = require('node:fs');
const esbuild = require('esbuild');
const url = (process.env.VERDURA_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = (process.env.VERDURA_SUPABASE_PUBLISHABLE_KEY || '').trim();
if (!!url !== !!key) throw new Error('Set both VERDURA_SUPABASE_URL and VERDURA_SUPABASE_PUBLISHABLE_KEY, or neither.');
if (url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.username || u.password || u.pathname !== '/' || u.search || u.hash) throw new Error('Supabase URL must be a plain HTTPS project origin.');
  let jwtRole = '';
  if (key.split('.').length === 3) {
    try { jwtRole = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role || ''; }
    catch { throw new Error('Invalid legacy Supabase key format.'); }
  }
  if (key.startsWith('sb_secret_') || jwtRole === 'service_role' || /service_role/i.test(key)) throw new Error('Use the publishable/anon key only, never a secret or service role key.');
}
const json = JSON.stringify({ url, publishableKey: key }).replace(/</g, '\\u003c');
fs.writeFileSync('supabase-config.js', `// Generated at build time; this file contains PUBLIC values only.\nwindow.VERDURA_SUPABASE_CONFIG = ${json};\n`);
esbuild.buildSync({entryPoints:['scripts/supabase-entry.js'], bundle:true, minify:true, format:'iife', platform:'browser', target:['es2020'], outfile:'supabase-sdk.js', legalComments:'inline'});
console.log(url ? 'Supabase test page configured with public project settings.' : 'Supabase test page is unconfigured; set public Netlify environment variables.');
