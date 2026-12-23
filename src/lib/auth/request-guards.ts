const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Returns `next` only when it is a path on this site, otherwise "/".
 *
 * The `next` query parameter on auth links is attacker-controllable, so an
 * URL on another site, "//host", "/\host" or "@host" must never become the redirect
 * target. Email templates may pass a full URL on our own `siteOrigin`; that is reduced
 * to its path.
 */
export function safeRedirectPath(next: string | null | undefined, siteOrigin: string): string {
  if (!next) return '/'
  try {
    const base = new URL(siteOrigin).origin
    if (!next.startsWith('/') && new URL(next).origin !== base) return '/'
    const url = new URL(next, base)
    if (url.origin !== base) return '/'
    const path = url.pathname + url.search + url.hash
    // Dot segments can normalise to a protocol-relative path ("/.//evil.com").
    return path.startsWith('//') ? '/' : path
  } catch {
    return '/'
  }
}

/**
 * True when a browser on another site is trying to change data with the user's
 * cookies (CSRF). Defence in depth on top of the SameSite=Lax session cookie.
 * Non-browser clients send neither header and are left to normal authentication.
 */
export function isCrossSiteMutation(req: Request): boolean {
  if (SAFE_METHODS.has(req.method.toUpperCase())) return false

  const fetchSite = req.headers.get('sec-fetch-site')
  if (fetchSite) return fetchSite !== 'same-origin' && fetchSite !== 'none'

  const origin = req.headers.get('origin')
  if (!origin) return false
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  try {
    return new URL(origin).host !== host
  } catch {
    return true // "null" or malformed
  }
}
