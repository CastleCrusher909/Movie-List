// Instant-runoff (ranked choice) count.
// Each round: every ballot counts for its highest-ranked movie still in the race.
// A movie with more than half of those ballots wins. Otherwise the last-place movie is knocked out
// and its ballots move to their next choice. Ties for last place are broken by who has more
// rankings overall (a 1st counts most); if still tied, they all go out together, unless that
// would knock out everyone left, in which case it's a tie.
export function countIRV(optionIds, ballots) {
  const n = optionIds.length;
  const points = Object.fromEntries(optionIds.map((id) => [id, 0]));
  ballots.forEach((b) => b.forEach((id, i) => { if (id in points) points[id] += n - i; }));

  let alive = optionIds.slice();
  const rounds = [];
  while (alive.length) {
    const counts = Object.fromEntries(alive.map((id) => [id, 0]));
    let active = 0;
    ballots.forEach((b) => {
      const top = b.find((id) => id in counts);
      if (top) { counts[top] += 1; active += 1; }
    });
    const round = { counts, active, out: [], winner: null, tie: null };
    rounds.push(round);
    if (!active) { round.tie = alive.slice(); break; }

    const best = Math.max(...alive.map((id) => counts[id]));
    const leaders = alive.filter((id) => counts[id] === best);
    if (best * 2 > active || alive.length === 1) { round.winner = leaders[0]; break; }

    // knock out everyone with no votes at once, as long as someone has votes
    let out = alive.filter((id) => counts[id] === 0);
    if (!out.length) {
      const low = Math.min(...alive.map((id) => counts[id]));
      out = alive.filter((id) => counts[id] === low);
      if (out.length > 1) {
        const lowPts = Math.min(...out.map((id) => points[id]));
        out = out.filter((id) => points[id] === lowPts);
      }
    }
    if (out.length === alive.length) { round.tie = alive.slice(); break; }
    round.out = out;
    alive = alive.filter((id) => !out.includes(id));
  }
  const last = rounds[rounds.length - 1] || {};
  return { rounds, winner: last.winner || null, tie: last.tie || null };
}
