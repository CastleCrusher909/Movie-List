// Public: a TMDB poster served from our own site, so the page can draw it into the results video
// (TMDB's image server doesn't allow that directly). GET /api/img?s=w342&p=/abc.jpg
const SIZES = new Set(['w92', 'w185', 'w342', 'w500']);

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const p = url.searchParams.get('p') || '';
  const s = url.searchParams.get('s') || 'w342';
  if (!SIZES.has(s) || !/^\/[A-Za-z0-9_-]{5,64}\.(jpg|png)$/.test(p)) return new Response('Not found', { status: 404 });
  const r = await fetch(`https://image.tmdb.org/t/p/${s}${p}`, { cf: { cacheEverything: true, cacheTtl: 2592000 } });
  if (!r.ok) return new Response('Not found', { status: 404 });
  return new Response(r.body, {
    headers: { 'Content-Type': r.headers.get('Content-Type') || 'image/jpeg', 'Cache-Control': 'public, max-age=2592000' },
  });
}
