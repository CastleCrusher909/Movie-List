import { isOwnWrite, json, who } from '../../../src/util.js';

const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_NOTE = 2000;
const MERGE_NOTE_MS = 10 * 60 * 1000;   // note edits by the same device within 10 min count as one change
const KEEP_ACTIVITY = 1000;

function validDate(s) {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Anyone with the link: set or clear a movie's watched date and notes. Every change is logged.
export async function onRequestPut({ request, env, params }) {
  if (!isOwnWrite(request)) return json({ error: 'Bad request.' }, 400);

  const id = String(params.id || '');
  if (!ID_RE.test(id)) return json({ error: 'Unknown movie.' }, 400);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const date = body?.date == null || body.date === '' ? null : String(body.date);
  const note = typeof body?.note === 'string' ? body.note.replace(/\r\n/g, '\n') : '';
  const undoOf = Number.isInteger(body?.undoOf) ? body.undoOf : null;
  if (date !== null && !validDate(date)) return json({ error: 'That date doesn’t look right.' }, 400);
  if (note.length > MAX_NOTE) return json({ error: `Notes can be up to ${MAX_NOTE} characters.` }, 400);

  const prev = await env.DB.prepare('SELECT watched_on, note FROM entries WHERE movie_id = ?').bind(id).first();
  const prevDate = prev?.watched_on ?? null;
  const prevNote = prev?.note ?? '';
  const now = new Date().toISOString();
  const empty = date === null && note.trim() === '';
  const entry = empty ? null : { date, note };

  const write = empty
    ? env.DB.prepare('DELETE FROM entries WHERE movie_id = ?').bind(id)
    : env.DB.prepare(
        `INSERT INTO entries (movie_id, watched_on, note, updated_at) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(movie_id) DO UPDATE SET watched_on = ?2, note = ?3, updated_at = ?4`
      ).bind(id, date, note, now);

  // What changed?
  const kind =
    prevDate === null && date !== null ? 'watched' :
    prevDate !== null && date === null ? 'unwatched' :
    prevDate !== date ? 'date' :
    prevNote !== note ? 'note' : null;
  if (!kind) { await write.run(); return json({ entry }); }

  const device = who(request);
  if (kind === 'note' && undoOf === null) {
    // Typing autosaves often: fold it into the last note change if it's the same device, same movie, recent.
    const last = await env.DB.prepare('SELECT id, movie_id, kind, who, at, undo_of FROM activity ORDER BY id DESC LIMIT 1').first();
    if (last && last.movie_id === id && last.kind === 'note' && last.who === device && last.undo_of === null &&
        Date.now() - Date.parse(last.at) < MERGE_NOTE_MS) {
      await env.DB.batch([
        write,
        env.DB.prepare('UPDATE activity SET new_note = ?, at = ? WHERE id = ?').bind(note, now, last.id),
      ]);
      return json({ entry });
    }
  }
  await env.DB.batch([
    write,
    env.DB.prepare(
      `INSERT INTO activity (movie_id, kind, prev_date, new_date, prev_note, new_note, who, at, undo_of)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, kind, prevDate, date, prevNote, note, device, now, undoOf),
    env.DB.prepare(`DELETE FROM activity WHERE id <= (SELECT MAX(id) FROM activity) - ${KEEP_ACTIVITY}`),
  ]);
  return json({ entry });
}
