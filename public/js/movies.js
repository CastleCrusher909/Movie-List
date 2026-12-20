// The movie list. PLACEHOLDER for now — James will replace titles and themes.
// Rules:
//  - Each movie needs a unique, permanent `id` (lowercase letters, numbers, dashes).
//    Saved dates and notes are tied to the id, so don't change an id after you start logging.
//  - `theme` must match a theme id below. Movies appear in this order within their theme.
//  - `sister: true` adds the "Sister's pick" stamp.
window.DIARY = {
  themes: [
    { id: 'heist', name: 'Heist' },
    { id: 'comedy', name: 'Comedy' },
    { id: 'romance', name: 'Romance' },
    { id: 'action', name: 'Action' },
    { id: 'classics', name: 'Classics' },
  ],
  movies: [
    ['The Long Snow', 'heist'], ['Night Train', 'heist', true], ['Paper Lanterns', 'heist'], ['The Vault', 'heist'],
    ["Grandpa's Garden", 'heist'], ['Northern Lights', 'heist'], ['Blackout', 'heist'], ['The Quiet Kitchen', 'heist'],
    ['Deep Water', 'heist'], ['Small Town Winter', 'heist', true],
    ['Signal Lost', 'comedy'], ['Sundays', 'comedy'], ['The Chase', 'comedy'], ['Fireside', 'comedy'], ['Last Call', 'comedy'],
    ['Iron Coast', 'comedy'], ['Starlight', 'comedy'], ['The Big Game', 'comedy'], ['Echoes', 'comedy'], ['Rooftops', 'comedy'],
    ['Harbor Lights', 'romance'], ['The Last Summer', 'romance'], ['Wildfire', 'romance'], ['Snow Day', 'romance'],
    ['Moonrise', 'romance', true], ['The Heist Club', 'romance'], ['Dust & Gold', 'romance'], ['Kitchen Table', 'romance'],
    ['Far From Home', 'romance'], ['The Ferryman', 'romance'],
    ['Static', 'action'], ['Lighthouse', 'action'], ['The Great Escape Room', 'action'], ['Second Chances', 'action'],
    ['Lucky Penny', 'action'], ['After Midnight', 'action'], ['Ghost Town', 'action'], ['Sugar Rush', 'action', true],
    ['Two Tickets', 'action'], ['Open Road', 'action'],
    ['The Inventor', 'classics'], ['Thunder Bay', 'classics'], ['Blue Hour', 'classics'], ['Old Friends', 'classics'],
    ['The Recital', 'classics'], ['Overtime', 'classics'], ['Paper Planes', 'classics'], ['Homecoming', 'classics'],
    ['The Final Reel', 'classics'], ['Encore', 'classics'],
  ].map(([title, theme, sister], i) => ({
    id: `m${String(i + 1).padStart(2, '0')}`,
    title,
    theme,
    sister: Boolean(sister),
    meta: 'YEAR · RUNTIME · RATING', // filled from TMDB later
    poster: null,                     // poster image URL later; null = placeholder art
    trailer: null,                    // trailer URL later
  })),
};
