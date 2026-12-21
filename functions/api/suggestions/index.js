import { isOwnWrite, json, who } from '../../../src/util.js';

const MAX_TITLE = 120;
const MAX_SUGGESTIONS = 500;
const KEEP_ACTIVITY = 1000;

// Public: every suggestion, newest first.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT id, title, at, tmdb, year, poster FROM suggestions ORDER BY id DESC').all();
  return json({ suggestions: results });
}

// Anyone with the link: suggest a movie by title. Logged in Recent activity.
export async function onRequestPost({ request, env }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const title = typeof body?.title === 'string' ? body.title.replace(/\s+/g, ' ').trim() : '';
  if (!title) return json({ error: 'Type a movie title first.' }, 400);
  if (title.length > MAX_TITLE) return json({ error: `Titles can be up to ${MAX_TITLE} characters.` }, 400);

  // optional TMDB match, when picked from the search
  const tmdb = /^\d{1,9}$/.test(String(body.tmdb || '')) ? Number(body.tmdb) : null;
  const year = /^\d{4}$/.test(String(body.year || '')) ? String(body.year) : null;
  const poster = typeof body.poster === 'string' && /^\/[A-Za-z0-9_-]{5,64}\.(jpg|png)$/.test(body.poster) ? body.poster : null;
  const dup = tmdb
    ? await env.DB.prepare('SELECT id FROM suggestions WHERE tmdb = ? OR (tmdb IS NULL AND lower(title) = lower(?))').bind(tmdb, title).first()
    : await env.DB.prepare('SELECT id FROM suggestions WHERE lower(title) = lower(?)').bind(title).first();
  if (dup) return json({ error: 'That one’s already on the list.' }, 409);
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM suggestions').first();
  if ((count?.n || 0) >= MAX_SUGGESTIONS) return json({ error: 'The suggestion list is full.' }, 400);

  const now = new Date().toISOString();
  const device = who(request);
  const [ins] = await env.DB.batch([
    env.DB.prepare('INSERT INTO suggestions (title, who, at, tmdb, year, poster) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, title, at, tmdb, year, poster').bind(title, device, now, tmdb, year, poster),
    env.DB.prepare(
      `INSERT INTO activity (movie_id, kind, new_note, who, at) VALUES ('suggestion', 'suggested', ?, ?, ?)`
    ).bind(title, device, now),
    env.DB.prepare(`DELETE FROM activity WHERE id <= (SELECT MAX(id) FROM activity) - ${KEEP_ACTIVITY}`),
  ]);
  return json({ suggestion: ins.results[0] }, 201);
}
