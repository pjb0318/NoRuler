const securityHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
};

/** Returns 404 JSON for unknown /api/* paths instead of falling through to SPA HTML. */
export function onRequest(): Response {
  return Response.json(
    { error: '요청한 API 경로를 찾을 수 없어요.' },
    { status: 404, headers: securityHeaders },
  );
}
