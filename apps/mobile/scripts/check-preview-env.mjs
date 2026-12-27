// EAS pre-install hook; prevent shipping a preview without its isolated backend or with privileged credentials.
if (process.env.EAS_BUILD_PROFILE === 'preview') {
  const u = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
  let publicKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  if (!publicKey) try { publicKey = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon'; } catch {}
  let hostedUrl = false;
  try { const url = new URL(u); hostedUrl = url.protocol === 'https:' && /^[a-z0-9]+[.]supabase[.]co$/.test(url.hostname) && url.pathname === '/' && !url.port && !url.username && !url.password && !url.search && !url.hash; } catch {}
  if (!hostedUrl || !publicKey || process.env.EXPO_PUBLIC_LOVAS_GOOGLE_AUTH !== '1' || process.env.EXPO_PUBLIC_LOVAS_DEV_PROXY === '1') {
    console.error('Preview requires an isolated hosted Supabase URL, public key, Google auth and no development proxy.'); process.exit(1);
  }
  console.log('Preview environment checks passed.');
}
