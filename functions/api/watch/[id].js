// Public: where a movie is streaming / for rent in the US right now, from TMDB (data by JustWatch).
// GET /api/watch/:tmdbId -> { link, stream: [{name, logo}], rent: [...], buy: [...] }
// Answers are cached at Cloudflare for 12 hours, so TMDB is asked at most twice a day per movie.
const TTL = 12 * 60 * 60;
const REGION = 'US';

const reply = (data, status = 200, maxAge = TTL) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${maxAge}` },
  });

export async function onRequestGet({ request, env, params, waitUntil }) {
  const id = String(params.id || '');
  if (!/^\d{1,9}$/.test(id)) return reply({ error: 'Unknown movie.' }, 400, 0);
  if (!env.TMDB_KEY) return reply({ error: 'Not set up.' }, 503, 0);

  const cache = caches.default;
  const key = new Request(new URL(`/api/watch/v2/${id}`, request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;

  const r = await fetch(`https://api.themoviedb.org/3/movie/${id}/watch/providers?api_key=${env.TMDB_KEY}`);
  if (!r.ok) return reply({ error: 'Lookup failed.' }, 502, 0);
  const data = await r.json();
  const us = (data.results && data.results[REGION]) || {};
  // One entry per service: drop add-on "channels" (e.g. "Paramount+ Amazon Channel") and fold plan variants
  // ("Netflix Standard with Ads", "Paramount Plus Essential") into the main service.
  const brand = (n) => n.replace(/\s+(Standard with Ads|Basic with Ads|with Ads|Premium|Essential|Basic)$/i, '').replace(/\s*Plus$/i, '+').replace(/\s+/g, ' ').trim();
  const pick = (list) => {
    const seen = new Set();
    return (list || [])
      .filter((p) => !/channel/i.test(p.provider_name))
      .sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99))
      .map((p) => ({ name: brand(p.provider_name), logo: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null }))
      .filter((p) => { const k = p.name.toLowerCase().replace(/[^a-z0-9]/g, ''); if (seen.has(k)) return false; seen.add(k); return true; })
      .slice(0, 4);
  };
  const res = reply({ link: us.link || null, stream: pick(us.flatrate), rent: pick(us.rent), buy: pick(us.buy) });
  waitUntil(cache.put(key, res.clone()));
  return res;
}
