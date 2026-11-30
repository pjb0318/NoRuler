interface Env {
  TURNSTILE_SITE_KEY?: string;
  VITE_TURNSTILE_SITE_KEY?: string;
}

const securityHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
};

/** Only the public widget key is exposed. Secret keys stay in the analysis handler. */
export function onRequestGet({ env }: { env: Env }): Response {
  const siteKey = env.TURNSTILE_SITE_KEY?.trim() || env.VITE_TURNSTILE_SITE_KEY?.trim() || '';
  return Response.json({ turnstileRequired: true, turnstileSiteKey: siteKey }, {
    headers: securityHeaders,
  });
}

export function onRequest({ request, env }: { request: Request; env: Env }): Response {
  if (request.method === 'GET') {
    return onRequestGet({ env });
  }
  return Response.json(
    { error: 'GET 요청만 지원해요.' },
    { status: 405, headers: { ...securityHeaders, Allow: 'GET' } },
  );
}
