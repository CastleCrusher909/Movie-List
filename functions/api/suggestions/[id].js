import { isOwnWrite, json, who } from '../../../src/util.js';

// Anyone with the link: remove a suggestion (e.g. once it's been added to the diary). Logged in Recent activity.
export async function onRequestDelete({ request, env, params }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return json({ error: 'Unknown suggestion.' }, 400);
  const row = await env.DB.prepare('SELECT title FROM suggestions WHERE id = ?').bind(id).first();
  if (!row) return json({ ok: true });
  await env.DB.batch([
    env.DB.prepare('DELETE FROM suggestions WHERE id = ?').bind(id),
    env.DB.prepare(
      `INSERT INTO activity (movie_id, kind, prev_note, who, at) VALUES ('suggestion', 'unsuggested', ?, ?, ?)`
    ).bind(row.title, who(request), new Date().toISOString()),
  ]);
  return json({ ok: true });
}
