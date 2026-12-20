import { json } from '../../../src/util.js';

// Public: everyone can read what's been watched and the notes.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT movie_id, watched_on, note FROM entries').all();
  const entries = {};
  for (const r of results) entries[r.movie_id] = { date: r.watched_on, note: r.note };
  return json({ entries });
}
