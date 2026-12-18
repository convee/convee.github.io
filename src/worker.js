// Cloudflare Worker for convee.cn (Convee Studio Official Hub & Product Directory).
// Serves static hub assets from Workers Assets while transparently passing legacy
// GitHub Pages project sub-paths (/daily-content-archive/) through to origin.

const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=15552000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

function withSecurityHeaders(res, cacheControl) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  if (cacheControl) headers.set('cache-control', cacheControl);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Canonical apex redirect (www.convee.cn -> convee.cn)
    if (url.hostname === 'www.convee.cn') {
      url.hostname = 'convee.cn';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // Preserve legacy GitHub Pages project sub-path via origin passthrough
    if (url.pathname === '/daily-content-archive' || url.pathname.startsWith('/daily-content-archive/')) {
      return fetch(request);
    }

    const res = await env.ASSETS.fetch(request);
    const isImmutableAsset = url.pathname.startsWith('/assets/images/') || url.pathname.endsWith('.png') || url.pathname.endsWith('.svg');
    const cache = res.ok
      ? (isImmutableAsset ? 'public, max-age=86400' : 'public, max-age=300, must-revalidate')
      : 'no-store';
    return withSecurityHeaders(res, cache);
  },
};
