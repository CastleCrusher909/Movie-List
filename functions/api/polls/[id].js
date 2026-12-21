import { isOwnWrite, json, who } from '../../../src/util.js';
import { cleanName, loadPoll, pollView } from '../../../src/polls.js';

const badId = (id) => !/^[a-z0-9]{8}$/.test(id);
const isOwner = (request, p) => (request.headers.get('X-Owner') || '') === p.owner_token;
// each device keeps a random key, so it can vote once per poll
const voterOf = (v) => (typeof v === 'string' && /^[a-z0-9]{16,40}$/.test(v) ? v : '');

// Public: the poll and who has voted. Ballots and the count only once the host has revealed them.
export async function onRequestGet({ request, env, params }) {
  const id = String(params.id || '');
  if (badId(id)) return json({ error: 'No such poll.' }, 404);
  const p = await loadPoll(env, id);
  if (!p) return json({ error: 'No such poll.' }, 404);
  return json(await pollView(env, p, voterOf(request.headers.get('X-Voter'))));
}

// Vote once: { voter, name?, ranking: [optionId, ...] }. No changing it afterwards.
export async function onRequestPost({ request, env, params }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  const p = await loadPoll(env, String(params.id || ''));
  if (!p) return json({ error: 'No such poll.' }, 404);
  if (p.closed_at) return json({ error: 'Voting has ended for this poll.' }, 409);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const voter = voterOf(body?.voter);
  if (!voter) return json({ error: 'Bad request.' }, 400);
  const name = cleanName(body?.name);
  const ids = new Set(p.options.map((o) => o.id));
  const ranking = Array.isArray(body?.ranking) ? body.ranking.filter((x) => ids.has(x)) : [];
  if (new Set(ranking).size !== ranking.length) return json({ error: 'Bad request.' }, 400);
  const need = p.rank_count || 0;
  if (need ? ranking.length !== need : !ranking.length) return json({ error: need ? `Rank exactly ${need} ${need === 1 ? 'movie' : 'movies'}.` : 'Pick at least one movie.' }, 400);

  const { results } = await env.DB.prepare('SELECT name_key, name FROM poll_votes WHERE poll_id = ?').bind(p.id).all();
  if (results.some((v) => v.name_key === voter)) return json({ error: 'You already voted in this poll.' }, 409);
  if (name && results.some((v) => v.name.toLowerCase() === name.toLowerCase())) return json({ error: `Someone named ${name} already voted. Use a different name, or leave it blank.` }, 409);
  await env.DB.prepare('INSERT INTO poll_votes (poll_id, name_key, name, ranking, who, at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(p.id, voter, name, JSON.stringify(ranking), who(request), new Date().toISOString()).run();
  return json(await pollView(env, p, voter));
}

// Host only: { reveal: true } ends voting and shows everyone the results. It can't be undone.
export async function onRequestPatch({ request, env, params }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  const p = await loadPoll(env, String(params.id || ''));
  if (!p) return json({ error: 'No such poll.' }, 404);
  if (!isOwner(request, p)) return json({ error: 'Only the host can do that.' }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  if (body?.reveal && !p.closed_at) {
    p.closed_at = new Date().toISOString();
    await env.DB.prepare('UPDATE polls SET closed_at = ? WHERE id = ?').bind(p.closed_at, p.id).run();
  }
  return json(await pollView(env, p, voterOf(request.headers.get('X-Voter'))));
}

// Host only: delete the poll and its votes.
export async function onRequestDelete({ request, env, params }) {
  if (request.headers.get('X-Diary') !== '1') return json({ error: 'Bad request.' }, 400);
  const p = await loadPoll(env, String(params.id || ''));
  if (!p) return json({ error: 'No such poll.' }, 404);
  if (!isOwner(request, p)) return json({ error: 'Only the host can do that.' }, 403);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM poll_votes WHERE poll_id = ?').bind(p.id),
    env.DB.prepare('DELETE FROM polls WHERE id = ?').bind(p.id),
  ]);
  return json({ ok: true });
}
