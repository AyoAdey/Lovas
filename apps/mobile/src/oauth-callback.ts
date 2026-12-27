export const GOOGLE_REDIRECT = 'lovas://auth/callback';
// Accept only a PKCE code returned to the exact native callback. Never log URLs or tokens.
export function readGoogleCode(raw: string): string {
  const result = new URL(raw);
  if (result.protocol !== 'lovas:' || result.hostname !== 'auth' || result.pathname !== '/callback' || result.port || result.username || result.password || result.hash) throw new Error('Unexpected sign-in response. Please try again.');
  const codes = result.searchParams.getAll('code');
  if (result.searchParams.has('error') || codes.length !== 1 || !codes[0]) throw new Error('Google sign-in did not complete. Please try again.');
  return codes[0];
}

// Require the exact configured browser callback; accept only one short-lived PKCE code.
export function readWebGoogleCode(raw: string, origin: string): string {
  const result = new URL(raw);
  if (result.protocol !== 'https:' || result.origin !== origin || result.pathname !== '/auth/callback' || result.username || result.password || result.hash) throw new Error('Unexpected sign-in response. Please try again.');
  const codes = result.searchParams.getAll('code');
  if (codes.length !== 1 || !codes[0] || [...result.searchParams.keys()].some(k => k !== 'code')) throw new Error('Google sign-in did not complete. Please try again.');
  return codes[0];
}
