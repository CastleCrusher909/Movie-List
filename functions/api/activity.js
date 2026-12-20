import { json } from '../../src/util.js';

// Public: the most recent changes, newest first.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT id, movie_id, kind, prev_date, new_date, prev_note, new_note, who, at, undo_of
     FROM activity ORDER BY id DESC LIMIT 200`
  ).all();
  return json({
    activity: results.map((r) => ({
      id: r.id, movieId: r.movie_id, kind: r.kind,
      prevDate: r.prev_date, newDate: r.new_date, prevNote: r.prev_note, newNote: r.new_note,
      who: r.who, at: r.at, undoOf: r.undo_of,
    })),
  });
}
