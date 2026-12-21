// Shared bits for the poll endpoints.
import { countIRV } from './irv.js';

export const MAX_OPTIONS = 20;
export const MAX_TITLE = 80;
export const MAX_NAME = 30;

const clean = (s, max) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '');

// Turn what the page sent into a safe option list: movies from our list (by id) or other movies (TMDB or typed).
export function cleanOptions(raw) {
  if (!Array.isArray(raw)) return { error: 'Add some movies first.' };
  const out = [];
  const seen = new Set();
  for (const o of raw) {
    if (!o || typeof o !== 'object') continue;
    const title = clean(o.title, 120);
    if (!title) continue;
    const opt = { id: `o${out.length + 1}`, title };
    if (typeof o.movieId === 'string' && /^[a-z0-9-]{1,80}$/.test(o.movieId)) opt.movieId = o.movieId;
    else {
      if (/^\d{1,9}$/.test(String(o.tmdb || ''))) opt.tmdb = Number(o.tmdb);
      if (/^\d{4}$/.test(String(o.year || ''))) opt.year = String(o.year);
      if (typeof o.poster === 'string' && /^\/[A-Za-z0-9_-]{5,64}\.(jpg|png)$/.test(o.poster)) opt.poster = o.poster;
      const summary = clean(o.summary, 700);
      if (summary) opt.summary = summary;
    }
    const key = opt.movieId ? `m:${opt.movieId}` : opt.tmdb ? `t:${opt.tmdb}` : `n:${title.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(opt);
    if (out.length > MAX_OPTIONS) return { error: `A poll can have up to ${MAX_OPTIONS} movies.` };
  }
  if (out.length < 2) return { error: 'Add at least 2 movies.' };
  return { options: out };
}

export const cleanTitle = (s) => clean(s, MAX_TITLE);
export const cleanName = (s) => clean(s, MAX_NAME);

// A random id that's easy to text: 8 letters/digits with no look-alikes.
export function newId(len = 8) {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => abc[b % abc.length]).join('');
}

export async function loadPoll(env, id) {
  const p = await env.DB.prepare('SELECT id, title, options, owner_token, rank_count, closed_at, at FROM polls WHERE id = ?').bind(id).first();
  if (!p) return null;
  return { ...p, options: JSON.parse(p.options) };
}

// What anyone may see. Until the host reveals the results (closed_at), only who has voted, never the ballots or the count.
export async function pollView(env, p, voterKey = '') {
  const { results } = await env.DB.prepare('SELECT name_key, name, ranking, at FROM poll_votes WHERE poll_id = ? ORDER BY at').bind(p.id).all();
  const ids = p.options.map((o) => o.id);
  const view = {
    poll: { id: p.id, title: p.title, options: p.options, rankCount: p.rank_count || null, closedAt: p.closed_at, at: p.at },
    votes: results.length,
    voters: results.map((v) => v.name),
    voted: !!voterKey && results.some((v) => v.name_key === voterKey),
  };
  if (p.closed_at) {
    const ballots = results.map((v) => ({ name: v.name, ranking: JSON.parse(v.ranking).filter((x) => ids.includes(x)) }));
    view.ballots = ballots;
    view.result = countIRV(ids, ballots.map((b) => b.ranking));
  }
  return view;
}
