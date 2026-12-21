// Public: find a movie on TMDB by title, for adding something that isn't on our list to a poll.
// GET /api/search?q=title -> { results: [{ tmdb, title, year, poster, summary }] }
const reply = (data, status = 200, maxAge = 86400) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${maxAge}` },
  });

export async function onRequestGet({ request, env }) {
  const q = (new URL(request.url).searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (q.length < 2) return reply({ results: [] });
  if (!env.TMDB_KEY) return reply({ error: 'Not set up.' }, 503, 0);
  const r = await fetch(`https://api.themoviedb.org/3/search/movie?include_adult=false&language=en-US&page=1&query=${encodeURIComponent(q)}&api_key=${env.TMDB_KEY}`);
  if (!r.ok) return reply({ error: 'Search failed.' }, 502, 0);
  const data = await r.json();
  const results = (data.results || [])
    .slice(0, 8)
    .map((m) => ({
      tmdb: m.id,
      title: m.title,
      year: (m.release_date || '').slice(0, 4),
      poster: m.poster_path || '',
      summary: (m.overview || '').slice(0, 700),
    }));
  return reply({ results });
}
