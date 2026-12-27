// The hosted browser build is enabled only at its explicitly configured HTTPS origin.
export function trustedWebOrigin(): string | null {
  if (typeof window === 'undefined' || process.env.EXPO_PUBLIC_LOVAS_DEV_PROXY === '1' || process.env.EXPO_PUBLIC_LOVAS_GOOGLE_AUTH !== '1') return null;
  const configured = process.env.EXPO_PUBLIC_LOVAS_WEB_ORIGIN;
  if (!configured) return null;
  try { const target = new URL(configured); return target.protocol === 'https:' && target.origin === configured && window.location.origin === configured ? configured : null; }
  catch { return null; }
}
