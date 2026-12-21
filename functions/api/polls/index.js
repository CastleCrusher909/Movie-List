import { isOwnWrite, json, who } from '../../../src/util.js';
import { cleanOptions, cleanTitle, newId } from '../../../src/polls.js';

const MAX_POLLS = 300;

// Public: every poll, open ones first, newest first.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.title, p.closed_at AS closedAt, p.at, json_array_length(p.options) AS movies,
            (SELECT COUNT(*) FROM poll_votes v WHERE v.poll_id = p.id) AS votes
     FROM polls p ORDER BY (p.closed_at IS NOT NULL), p.at DESC`
  ).all();
  return json({ polls: results });
}

// Anyone with the link: start a poll. The host's device keeps ownerToken to reveal the results or delete it.
export async function onRequestPost({ request, env }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const title = cleanTitle(body?.title);
  if (!title) return json({ error: 'Give the poll a name.' }, 400);
  const { options, error } = cleanOptions(body?.options);
  if (error) return json({ error }, 400);
  const rankCount = Number(body?.rankCount);
  if (!Number.isInteger(rankCount) || rankCount < 1 || rankCount > options.length) return json({ error: 'Pick how many movies everyone ranks.' }, 400);
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM polls').first();
  if ((count?.n || 0) >= MAX_POLLS) return json({ error: 'Too many polls. Delete some old ones first.' }, 400);

  const id = newId();
  const ownerToken = newId(24);
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO polls (id, title, options, owner_token, rank_count, who, at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, title, JSON.stringify(options), ownerToken, rankCount, who(request), now).run();
  return json({ poll: { id, title, options, rankCount, closedAt: null, at: now }, votes: 0, voters: [], voted: false, ownerToken }, 201);
}
