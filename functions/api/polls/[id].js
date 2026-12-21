import { isOwnWrite, json, who } from '../../../src/util.js';
import { cleanName, loadPoll, pollView } from '../../../src/polls.js';

const badId = (id) => !/^[a-z0-9]{8}$/.test(id);
const isOwner = (request, p) => (request.headers.get('X-Owner') || '') === p.owner_token;

// Public: the poll, every ballot, and the ranked-choice count so far.
export async function onRequestGet({ env, params }) {
  const id = String(params.id || '');
  if (badId(id)) return json({ error: 'No such poll.' }, 404);
  const p = await loadPoll(env, id);
  if (!p) return json({ error: 'No such poll.' }, 404);
  return json(await pollView(env, p));
}

// Vote (or change your vote): { name, ranking: [optionId, ...] }. Same name replaces that person's ballot.
export async function onRequestPost({ request, env, params }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  const p = await loadPoll(env, String(params.id || ''));
  if (!p) return json({ error: 'No such poll.' }, 404);
  if (p.closed_at) return json({ error: 'This poll is closed.' }, 409);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const name = cleanName(body?.name);
  if (!name) return json({ error: 'Type your name first.' }, 400);
  const ids = new Set(p.options.map((o) => o.id));
  const ranking = Array.isArray(body?.ranking) ? body.ranking.filter((x) => ids.has(x)) : [];
  if (!ranking.length || new Set(ranking).size !== ranking.length) return json({ error: 'Pick at least one movie.' }, 400);
  await env.DB.prepare(
    `INSERT INTO poll_votes (poll_id, name_key, name, ranking, who, at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (poll_id, name_key) DO UPDATE SET name = excluded.name, ranking = excluded.ranking, who = excluded.who, at = excluded.at`
  ).bind(p.id, name.toLowerCase(), name, JSON.stringify(ranking), who(request), new Date().toISOString()).run();
  return json(await pollView(env, p));
}

// Creator only: { closed: true|false } closes or reopens voting.
export async function onRequestPatch({ request, env, params }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  const p = await loadPoll(env, String(params.id || ''));
  if (!p) return json({ error: 'No such poll.' }, 404);
  if (!isOwner(request, p)) return json({ error: 'Only the person who started this poll can do that.' }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  p.closed_at = body?.closed ? new Date().toISOString() : null;
  await env.DB.prepare('UPDATE polls SET closed_at = ? WHERE id = ?').bind(p.closed_at, p.id).run();
  return json(await pollView(env, p));
}

// Creator only: delete the poll and its votes.
export async function onRequestDelete({ request, env, params }) {
  if (request.headers.get('X-Diary') !== '1') return json({ error: 'Bad request.' }, 400);
  const p = await loadPoll(env, String(params.id || ''));
  if (!p) return json({ error: 'No such poll.' }, 404);
  if (!isOwner(request, p)) return json({ error: 'Only the person who started this poll can do that.' }, 403);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM poll_votes WHERE poll_id = ?').bind(p.id),
    env.DB.prepare('DELETE FROM polls WHERE id = ?').bind(p.id),
  ]);
  return json({ ok: true });
}
