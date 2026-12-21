(() => {
  'use strict';

  const { themes, movies } = window.DIARY;
  const book = document.getElementById('book');
  const scene = document.getElementById('scene');

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (iso) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const hue = (i) => [[28, 350], [215, 265], [345, 30], [140, 190], [40, 355], [265, 320], [190, 160], [220, 15], [330, 280], [18, 62]][i % 10];
  const placeholderArt = (i) => {
    const [a, b] = hue(i);
    return `radial-gradient(circle at ${30 + (i * 9) % 40}% ${28 + (i * 13) % 30}%, hsla(${a},70%,62%,.95), transparent 45%),radial-gradient(circle at 70% 85%, hsla(${b},65%,45%,.9), transparent 55%),linear-gradient(${140 + i * 20}deg, hsl(${a},45%,20%), hsl(${b},50%,10%))`;
  };

  const camera = (cls = '') => `<svg class="${cls}" viewBox="6 3 115 89" aria-hidden="true">
    <defs><linearGradient id="gold${cls}" x1="0" x2="1"><stop offset="0" stop-color="#fbe7a6"/><stop offset=".45" stop-color="#e7c06e"/><stop offset="1" stop-color="#b98a3a"/></linearGradient>
    <mask id="m${cls}"><rect width="124" height="96" fill="#fff"/>
      <circle cx="27" cy="22" r="6" fill="#000"/><circle cx="63" cy="22" r="6" fill="#000"/>
      <rect x="16" y="50" width="56" height="3.2" rx="1.6" fill="#000"/>
      <rect x="12" y="62" width="9" height="2.6" rx="1.3" fill="#000"/><rect x="12" y="68" width="9" height="2.6" rx="1.3" fill="#000"/>
    </mask></defs>
    <g fill="${cls === 'camera-ink' ? 'currentColor' : `url(#gold${cls})`}" mask="url(#m${cls})">
      <circle cx="27" cy="22" r="19"/><circle cx="63" cy="22" r="19"/>
      <polygon points="39,42 45,33 51,42"/>
      <rect x="6" y="42" width="78" height="40" rx="6"/>
      <rect x="34" y="70" width="22" height="22" rx="3"/>
      <rect x="88" y="52" width="7" height="22" rx="2"/>
      <path d="M100 54 L118 46 Q121 45 121 48 L121 78 Q121 81 118 80 L100 72 Q98 71 98 69 L98 57 Q98 55 100 54Z"/>
    </g></svg>`;

  /* ---------- data ---------- */
  // the book follows the order of movies.js; the theme is only a label
  const ordered = movies.slice();
  ordered.forEach((m, i) => { m.no = i + 1; m.idx = i; });
  const themeName = Object.fromEntries(themes.map((t) => [t.id, t.name]));
  const state = { entries: {}, activity: [] };

  /* ---------- pages (even index = right/front, odd = left/back) ---------- */
  const pages = [];               // functions (pageIndex) => html
  const pageOfMovie = {};
  const add = (fn) => { pages.push(fn); return pages.length - 1; };
  const side = (p) => (p % 2 === 0 ? 'front' : 'back');
  const curl = (p) => (p % 2 === 0 ? '<div class="curl"></div>' : '');
  let firstNumbered = Infinity;
  const folio = (p) => (p >= firstNumbered ? p - firstNumbered + 1 : '');

  add(() => `<div class="face front cover"><div class="frame"></div><div class="elastic"></div>
    <div><div class="kicker foil">EST. CHRISTMAS 2026</div><h1 class="foil">The Family<br>Movie Diary</h1>${camera('camera')}</div></div>`);
  add(() => `<div class="face back endpaper"><div class="bookplate"><div class="hand" style="font-size:2.4em">Merry Christmas!</div></div></div>`);

  const filler = (p) => `<div class="face ${side(p)} page filler">${camera('camera-ink')}</div>`;
  // Merry Christmas | Contents, then the movie spreads. Contents takes an odd number of pages
  // (1, 3, ...) so the first movie's poster page still lands on a left-hand page.
  const PER_TOC = 26;
  let tocPages = Math.ceil(ordered.length / PER_TOC);
  if (tocPages % 2 === 0) tocPages += 1;
  const perPage = Math.ceil(ordered.length / tocPages);
  const tocLi = (m, done = false) => `<li data-movie="${esc(m.id)}"${done ? ' class="done"' : ''}><span class="n">${pad(m.no)}</span><span class="t">${esc(m.title)}</span><span class="box"></span></li>`;
  // search + filters live only on the first Contents page (never on the movie pages)
  const tocBar = () => `<div class="fbar toc-bar" data-scope="toc">
      <input type="search" placeholder="Search titles" aria-label="Search the contents" autocomplete="off">
      <div class="seg"><button data-status="all" class="on">All</button><button data-status="todo">To watch</button><button data-status="done">Watched</button></div>
      <div class="selwrap"><select class="themeSel" aria-label="Filter the contents by theme"><option value="all">All themes</option></select></div>
    </div>`;
  for (let k = 0; k < tocPages; k++) {
    add((p) => `<div class="face ${side(p)} page tocpage"><h2 class="sec">Contents${k ? ' <em>cont.</em>' : ''}</h2>${k ? '' : tocBar()}<ul class="toc">${ordered.slice(k * perPage, (k + 1) * perPage).map((m) => tocLi(m)).join('')}</ul><div class="folio">${k + 1} of ${tocPages}</div>${curl(p)}</div>`);
  }

  /* where to watch (US), looked up live via /api/watch and filled in as answers arrive */
  const watchInfo = {};   // tmdb id -> { link, stream, rent, buy }
  function watchHtml(tid) {
    const w = watchInfo[tid];
    if (!w) return '';
    const [label, list] = w.stream.length ? ['STREAM', w.stream] : w.rent.length ? ['RENT', w.rent] : w.buy.length ? ['BUY', w.buy] : ['', []];
    if (!list.length) return '';
    const href = w.link ? encodeURI(w.link) : '';
    const logos = list.slice(0, 3).map((p) => (p.logo
      ? `<img src="${encodeURI(p.logo)}" alt="${esc(p.name)}" title="${esc(p.name)}" loading="lazy">`
      : `<span class="wname">${esc(p.name)}</span>`)).join('');
    return `<a class="wlink" ${href ? `href="${href}" target="_blank" rel="noopener"` : ''} title="${esc(list.map((p) => p.name).join(', '))}"><span class="wk type">${label}</span>${logos}</a>`;
  }
  const fillWatch = (tid) => document.querySelectorAll(`.watch[data-watch="${tid}"]`).forEach((el) => { el.innerHTML = watchHtml(tid); });
  async function loadWatch(list) {
    const queue = list.filter((m) => m.tmdb && !(m.tmdb in watchInfo));
    const worker = async () => {
      while (queue.length) {
        const m = queue.shift();
        try {
          const r = await fetch(`/api/watch/${m.tmdb}`);
          if (r.ok) { watchInfo[m.tmdb] = await r.json(); fillWatch(m.tmdb); }
        } catch { /* offline: leave it blank */ }
      }
    };
    await Promise.all([...Array(4)].map(worker));
  }

  const credits = (m) => `${m.director ? `<div class="cr"><span class="k">DIRECTED BY</span>${esc(m.director)}</div>` : ''}${m.cast && m.cast.length ? `<div class="cr"><span class="k">STARRING</span>${m.cast.map(esc).join(', ')}</div>` : ''}`;
  const movieLeft = (m) => (p) => `<div class="face ${side(p)} page mpage">
      <div class="chap"><span>NO. ${pad(m.no)}</span><span>${esc(themeName[m.theme] || '').toUpperCase()}</span></div>
      <div class="mtop">
        <div class="poster-lg"><div class="art" style="background:${m.poster ? `center/cover url('${encodeURI(m.poster)}')` : placeholderArt(m.idx)}"></div>${m.poster ? '' : `<div class="pt">${esc(m.title)}</div>`}<span class="tape a"></span><span class="tape b"></span></div>
        <div class="minfo">
          <div><div class="mtitle${m.title.length > 20 ? ' long' : ''}">${esc(m.title)}</div>
          <div class="mmeta type">${esc(m.meta || '')}</div></div>
          ${credits(m)}
          <div class="mact">${m.trailer ? `<a class="trailer type" href="${encodeURI(m.trailer)}" target="_blank" rel="noopener">▶ TRAILER</a>` : '<button class="trailer type" disabled>▶ TRAILER</button>'}
          <div class="watch" data-watch="${esc(String(m.tmdb || ''))}">${watchHtml(m.tmdb)}</div></div>
        </div>
      </div>
      ${m.summary ? `<p class="summary">${esc(m.summary)}</p>` : ''}
      <div class="folio">${folio(p)}</div></div>`;
  const movieRight = (m) => (p) => `<div class="face ${side(p)} page lined"><div class="entry" data-id="${esc(m.id)}"></div><div class="folio">${folio(p)}</div>${curl(p)}</div>`;

  // every movie is one spread: poster on the left page, diary entry on the right (theme stays on the page label)
  firstNumbered = pages.length;
  ordered.forEach((m) => { pageOfMovie[m.id] = add(movieLeft(m)); add(movieRight(m)); });
  if (pages.length % 2 === 0) add(filler);
  add(() => `<div class="face back backcover">THE END<div class="credit">Movie data &amp; posters from TMDB. Streaming info from JustWatch. This site uses the TMDB API but is not endorsed or certified by TMDB.</div></div>`);

  /* ---------- build leaves ---------- */
  const els = [];
  for (let k = 0; k * 2 < pages.length; k++) {
    const l = document.createElement('div');
    l.className = 'leaf';
    l.innerHTML = pages[2 * k](2 * k) + (pages[2 * k + 1] ? pages[2 * k + 1](2 * k + 1) : '');
    l.querySelectorAll('.face').forEach((fc) => { const s = document.createElement('div'); s.className = 'shade'; fc.appendChild(s); });
    book.appendChild(l);
    els.push(l);
  }
  const N = els.length;

  /* ---------- entries (watched date + notes) — anyone with the link can edit ---------- */
  const entryOf = (id) => state.entries[id] || { date: null, note: '' };
  const titleOf = Object.fromEntries(ordered.map((m) => [m.id, m.title]));

  // The right-hand diary page can be on screen in two places (the book, and the pop-forward view),
  // so every copy of a movie's entry is updated together.
  const hostsOf = (id) => document.querySelectorAll(`.entry[data-id="${CSS.escape(id)}"]`);
  function renderEntry(id) {
    hostsOf(id).forEach((host) => fillEntry(host, id));
    const li = book.querySelector(`li[data-movie="${CSS.escape(id)}"]`);
    if (li) li.classList.toggle('done', Boolean(entryOf(id).date));
  }
  function fillEntry(host, id) {
    const e = entryOf(id);
    host.innerHTML = `<div class="margin-rule"></div>
      <div class="log${e.date ? '' : ' empty'}">
        <div class="row"><span class="lab">DATE WATCHED</span>
          <button class="val date-pick" title="Pick the date">${e.date ? esc(fmtDate(e.date)) : '_ _ _ _ _ _ _ _'}</button>
          <input type="date" class="date-in" aria-label="Date watched" tabindex="-1"></div>
        <div class="notes"><textarea class="note" maxlength="2000" placeholder="Add notes…" aria-label="Notes"></textarea></div>
      </div>
      ${e.date ? '<div class="stamp big">WATCHED</div>' : ''}
      <div class="admin-bar">${e.date ? '<button class="unmark">Unmark</button>' : '<button class="mark fill">Watched today?</button>'}<span class="status"></span></div>`;
    host.querySelector('.date-in').value = e.date || '';
    host.querySelector('textarea.note').value = e.note || '';
  }
  const renderAll = () => ordered.forEach((m) => renderEntry(m.id));

  const setStatus = (id, text, err = false) => {
    hostsOf(id).forEach((h) => { const s = h.querySelector('.status'); if (s) { s.textContent = text; s.classList.toggle('err', err); } });
  };

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      ...opts,
      headers: { 'Content-Type': 'application/json', 'X-Diary': '1', ...(opts.headers || {}) },
    });
    let data = {};
    try { data = await res.json(); } catch { /* non-JSON */ }
    return { ok: res.ok, status: res.status, data };
  }

  async function save(id, patch, { rerender = true, undoOf = null } = {}) {
    const prev = entryOf(id);
    const next = { ...prev, ...patch };
    state.entries[id] = next;
    if (rerender) renderEntry(id);
    patchMovie(id);
    setStatus(id, 'Saving…');
    try {
      const r = await api(`/api/entries/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ ...next, undoOf }) });
      if (!r.ok) throw new Error(r.data.error || 'Couldn’t save.');
      if (r.data.entry === null) delete state.entries[id];
      setStatus(id, 'Saved ✓');
      activityStale = true;
      return true;
    } catch (err) {
      state.entries[id] = prev;
      if (rerender) renderEntry(id);
      patchMovie(id);
      setStatus(id, err.message || 'Couldn’t save. Try again.', true);
      return false;
    }
  }

  const noteTimers = {};
  const currentNote = (id) => {
    const t = document.querySelector(`.entry[data-id="${CSS.escape(id)}"] textarea.note`);
    return t ? t.value : entryOf(id).note;
  };
  // editing works the same in the book and in the pop-forward view
  const entryRoots = [book, document.getElementById('peekSpread')];
  entryRoots.forEach((root) => root.addEventListener('change', (e) => {
    const input = e.target.closest('.date-in');
    if (!input) return;
    const id = input.closest('.entry').dataset.id;
    save(id, { date: input.value || null, note: currentNote(id) });
  }));
  entryRoots.forEach((root) => root.addEventListener('input', (e) => {
    const t = e.target.closest('textarea.note');
    if (!t) return;
    const id = t.closest('.entry').dataset.id;
    hostsOf(id).forEach((h) => { const o = h.querySelector('textarea.note'); if (o && o !== t) o.value = t.value; });
    setStatus(id, 'Typing…');
    clearTimeout(noteTimers[id]);
    noteTimers[id] = setTimeout(() => save(id, { note: t.value }, { rerender: false }), 900);
  }));
  entryRoots.forEach((root) => root.addEventListener('focusout', (e) => {
    const t = e.target.closest('textarea.note');
    if (!t) return;
    const id = t.closest('.entry').dataset.id;
    if (t.value !== entryOf(id).note) { clearTimeout(noteTimers[id]); save(id, { note: t.value }, { rerender: false }); }
  }));
  // date picker + watched buttons inside the pop-forward view (the book handles its own clicks)
  document.getElementById('peekSpread').addEventListener('click', (e) => {
    const dp = e.target.closest('.date-pick');
    if (dp) { const input = dp.parentElement.querySelector('.date-in'); try { input.showPicker(); } catch { input.focus(); input.click(); } return; }
    const mk = e.target.closest('.mark, .unmark');
    if (mk) { const id = mk.closest('.entry').dataset.id; save(id, { date: mk.classList.contains('mark') ? todayISO() : null, note: currentNote(id) }); }
  });

  /* ---------- recent activity ---------- */
  const modal = document.getElementById('activityModal');
  const list = document.getElementById('activityList');
  let activityStale = true;

  const ago = (iso) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
    return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const isSug = (a) => a.kind === 'suggested' || a.kind === 'unsuggested';
  function describe(a) {
    if (a.kind === 'suggested') return `Suggested <b>${esc(a.newNote)}</b>`;
    if (a.kind === 'unsuggested') return `Removed the suggestion <b>${esc(a.prevNote)}</b>`;
    const t = `<b>${esc(titleOf[a.movieId] || a.movieId)}</b>`;
    const undo = a.undoOf ? ' (undo)' : '';
    if (a.kind === 'watched') return `Marked ${t} watched — ${esc(fmtDate(a.newDate))}${undo}`;
    if (a.kind === 'unwatched') return `Unmarked ${t}${undo}`;
    if (a.kind === 'date') return `Changed ${t}'s date to ${esc(fmtDate(a.newDate))}${undo}`;
    if (!a.prevNote) return `Added notes on ${t}${undo}`;
    if (!a.newNote) return `Cleared notes on ${t}${undo}`;
    return `Edited notes on ${t}${undo}`;
  }
  function renderActivity() {
    if (!state.activity.length) { list.innerHTML = '<li class="empty-act">No changes yet.</li>'; return; }
    const latest = {};
    state.activity.forEach((a) => { if (!isSug(a) && !(a.movieId in latest)) latest[a.movieId] = a.id; });
    list.innerHTML = state.activity.map((a) => `<li>
        <div class="what">${isSug(a) ? describe(a) : `<a href="#" data-go="${esc(a.movieId)}">${describe(a)}</a>`}</div>
        <div class="meta"><span>${esc(ago(a.at))}</span><span>${esc(a.who || 'unknown device')}</span>
          ${latest[a.movieId] === a.id ? `<button class="undo" data-undo="${a.id}">Undo</button>` : ''}</div>
      </li>`).join('');
  }
  async function loadActivity() {
    const r = await api('/api/activity');
    if (r.ok) { state.activity = r.data.activity || []; activityStale = false; }
    renderActivity();
  }
  const openActivity = () => { modal.classList.add('open'); renderActivity(); if (activityStale) loadActivity(); };
  const closeActivity = () => modal.classList.remove('open');
  document.getElementById('activityBtn').onclick = openActivity;
  document.getElementById('activityClose').onclick = closeActivity;
  modal.addEventListener('click', async (e) => {
    if (e.target === modal) { closeActivity(); return; }
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); closeActivity(); goPage(pageOfMovie[go.dataset.go] + 1); return; }
    const u = e.target.closest('[data-undo]');
    if (u) {
      const a = state.activity.find((x) => x.id === Number(u.dataset.undo));
      if (!a) return;
      u.disabled = true; u.textContent = 'Undoing…';
      const ok = await save(a.movieId, { date: a.prevDate, note: a.prevNote }, { undoOf: a.id });
      if (ok) await loadActivity(); else { u.disabled = false; u.textContent = 'Undo'; }
    }
  });

  /* ---------- suggestions: anyone adds a movie title; James picks which go in the diary ---------- */
  const sugModal = document.getElementById('suggestModal');
  const sugList = document.getElementById('sugList');
  const sugInput = document.getElementById('sugInput');
  const sugMsg = document.getElementById('sugMsg');
  let suggestions = null;
  function renderSuggestions() {
    if (!suggestions) { sugList.innerHTML = '<li class="empty-act">Loading…</li>'; return; }
    if (!suggestions.length) { sugList.innerHTML = '<li class="empty-act">No suggestions yet. Be the first!</li>'; return; }
    sugList.innerHTML = suggestions.map((s) => `<li>
        <div class="sug-row"><span class="sug-t">${esc(s.title)}</span>
          <span class="sug-when">${esc(ago(s.at))}</span>
          <button class="sug-x" data-remove="${s.id}" aria-label="Remove ${esc(s.title)}" title="Remove">✕</button></div>
      </li>`).join('');
  }
  async function loadSuggestions() {
    const r = await api('/api/suggestions');
    if (r.ok) suggestions = r.data.suggestions || [];
    else if (!suggestions) suggestions = [];
    renderSuggestions();
  }
  const say = (t, err = false) => { sugMsg.textContent = t; sugMsg.classList.toggle('err', err); };
  const openSuggest = () => { say(''); sugModal.classList.add('open'); renderSuggestions(); loadSuggestions(); setTimeout(() => sugInput.focus(), 50); };
  const closeSuggest = () => sugModal.classList.remove('open');
  document.getElementById('suggestBtn').onclick = openSuggest;
  document.getElementById('sugClose').onclick = closeSuggest;
  document.getElementById('sugForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = sugInput.value.replace(/\s+/g, ' ').trim();
    if (!title) { say('Type a movie title first.', true); return; }
    const btn = e.target.querySelector('button'); btn.disabled = true;
    const r = await api('/api/suggestions', { method: 'POST', body: JSON.stringify({ title }) });
    btn.disabled = false;
    if (!r.ok) { say(r.data.error || 'Couldn’t add that. Try again.', true); return; }
    sugInput.value = '';
    say(`Added “${title}”. Thanks!`);
    suggestions = [r.data.suggestion, ...(suggestions || [])];
    renderSuggestions();
    activityStale = true;
  });
  sugModal.addEventListener('click', async (e) => {
    if (e.target === sugModal) { closeSuggest(); return; }
    const x = e.target.closest('[data-remove]');
    if (!x) return;
    const s = suggestions.find((v) => v.id === Number(x.dataset.remove));
    if (!s || !confirm(`Remove “${s.title}” from the suggestions?`)) return;
    x.disabled = true;
    const r = await api(`/api/suggestions/${s.id}`, { method: 'DELETE' });
    if (!r.ok) { x.disabled = false; say(r.data.error || 'Couldn’t remove that. Try again.', true); return; }
    suggestions = suggestions.filter((v) => v.id !== s.id);
    say(''); renderSuggestions();
    activityStale = true;
  });

  /* ---------- polls: ranked-choice votes on what to watch. Anyone starts one and texts the link around ---------- */
  const pollModal = document.getElementById('pollModal');
  const pollCard = document.getElementById('pollCard');
  const movieOf = Object.fromEntries(ordered.map((m) => [m.id, m]));
  const listByTmdb = Object.fromEntries(ordered.filter((m) => m.tmdb).map((m) => [m.tmdb, m]));
  const pollLink = (id) => `${location.origin}/?poll=${id}`;
  const store = {
    get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const yearOf = (m) => (m.meta || '').slice(0, 4);
  const posterUrl = (p, size = 'w185') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : '');
  // everything we know about a poll option, whether it's on our list or not
  function optInfo(o) {
    const m = o.movieId && movieOf[o.movieId];
    if (m) return { ...m, year: yearOf(m), onList: true };
    return { title: o.title, poster: posterUrl(o.poster, 'w342'), year: o.year || '', meta: o.year || '', summary: o.summary || '', tmdb: o.tmdb, onList: false };
  }
  const thumb = (info) => `<span class="p-thumb" style="${info.poster ? `background-image:url('${encodeURI(info.poster)}')` : ''}">${info.poster ? '' : esc(info.title.slice(0, 1))}</span>`;
  const pollDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  let poll = null;        // { poll, ballots, result } for the open poll
  let ranking = [];       // option ids in the order this person tapped them
  let draft = null;       // the poll being made: { title, options: [...], tab, q }
  let pollBack = null;    // what Back does on the info screen
  const show = (html) => { pollCard.innerHTML = html; pollCard.scrollTop = 0; };
  const pmsg = (t, err = true) => { const el = pollCard.querySelector('.p-msg'); if (el) { el.textContent = t; el.classList.toggle('err', err); } };

  function openPolls(id) {
    pollModal.classList.add('open');
    if (id) openPoll(id); else showPollList();
  }
  function closePolls() {
    pollModal.classList.remove('open');
    if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  }

  // ----- list of polls -----
  async function showPollList() {
    show(`<h2>Movie polls</h2>
      <p>Can’t agree on a movie? Start a poll, text everyone the link, and each person ranks their picks. Ranked choice finds the movie the most people are happy with.</p>
      <button type="button" class="p-new" data-act="new">+ Start a poll</button>
      <ul class="act-list p-list"><li class="empty-act">Loading…</li></ul>
      <div class="actions"><button type="button" data-act="close">Close</button></div>`);
    const r = await api('/api/polls');
    const ul = pollCard.querySelector('.p-list');
    if (!ul) return;
    if (!r.ok) { ul.innerHTML = '<li class="empty-act">Couldn’t load the polls. Try again.</li>'; return; }
    const polls = r.data.polls || [];
    ul.innerHTML = polls.length ? polls.map((p) => `<li><button type="button" class="p-row" data-open="${esc(p.id)}">
        <span class="p-rt">${esc(p.title)}</span>
        <span class="p-rm"><span class="p-state ${p.closedAt ? 'closed' : ''}">${p.closedAt ? 'Closed' : 'Open'}</span> ${p.movies} movies · ${p.votes} ${p.votes === 1 ? 'vote' : 'votes'} · ${esc(pollDate(p.at))}</span>
      </button></li>`).join('') : '<li class="empty-act">No polls yet. Start the first one!</li>';
  }

  // ----- making a poll -----
  function showCreate() {
    if (!draft) draft = { title: '', options: [], tab: 'list', q: '' };
    show(`<h2>Start a poll</h2>
      <input class="p-in" id="pTitle" maxlength="80" placeholder="Poll name, like “Friday movie night”" value="${esc(draft.title)}" aria-label="Poll name">
      <div class="p-picked"></div>
      <div class="p-tabs" role="tablist">
        <button type="button" data-tab="list" class="${draft.tab === 'list' ? 'on' : ''}">From our list</button>
        <button type="button" data-tab="other" class="${draft.tab === 'other' ? 'on' : ''}">Any other movie</button>
      </div>
      <input class="p-in p-find" id="pFind" autocomplete="off" value="${esc(draft.q)}" placeholder="${draft.tab === 'list' ? 'Search our 78 movies' : 'Search for any movie'}" aria-label="Search movies">
      <ul class="p-results"></ul>
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="list">Back</button><button type="button" class="primary" data-act="create">Create poll</button></div>`);
    renderPicked();
    renderResults();
  }
  const keyOf = (o) => (o.movieId ? `m:${o.movieId}` : o.tmdb ? `t:${o.tmdb}` : `n:${o.title.toLowerCase()}`);
  const inDraft = (o) => draft.options.some((x) => keyOf(x) === keyOf(o));
  function renderPicked() {
    const el = pollCard.querySelector('.p-picked');
    if (!el) return;
    const n = draft.options.length;
    el.innerHTML = `<div class="p-h">In this poll <span>(${n})</span></div>${n ? `<ul class="p-chips">${draft.options.map((o, i) => `<li>${thumb(optInfo(o))}<span>${esc(o.title)}</span><button type="button" data-unpick="${i}" aria-label="Take ${esc(o.title)} out">✕</button></li>`).join('')}</ul>` : '<div class="p-none">No movies yet. Add some below.</div>'}`;
  }
  let searchTimer = 0;
  let searchSeq = 0;
  const searchHits = {};  // query -> TMDB results
  function resultRow(o, idx) {
    const info = optInfo(o);
    const added = inDraft(o);
    return `<li><button type="button" class="p-res ${added ? 'added' : ''}" data-pick="${idx}">${thumb(info)}
      <span class="p-rt">${esc(info.title)}${info.year ? ` <em>${esc(info.year)}</em>` : ''}${info.onList && draft.tab === 'other' ? ' <span class="p-tag">on our list</span>' : ''}</span>
      <span class="p-plus">${added ? '✓' : '+'}</span></button></li>`;
  }
  let shown = [];  // options offered in the results list right now
  function renderResults() {
    const ul = pollCard.querySelector('.p-results');
    if (!ul) return;
    const q = draft.q.trim().toLowerCase();
    if (draft.tab === 'list') {
      shown = ordered.filter((m) => !q || m.title.toLowerCase().includes(q)).map((m) => ({ movieId: m.id, title: m.title }));
      ul.innerHTML = shown.length ? shown.map(resultRow).join('') : '<li class="p-empty">No movie on our list matches. Try “Any other movie”.</li>';
      return;
    }
    if (q.length < 2) { shown = []; ul.innerHTML = '<li class="p-empty">Type a title to search every movie.</li>'; return; }
    const hits = searchHits[q];
    const typed = { title: draft.q.trim().replace(/\s+/g, ' ') };
    if (!hits) { shown = [typed]; ul.innerHTML = '<li class="p-empty">Searching…</li>'; return; }
    shown = hits.map((h) => (listByTmdb[h.tmdb] ? { movieId: listByTmdb[h.tmdb].id, title: listByTmdb[h.tmdb].title } : h));
    shown.push(typed);
    ul.innerHTML = shown.slice(0, -1).map(resultRow).join('')
      + `<li><button type="button" class="p-res typed ${inDraft(typed) ? 'added' : ''}" data-pick="${shown.length - 1}"><span class="p-thumb">“</span><span class="p-rt">Just add “${esc(typed.title)}”</span><span class="p-plus">${inDraft(typed) ? '✓' : '+'}</span></button></li>`;
  }
  function searchOther() {
    clearTimeout(searchTimer);
    const q = draft.q.trim().toLowerCase();
    renderResults();
    if (q.length < 2 || searchHits[q]) return;
    const seq = ++searchSeq;
    searchTimer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const d = r.ok ? await r.json() : { results: [] };
        searchHits[q] = d.results || [];
      } catch { searchHits[q] = []; }
      if (seq === searchSeq) renderResults();
    }, 350);
  }
  async function createPoll(btn) {
    draft.title = (pollCard.querySelector('#pTitle')?.value || '').trim();
    if (!draft.title) { pmsg('Give the poll a name first.'); pollCard.querySelector('#pTitle').focus(); return; }
    if (draft.options.length < 2) { pmsg('Add at least 2 movies.'); return; }
    btn.disabled = true;
    const r = await api('/api/polls', { method: 'POST', body: JSON.stringify({ title: draft.title, options: draft.options }) });
    btn.disabled = false;
    if (!r.ok) { pmsg(r.data.error || 'Couldn’t make the poll. Try again.'); return; }
    store.set(`pollOwner:${r.data.poll.id}`, r.data.ownerToken);
    draft = null;
    poll = { poll: r.data.poll, ballots: [], result: { rounds: [], winner: null, tie: null } };
    showShare(true);
  }

  // ----- sharing -----
  function showShare(fresh = false) {
    const url = pollLink(poll.poll.id);
    show(`<h2>${fresh ? 'Poll ready!' : 'Share this poll'}</h2>
      <p>Text this link to everyone who’s voting. They’ll rank the movies, and ranked choice picks the winner.</p>
      <div class="p-link"><input readonly value="${esc(url)}" aria-label="Poll link"><button type="button" data-act="copy">Copy</button></div>
      ${navigator.share ? '<button type="button" class="p-new" data-act="share">Share…</button>' : ''}
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="back-poll">Back</button><button type="button" class="primary" data-act="vote">${fresh ? 'Vote now' : 'Go to the poll'}</button></div>`);
  }

  // ----- one poll: vote or see results -----
  async function openPoll(id) {
    show('<h2>Loading…</h2><div class="actions"><button type="button" data-act="close">Close</button></div>');
    const r = await api(`/api/polls/${encodeURIComponent(id)}`);
    if (!r.ok) {
      show(`<h2>Poll not found</h2><p>This poll may have been deleted. Check the link, or see the other polls.</p>
        <div class="actions"><button type="button" data-act="list">All polls</button><button type="button" class="primary" data-act="close">Close</button></div>`);
      return;
    }
    poll = r.data;
    const mine = store.get(`pollVoted:${id}`);
    const myBallot = mine && poll.ballots.find((b) => b.name.toLowerCase() === mine.toLowerCase());
    if (poll.poll.closedAt || myBallot) showResults(); else showVote();
  }
  const isOwnerOf = (id) => !!store.get(`pollOwner:${id}`);
  const kicker = () => `<div class="p-kick">${poll.poll.closedAt ? 'CLOSED' : 'OPEN'} POLL · ${poll.poll.options.length} MOVIES · ${poll.ballots.length} ${poll.ballots.length === 1 ? 'VOTE' : 'VOTES'}</div>`;

  function showVote() {
    const mine = store.get(`pollVoted:${poll.poll.id}`);
    const prev = mine && poll.ballots.find((b) => b.name.toLowerCase() === mine.toLowerCase());
    if (prev && !ranking.length) ranking = prev.ranking.slice();
    show(`${kicker()}<h2>${esc(poll.poll.title)}</h2>
      <p>Tap the movies in the order you’d want to watch them, favorite first. Rank as many as you like. Tap <b>i</b> to read about one.</p>
      <ul class="p-opts">${poll.poll.options.map((o) => {
        const info = optInfo(o);
        return `<li><button type="button" class="p-opt" data-rank="${esc(o.id)}">
            <span class="p-post" style="${info.poster ? `background-image:url('${encodeURI(info.poster)}')` : ''}">${info.poster ? '' : `<span>${esc(info.title)}</span>`}<span class="p-badge"></span></span>
            <span class="p-ot">${esc(info.title)}</span>${info.year ? `<span class="p-oy">${esc(info.year)}</span>` : ''}
          </button><button type="button" class="p-info" data-info="${esc(o.id)}" aria-label="About ${esc(info.title)}">i</button></li>`;
      }).join('')}</ul>
      <div class="p-order"></div>
      <div class="p-namerow"><input class="p-in" id="pName" maxlength="30" placeholder="Your name" value="${esc(mine || store.get('pollName'))}" aria-label="Your name"></div>
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="list">All polls</button>${poll.ballots.length && mine ? '<button type="button" data-act="results">Results</button>' : ''}<button type="button" class="primary" data-act="cast">${prev ? 'Update vote' : 'Vote'}</button></div>`);
    renderRanking();
  }
  function renderRanking() {
    pollCard.querySelectorAll('.p-opt').forEach((b) => {
      const i = ranking.indexOf(b.dataset.rank);
      b.classList.toggle('ranked', i >= 0);
      b.querySelector('.p-badge').textContent = i >= 0 ? String(i + 1) : '';
    });
    const el = pollCard.querySelector('.p-order');
    if (!el) return;
    const t = (id) => optInfo(poll.poll.options.find((o) => o.id === id)).title;
    el.innerHTML = ranking.length
      ? `<span class="p-h">Your order</span> ${ranking.map((id, i) => `<span class="p-o"><b>${i + 1}</b> ${esc(t(id))}</span>`).join('')} <button type="button" class="p-clear" data-act="clear">Clear</button>`
      : '<span class="p-h">Your order</span> <span class="p-none">Nothing ranked yet.</span>';
  }
  async function castVote(btn) {
    const name = (pollCard.querySelector('#pName')?.value || '').replace(/\s+/g, ' ').trim();
    if (!ranking.length) { pmsg('Tap at least one movie to rank it.'); return; }
    if (!name) { pmsg('Type your name so everyone knows who voted.'); pollCard.querySelector('#pName').focus(); return; }
    const mine = store.get(`pollVoted:${poll.poll.id}`);
    const taken = poll.ballots.find((b) => b.name.toLowerCase() === name.toLowerCase());
    if (taken && (!mine || mine.toLowerCase() !== name.toLowerCase())
        && !confirm(`${taken.name} already voted in this poll. Replace ${taken.name}’s vote with this one?`)) return;
    btn.disabled = true;
    const r = await api(`/api/polls/${poll.poll.id}`, { method: 'POST', body: JSON.stringify({ name, ranking }) });
    btn.disabled = false;
    if (!r.ok) { pmsg(r.data.error || 'Couldn’t save your vote. Try again.'); return; }
    store.set('pollName', name);
    store.set(`pollVoted:${poll.poll.id}`, name);
    poll = r.data;
    ranking = [];
    showResults(true);
  }

  function showInfo(optId) {
    const o = poll.poll.options.find((x) => x.id === optId);
    if (!o) return;
    const m = optInfo(o);
    show(`<div class="p-kick">${m.onList ? `ON OUR LIST · NO. ${pad(m.no)}` : 'NOT ON OUR LIST'}</div>
      <div class="p-about">
        <div class="p-big" style="${m.poster ? `background-image:url('${encodeURI(m.poster)}')` : ''}"></div>
        <div class="p-meta">
          <h2>${esc(m.title)}</h2>
          ${m.meta ? `<div class="mmeta type">${esc(m.meta)}</div>` : ''}
          ${m.onList ? credits(m) : ''}
          <div class="mact">${m.trailer ? `<a class="trailer type" href="${encodeURI(m.trailer)}" target="_blank" rel="noopener">▶ TRAILER</a>` : ''}
            <div class="watch" data-watch="${esc(String(m.tmdb || ''))}">${watchHtml(m.tmdb)}</div></div>
        </div>
      </div>
      ${m.summary ? `<p class="p-sum">${esc(m.summary)}</p>` : ''}
      ${!m.onList && m.tmdb ? `<a class="p-tmdb" href="https://www.themoviedb.org/movie/${m.tmdb}" target="_blank" rel="noopener">More on TMDB</a>` : ''}
      <div class="actions"><button type="button" class="primary" data-act="info-back">Back to the poll</button></div>`);
    if (m.tmdb) loadWatch([{ tmdb: m.tmdb }]);
  }

  // ----- results -----
  function showResults(justVoted = false) {
    const { result, ballots } = poll;
    const closed = !!poll.poll.closedAt;
    const opt = Object.fromEntries(poll.poll.options.map((o) => [o.id, o]));
    const t = (id) => esc(optInfo(opt[id]).title);
    const list = (ids) => ids.map(t).join(ids.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ', and $1');
    let head;
    if (!ballots.length) head = '<div class="p-win none">No votes yet.</div>';
    else if (result.winner) {
      const w = optInfo(opt[result.winner]);
      head = `<div class="p-win">${w.poster ? `<span class="p-wp" style="background-image:url('${encodeURI(w.poster)}')"></span>` : ''}
        <div><div class="p-wk">${closed ? 'THE WINNER' : 'WINNING SO FAR'}</div><div class="p-wt">${esc(w.title)}</div></div></div>`;
    } else head = `<div class="p-win none"><div><div class="p-wk">${closed ? 'IT’S A TIE' : 'TIED SO FAR'}</div><div class="p-wt small">${list(result.tie || [])}</div></div></div>`;

    const rounds = ballots.length ? result.rounds.map((rd, i) => {
      const ids = Object.keys(rd.counts).sort((a, b) => rd.counts[b] - rd.counts[a]);
      const max = Math.max(1, rd.active);
      const last = i === result.rounds.length - 1;
      let note;
      if (last && result.winner) note = `${t(result.winner)} has ${rd.counts[result.winner]} of ${rd.active} ${rd.active === 1 ? 'vote' : 'votes'}${result.rounds.length > 1 || rd.counts[result.winner] * 2 > rd.active ? ', more than half' : ''}.`;
      else if (last) note = 'Nobody can be knocked out without a tie, so it’s a tie.';
      else {
        note = `Nobody has more than half, so ${list(rd.out)} ${rd.out.length > 1 ? 'are' : 'is'} knocked out. Those ballots move to their next choice.`;
        const low = Math.min(...ids.map((id) => rd.counts[id]));
        const tied = ids.filter((id) => rd.counts[id] === low);
        if (low > 0 && tied.length > rd.out.length) note += ` (${list(tied)} were tied for last. ${list(rd.out)} ranked lowest across everyone’s ballots.)`;
      }
      return `<div class="p-round"><div class="p-rh">Round ${i + 1}</div>
        ${ids.map((id) => `<div class="p-bar ${rd.out.includes(id) ? 'out' : ''} ${last && id === result.winner ? 'win' : ''}">
          <span class="p-bt">${t(id)}</span><span class="p-bw"><span style="width:${(rd.counts[id] / max) * 100}%"></span></span><span class="p-bn">${rd.counts[id]}</span></div>`).join('')}
        <div class="p-note">${note}</div></div>`;
    }).join('') : '';

    const owner = isOwnerOf(poll.poll.id);
    show(`${kicker()}<h2>${esc(poll.poll.title)}</h2>
      ${justVoted ? '<div class="p-msg ok">Your vote is in! Here’s how it stands.</div>' : ''}
      ${head}
      ${rounds ? `<div class="p-rounds">${rounds}</div>` : ''}
      ${ballots.length ? `<details class="p-ballots"><summary>Everyone’s ballots (${ballots.length})</summary><ul>${ballots.map((b) => `<li><b>${esc(b.name)}</b> ${b.ranking.map((id, i) => `<span>${i + 1}. ${t(id)}</span>`).join(' ')}</li>`).join('')}</ul></details>` : ''}
      ${owner ? `<div class="p-owner"><span>You started this poll.</span><button type="button" data-act="${closed ? 'reopen' : 'end'}">${closed ? 'Reopen voting' : 'Close voting'}</button><button type="button" class="danger" data-act="delete">Delete poll</button></div>` : ''}
      ${!justVoted ? '<div class="p-msg" role="status"></div>' : ''}
      <div class="actions"><button type="button" data-act="list">All polls</button><button type="button" data-act="share-link">Share</button>${closed ? '' : '<button type="button" class="primary" data-act="vote">Change my vote</button>'}</div>`);
  }
  async function ownerAction(kind, btn) {
    const id = poll.poll.id;
    const headers = { 'X-Owner': store.get(`pollOwner:${id}`) };
    if (kind === 'delete') {
      if (!confirm(`Delete “${poll.poll.title}” and all its votes? This can’t be undone.`)) return;
      btn.disabled = true;
      const r = await api(`/api/polls/${id}`, { method: 'DELETE', headers });
      if (!r.ok) { btn.disabled = false; pmsg(r.data.error || 'Couldn’t delete it. Try again.'); return; }
      showPollList();
      return;
    }
    btn.disabled = true;
    const r = await api(`/api/polls/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ closed: kind === 'end' }) });
    btn.disabled = false;
    if (!r.ok) { pmsg(r.data.error || 'Couldn’t change that. Try again.'); return; }
    poll = r.data;
    showResults();
  }

  document.getElementById('pollBtn').onclick = () => openPolls();
  pollModal.addEventListener('click', async (e) => {
    if (e.target === pollModal) { closePolls(); return; }
    const b = e.target.closest('button, [data-open]');
    if (!b) return;
    if (b.dataset.open) { ranking = []; openPoll(b.dataset.open); return; }
    if (b.dataset.tab) { draft.title = pollCard.querySelector('#pTitle').value; draft.tab = b.dataset.tab; draft.q = ''; showCreate(); pollCard.querySelector('#pFind').focus(); return; }
    if (b.dataset.pick !== undefined) {
      const o = shown[Number(b.dataset.pick)];
      if (!o) return;
      if (inDraft(o)) draft.options = draft.options.filter((x) => keyOf(x) !== keyOf(o));
      else if (draft.options.length >= 20) { pmsg('A poll can have up to 20 movies.'); return; }
      else draft.options.push(o);
      pmsg('');
      renderPicked(); renderResults();
      return;
    }
    if (b.dataset.unpick !== undefined) { draft.options.splice(Number(b.dataset.unpick), 1); renderPicked(); renderResults(); return; }
    if (b.dataset.rank) {
      const id = b.dataset.rank;
      ranking = ranking.includes(id) ? ranking.filter((x) => x !== id) : [...ranking, id];
      pmsg('');
      renderRanking();
      return;
    }
    if (b.dataset.info) { pollBack = showVote; showInfo(b.dataset.info); return; }
    switch (b.dataset.act) {
      case 'close': closePolls(); break;
      case 'list': ranking = []; showPollList(); break;
      case 'new': draft = null; showCreate(); pollCard.querySelector('#pTitle').focus(); break;
      case 'create': createPoll(b); break;
      case 'copy': {
        const input = pollCard.querySelector('.p-link input');
        try { await navigator.clipboard.writeText(input.value); pmsg('Link copied. Paste it into a text!', false); }
        catch { input.select(); pmsg('Select the link and copy it.', false); }
        break;
      }
      case 'share': try { await navigator.share({ title: poll.poll.title, text: `Vote on “${poll.poll.title}” in the Family Movie Diary`, url: pollLink(poll.poll.id) }); } catch { /* cancelled */ } break;
      case 'share-link': showShare(); break;
      case 'back-poll': showResults(); break;
      case 'vote': ranking = []; showVote(); break;
      case 'results': ranking = []; showResults(); break;
      case 'clear': ranking = []; renderRanking(); break;
      case 'cast': castVote(b); break;
      case 'info-back': (pollBack || showVote)(); renderRanking(); break;
      case 'end': case 'reopen': case 'delete': ownerAction(b.dataset.act, b); break;
      default: break;
    }
  });
  pollModal.addEventListener('input', (e) => {
    if (e.target.id === 'pFind') { draft.q = e.target.value; if (draft.tab === 'list') renderResults(); else searchOther(); }
    if (e.target.id === 'pTitle') draft.title = e.target.value;
  });
  pollModal.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'pName') { e.preventDefault(); const b = pollCard.querySelector('[data-act="cast"]'); if (b) castVote(b); }
    if (e.key === 'Enter' && e.target.id === 'pTitle') { e.preventDefault(); pollCard.querySelector('#pFind')?.focus(); }
  });
  // opened from a texted link: /?poll=abcd2345
  const linkedPoll = new URLSearchParams(location.search).get('poll');
  if (linkedPoll && /^[a-z0-9]{8}$/.test(linkedPoll)) openPolls(linkedPoll);

  /* ---------- navigation ---------- */
  let cur = 0;          // leaves flipped
  let view = 'R';       // phone: which page of the spread is showing
  const single = () => document.body.classList.contains('single');

  const DEPTH = 0.3;   // px between stacked leaves
  els.forEach((l, i) => {
    l.style.setProperty('--zr', `${(N - i) * DEPTH}px`);    // right stack: cover on top
    l.style.setProperty('--zl', `${-(i + 1) * DEPTH}px`);   // left stack: last turned page on top
  });
  // Only the top page of each stack is drawn, plus pages next to one that's turning.
  // Nothing sits under the cover, so if the browser is slow to paint it, no page can show through.
  const hold = new Array(N).fill(0);
  function vis() { els.forEach((l, i) => l.classList.toggle('hide', !(i === cur || i === cur - 1 || hold[i] > 0))); }
  function holdAround(i, ms) {
    const js = [i - 1, i, i + 1].filter((j) => j >= 0 && j < N);
    js.forEach((j) => { hold[j] += 1; });
    setTimeout(() => { js.forEach((j) => { hold[j] -= 1; }); vis(); }, ms);
  }
  function zFix() { els.forEach((l, i) => { if (!l.classList.contains('turning')) l.style.zIndex = i < cur ? i + 1 : N - i + 1; }); vis(); }
  function render() {
    book.classList.toggle('closed', cur === 0);
    document.body.classList.toggle('on-cover', cur === 0);
    book.classList.toggle('ended', cur === N);
    if (cur === 0) view = 'R';
    if (cur === N) view = 'L';
    book.classList.toggle('view-right', view === 'R');
    book.classList.toggle('view-left', view === 'L');
    // no ‹ on the closed cover, no › on the back cover, and Contents only once the book is open
    const page = view === 'R' ? 2 * cur : 2 * cur - 1;
    const atStart = cur === 0;
    const atEnd = single() ? page >= pages.length - 1 : cur === N;
    document.getElementById('prev').classList.toggle('gone', atStart);
    document.getElementById('next').classList.toggle('gone', atEnd);
    document.getElementById('toContents').classList.toggle('gone', atStart);
    document.getElementById('openBook').classList.toggle('gone', !atStart);
    document.querySelector('#bookPane .ui').classList.toggle('closed', atStart);
  }
  function flip(l, forward) {
    l.classList.add('turning'); l.style.zIndex = 1000;
    l.classList.toggle('flipped', forward);
    clearTimeout(l._t);
    l._t = setTimeout(() => { l.classList.remove('turning'); zFix(); }, 1100);
  }
  function flipTo(target) {
    target = Math.max(0, Math.min(N, target));
    if (target === cur) return;
    const fwd = target > cur;
    const idx = fwd ? [...Array(target - cur)].map((_, k) => cur + k) : [...Array(cur - target)].map((_, k) => cur - 1 - k);
    const instant = idx.slice(0, Math.max(0, idx.length - 2));   // long jumps: snap the middle pages
    const animated = idx.slice(instant.length);
    instant.forEach((i) => { els[i].style.transition = 'none'; els[i].classList.toggle('flipped', fwd); });
    animated.forEach((i, k) => holdAround(i, k * 160 + 1200));
    cur = target; zFix();
    if (instant.length) { void book.offsetWidth; instant.forEach((i) => { els[i].style.transition = ''; }); }
    animated.forEach((i, k) => setTimeout(() => flip(els[i], fwd), k * 160));
  }
  function goPage(p) {
    p = Math.max(0, Math.min(pages.length - 1, p));
    const even = p % 2 === 0;
    view = even ? 'R' : 'L';
    flipTo(even ? p / 2 : (p + 1) / 2);
    render();
  }
  const currentPage = () => (view === 'R' ? 2 * cur : 2 * cur - 1);
  function next() { single() ? goPage(currentPage() + 1) : (flipTo(cur + 1), view = 'L', render()); }
  function prev() { single() ? goPage(currentPage() - 1) : (flipTo(cur - 1), view = 'L', render()); }

  document.getElementById('next').onclick = next;
  document.getElementById('prev').onclick = prev;
  document.getElementById('openBook').onclick = next;
  const CONTENTS = 2;
  document.getElementById('toContents').onclick = () => goPage(CONTENTS);

  /* ---------- trailer popup: plays the YouTube trailer over the page instead of opening a new tab ---------- */
  const trModal = document.getElementById('trailerModal');
  const trFrame = document.getElementById('trFrame');
  const ytId = (url) => { try { const u = new URL(url); return u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v'); } catch { return null; } };
  function openTrailer(url, title) {
    const id = ytId(url);
    if (!id || !/^[\w-]{6,20}$/.test(id)) { window.open(url, '_blank', 'noopener'); return; }
    document.getElementById('trTitle').textContent = title || 'Trailer';
    document.getElementById('trYt').href = url;
    trFrame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="${esc(title || 'Trailer')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    trModal.classList.add('open');
  }
  const closeTrailer = () => { trModal.classList.remove('open'); trFrame.innerHTML = ''; };   // removing the iframe stops the video
  const trailerOpen = () => trModal.classList.contains('open');
  // capture phase, so clicking TRAILER never also turns the page underneath
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a.trailer');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    const t = a.closest('.page') && a.closest('.page').querySelector('.mtitle');
    openTrailer(a.href, t ? t.textContent : '');
  }, true);
  trModal.addEventListener('click', (e) => { if (e.target === trModal) closeTrailer(); });
  document.getElementById('trClose').onclick = closeTrailer;

  addEventListener('keydown', (e) => {
    if (trailerOpen()) { if (e.key === 'Escape') closeTrailer(); return; }
    if (modal.classList.contains('open')) { if (e.key === 'Escape') closeActivity(); return; }
    if (sugModal.classList.contains('open')) { if (e.key === 'Escape') closeSuggest(); return; }
    if (pollModal.classList.contains('open')) { if (e.key === 'Escape') closePolls(); return; }
    if (peekOpen()) {
      if (e.key === 'Escape') closePeek();
      else if (!(e.target.closest && e.target.closest('input, textarea'))) {
        if (e.key === 'ArrowRight') stepPeek(1);
        if (e.key === 'ArrowLeft') stepPeek(-1);
      }
      return;
    }
    if (browsing()) return;
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  });

  let swiped = false;
  book.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    const m = e.target.closest('[data-movie]'); if (m) { goPage(pageOfMovie[m.dataset.movie]); return; }
    const dp = e.target.closest('.date-pick');
    if (dp) {
      const input = dp.parentElement.querySelector('.date-in');
      try { input.showPicker(); } catch { input.focus(); input.click(); }
      return;
    }
    const mk = e.target.closest('.mark, .unmark');
    if (mk) {
      const id = mk.closest('.entry').dataset.id;
      save(id, { date: mk.classList.contains('mark') ? todayISO() : null, note: currentNote(id) });
      return;
    }
    if (e.target.closest('input, textarea, select, button, a, .admin-bar, .notes, .fbar')) return;
    const face = e.target.closest('.face'); if (!face) return;
    if (single()) (e.clientX > innerWidth / 2 ? next : prev)();
    else (face.classList.contains('front') ? next : prev)();
  });

  let tx = 0, ty = 0;
  scene.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  scene.addEventListener('touchend', (e) => {
    if (e.target.closest('input, textarea')) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; (dx < 0 ? next : prev)(); setTimeout(() => { swiped = false; }, 400); }
  }, { passive: true });

  /* ---------- sizing ---------- */
  function size() {
    const isSingle = innerWidth < 760 || innerWidth / innerHeight < 0.85;
    document.body.classList.toggle('single', isSingle);
    let pageH;
    if (isSingle) pageH = Math.min(innerHeight * 0.8, (innerWidth * 0.94) / 0.71);
    else pageH = Math.min(innerHeight * 0.76, Math.min(innerWidth * 0.9, 1180) / 1.42);
    const pageW = pageH * 0.71;
    Object.assign(book.style, { width: `${2 * pageW}px`, height: `${pageH}px`, fontSize: `${pageW / 23}px` });
    Object.assign(scene.style, isSingle ? { width: `${pageW}px`, height: `${pageH}px` } : { width: '', height: '' });
    if (!isSingle && cur > 0 && cur < N) view = 'L';
    render();
  }
  addEventListener('resize', size);
  book.style.transition = 'none';               // no slide-in on first load
  size(); zFix(); render(); renderAll();
  requestAnimationFrame(() => requestAnimationFrame(() => { book.style.transition = ''; }));

  /* ---------- other views: List (left of the book) and Wall (right of the book) ---------- */
  const ORDER = ['list', 'book', 'wall'];
  const track = document.getElementById('track');
  const panes = { list: document.getElementById('listPane'), book: document.getElementById('bookPane'), wall: document.getElementById('wallPane') };
  const wallPane = panes.wall, listPane = panes.list;
  const wallEl = document.getElementById('wall');
  const listEl = document.getElementById('list');
  const noneEl = document.getElementById('none');
  const wallNone = document.getElementById('wallNone');
  const zoomEl = document.getElementById('zoom');
  const filters = { status: 'all', theme: 'all', q: '' };      // List and Wall share these
  const tocFilters = { status: 'all', theme: 'all', q: '' };   // the diary's Contents pages
  let currentView = 'book';
  const browsing = () => currentView !== 'book';
  const isWatched = (m) => Boolean(entryOf(m.id).date);
  const artOf = (m) => (m.poster ? `center/cover url('${encodeURI(m.poster)}')` : placeholderArt(m.idx));
  const shortDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const byId = Object.fromEntries(ordered.map((m) => [m.id, m]));

  document.querySelectorAll('.fbar .themeSel').forEach((sel) => sel.insertAdjacentHTML('beforeend', themes.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')));

  function matchesF(m, f) {
    if (f.theme !== 'all' && m.theme !== f.theme) return false;
    if (f.status === 'todo' && isWatched(m)) return false;
    if (f.status === 'done' && !isWatched(m)) return false;
    if (f.q && !m.title.toLowerCase().includes(f.q)) return false;
    return true;
  }
  const matches = (m) => matchesF(m, filters);
  const tocFiltered = () => tocFilters.status !== 'all' || tocFilters.theme !== 'all' || tocFilters.q !== '';

  // Contents: matching movies fill the first page, then the next ones
  function renderToc() {
    const uls = book.querySelectorAll('.tocpage .toc');
    const items = ordered.filter((m) => matchesF(m, tocFilters));
    uls.forEach((ul, k) => {
      const chunk = items.slice(k * perPage, (k + 1) * perPage);
      ul.innerHTML = chunk.length || !items.length ? chunk.map((m) => tocLi(m, isWatched(m))).join('')
        : '<li class="nomatch">No more matches. Clear the search on the first Contents page to see every movie.</li>';
      ul.classList.toggle('partial', chunk.length < perPage);
    });
    if (!items.length) uls[0].innerHTML = '<li class="nomatch">No movies match.</li>';
  }

  function renderProgress() {
    const done = ordered.filter(isWatched).length;
    document.getElementById('pBar').style.width = `${(done / ordered.length) * 100}%`;
    document.getElementById('pText').innerHTML = `<b>${done}</b> watched · <b>${ordered.length - done}</b> to go`;
  }

  /* Wall: just the posters, in staggered columns that drift as you scroll. Zoom picks how many per row. */
  const SPEEDS = [0, -0.07, 0.04, -0.1, 0.02, -0.05, 0.06, -0.03];
  // default posters per row (James, 2026-12-21: 9 across on a laptop); zoom still changes it per device
  const autoCols = () => (innerWidth < 560 ? 3 : innerWidth < 900 ? 5 : 9);
  const maxCols = () => (innerWidth < 560 ? 4 : innerWidth < 900 ? 6 : 10);
  let wallCols = Number(localStorage.getItem('wallCols')) || 0;   // 0 = automatic
  const colsNow = () => Math.max(1, Math.min(maxCols(), wallCols || autoCols()));
  let cols = [];
  let renderedCols = 0;
  const tileInner = (m) => {
    const e = entryOf(m.id);
    return `<div class="art" style="background:${artOf(m)}"></div>
        ${m.poster ? '' : `<div class="pt">${esc(m.title)}</div>`}
        ${e.date ? `<div class="seen">Watched ${esc(shortDate(e.date))}</div>` : ''}`;
  };
  function renderWall({ animate = true } = {}) {
    const n = colsNow();
    renderedCols = n;
    const buckets = [...Array(n)].map(() => []);
    const shown = ordered.filter(matches);
    shown.forEach((m, i) => buckets[i % n].push(m));
    wallNone.hidden = shown.length > 0;
    const gap = n >= 8 ? 8 : n >= 6 ? 12 : n >= 4 ? 18 : 22;
    wallEl.style.setProperty('--cols', n);
    wallEl.style.setProperty('--gap', `${gap}px`);
    const tileW = (Math.min(innerWidth, 1600) - 2 * (innerWidth < 641 ? 14 : 96) - gap * (n - 1)) / n;
    wallEl.style.fontSize = `${Math.max(7, tileW / 11)}px`;
    // Reuse the poster elements that already exist (zooming just moves them into new columns),
    // so nothing has to be rebuilt or repainted.
    const existing = {};
    wallEl.querySelectorAll('.tile').forEach((t) => { existing[t.dataset.open] = t; });
    const makeTile = (m) => {
      const t = document.createElement('button');
      t.className = `tile${isWatched(m) ? ' done' : ''}`;
      t.dataset.open = m.id;
      t.setAttribute('aria-label', m.title);
      t._html = tileInner(m);
      t.innerHTML = t._html;
      return t;
    };
    cols = buckets.map((b, c) => {
      const col = document.createElement('div');
      col.className = 'col';
      col.dataset.col = c;
      b.forEach((m) => {
        const t = existing[m.id];
        if (!t) { col.appendChild(makeTile(m)); return; }
        const html = tileInner(m);                       // keep reused posters in sync (watched state)
        if (t._html !== html) { t.innerHTML = html; t._html = html; }
        t.classList.toggle('done', isWatched(m));
        col.appendChild(t);
      });
      return col;
    });
    wallEl.replaceChildren(...cols);
    drift();
    if (animate) reveal(wallEl.querySelectorAll('.tile'));
    else wallEl.querySelectorAll('.tile').forEach((t) => t.classList.add('in'));
    document.getElementById('zIn').disabled = n <= 1;
    document.getElementById('zOut').disabled = n >= maxCols();
  }
  function zoomBy(d) {                         // d = +1 bigger posters, -1 smaller
    const n = Math.max(1, Math.min(maxCols(), colsNow() - d));
    if (n === renderedCols) return;
    const ratio = wallPane.scrollTop / Math.max(1, wallPane.scrollHeight - wallPane.clientHeight);
    // FLIP: remember where each visible poster is, re-lay out, then glide them from old spot to new
    const H = innerHeight;
    const before = {};
    wallEl.querySelectorAll('.tile').forEach((t) => {
      t.getAnimations().forEach((a) => a.cancel());
      before[t.dataset.open] = t.getBoundingClientRect();
    });
    // remember where the poster in the middle of the screen is, and keep it there
    const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.tile');
    const midTop = mid ? before[mid.dataset.open].top : 0;
    wallCols = n;
    localStorage.setItem('wallCols', String(n));
    renderWall({ animate: false });
    if (mid) wallPane.scrollTop += mid.getBoundingClientRect().top - midTop;
    else wallPane.scrollTop = ratio * (wallPane.scrollHeight - wallPane.clientHeight);
    drift();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
    const ease = 'cubic-bezier(.2,.75,.2,1)';
    // every poster glides from where it was to where it is now (also ones coming in from off screen)
    wallEl.querySelectorAll('.tile').forEach((t) => {
      const r = t.getBoundingClientRect();
      const b = before[t.dataset.open];
      const onScreenNow = r.bottom > -H * 0.3 && r.top < H * 1.3;
      const onScreenBefore = b && b.bottom > -H * 0.3 && b.top < H * 1.3;
      if (!b || (!onScreenNow && !onScreenBefore)) return;
      const k = b.width / r.width;
      t.animate([
        { transformOrigin: '0 0', transform: `translate(${b.left - r.left}px, ${b.top - r.top}px) scale(${k})` },
        { transformOrigin: '0 0', transform: 'none' },
      ], { duration: 700, easing: ease });
    });
  }
  document.getElementById('zIn').onclick = () => zoomBy(1);
  document.getElementById('zOut').onclick = () => zoomBy(-1);
  let wheelAcc = 0;                            // trackpad pinch / ctrl+scroll
  wallPane.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) > 40) { zoomBy(wheelAcc < 0 ? 1 : -1); wheelAcc = 0; }
  }, { passive: false });
  let pinch0 = 0;                              // two-finger pinch on phones
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  wallPane.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch0 = dist(e.touches); }, { passive: true });
  wallPane.addEventListener('touchmove', (e) => {
    if (!pinch0 || e.touches.length !== 2) return;
    e.preventDefault();
    const r = dist(e.touches) / pinch0;
    if (r > 1.3 || r < 0.77) { zoomBy(r > 1 ? 1 : -1); pinch0 = dist(e.touches); }
  }, { passive: false });
  wallPane.addEventListener('touchend', () => { pinch0 = 0; }, { passive: true });

  function drift() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const y = wallPane.scrollTop;
    cols.forEach((c, i) => { c.style.transform = `translateY(${(y * SPEEDS[i % SPEEDS.length]).toFixed(1)}px)`; });
  }
  wallPane.addEventListener('scroll', () => requestAnimationFrame(drift), { passive: true });

  /* List: one plain list in diary order. Watched rows are grayed out. */
  const rowInner = (m) => {
    const w = isWatched(m);
    return `<span class="no">${pad(m.no)}</span>
      <div class="thumb" style="background:${artOf(m)}"></div>
      <div class="info"><div class="tt">${esc(m.title)}</div>
        <div class="meta">${esc((themeName[m.theme] || '').toUpperCase())}${m.meta ? ` · ${esc(m.meta)}` : ''}</div></div>
      <button class="chk${w ? ' on' : ''}" data-toggle="${esc(m.id)}" title="${w ? 'Unmark' : 'Mark watched'}" aria-pressed="${w}" aria-label="Watched: ${esc(m.title)}">✓</button>`;
  };
  function renderList() {
    const items = ordered.filter(matches);
    listEl.innerHTML = items.map((m) => `<div class="lrow${isWatched(m) ? ' done' : ''}" data-open="${esc(m.id)}" tabindex="0">${rowInner(m)}</div>`).join('');
    noneEl.hidden = items.length > 0;
    reveal(listEl.querySelectorAll('.lrow'));
  }

  // fade/rise items in as they come into view (including when their pane slides in)
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { const t = en.target; t.classList.add('in'); io.unobserve(t); setTimeout(() => { t.style.transitionDelay = ''; }, 1100); } }), { rootMargin: '0px 0px -4% 0px' })
    : null;
  function reveal(nodes) {
    nodes.forEach((el, i) => {
      if (!io) { el.classList.add('in'); return; }
      el.style.transitionDelay = `${Math.min(i % 8, 7) * 45}ms`;
      io.observe(el);
    });
  }

  function renderBrowse() { renderProgress(); renderList(); renderWall(); }

  // One movie changed: update just its row and poster in place. Nothing else moves.
  function patchMovie(id) {
    const m = byId[id]; if (!m) return;
    const w = isWatched(m);
    const row = listEl.querySelector(`.lrow[data-open="${CSS.escape(id)}"]`);
    if (row) {
      row.classList.toggle('done', w);
      const c = row.querySelector('.chk');
      c.classList.toggle('on', w); c.title = w ? 'Unmark' : 'Mark watched'; c.setAttribute('aria-pressed', String(w));
    }
    const tile = wallEl.querySelector(`.tile[data-open="${CSS.escape(id)}"]`);
    if (tile) { tile.classList.toggle('done', w); tile._html = tileInner(m); tile.innerHTML = tile._html; }
    renderProgress();
  }

  /* switching views: List | Book | Wall sit side by side and the track glides between them */
  const edgeL = document.getElementById('edgeL'), edgeR = document.getElementById('edgeR');
  const LABEL = { list: 'LIST', book: 'BOOK', wall: 'WALL' };
  // "Check out the wall!" note: only until this device has opened the Wall once
  const wallSeen = () => { try { return localStorage.getItem('wallSeen') === '1' || localStorage.getItem('view') === 'wall'; } catch { return true; } };
  function markWallSeen() {
    try { localStorage.setItem('wallSeen', '1'); } catch {}
    document.body.classList.remove('hint-wall');
  }
  function setView(v, { push = true, animate = true } = {}) {
    if (!ORDER.includes(v)) v = 'book';
    const i = ORDER.indexOf(v);
    currentView = v;
    document.body.classList.toggle('browsing', v !== 'book');
    document.body.dataset.view = v;
    track.classList.toggle('instant', !animate);
    track.style.transform = `translate3d(${-i * 100}vw,0,0)`;
    if (!animate) { void track.offsetWidth; requestAnimationFrame(() => track.classList.remove('instant')); }
    Object.entries(panes).forEach(([k, el]) => { el.inert = k !== v; });
    zoomEl.hidden = v !== 'wall';
    document.querySelectorAll('.views button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    const left = ORDER[i - 1], right = ORDER[i + 1];
    edgeL.hidden = !left; edgeR.hidden = !right;
    if (left) { document.getElementById('edgeLl').textContent = LABEL[left]; edgeL.dataset.go = left; }
    if (right) { document.getElementById('edgeRl').textContent = LABEL[right]; edgeR.dataset.go = right; }
    if (push) history.replaceState(null, '', v === 'book' ? location.pathname : `#${v}`);
    try { localStorage.setItem('view', v); } catch {}
    if (v === 'wall') markWallSeen();
  }
  document.querySelector('.views').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view);
  });
  document.querySelectorAll('[data-go-view]').forEach((b) => { b.onclick = () => setView(b.dataset.goView); });
  edgeL.onclick = () => setView(edgeL.dataset.go);
  edgeR.onclick = () => setView(edgeR.dataset.go);

  /* filter bars: List and Wall share one set of filters (their two bars stay in sync); the Contents page has its own */
  const scopes = { browse: filters, toc: tocFilters };
  function applyFilters(scope) {
    const f = scopes[scope];
    document.querySelectorAll(`.fbar[data-scope="${scope}"]`).forEach((bar) => {
      bar.querySelectorAll('[data-status]').forEach((x) => x.classList.toggle('on', x.dataset.status === f.status));
      bar.querySelector('select').value = f.theme;
      const inp = bar.querySelector('input');
      if (inp !== document.activeElement && inp.value.trim().toLowerCase() !== f.q) inp.value = f.q;
    });
    if (scope === 'toc') renderToc();
    else { renderList(); renderWall(); }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.fbar [data-status]'); if (!b) return;
    const scope = b.closest('.fbar').dataset.scope;
    scopes[scope].status = b.dataset.status;
    applyFilters(scope);
  });
  document.addEventListener('change', (e) => {
    if (!e.target.matches('.fbar select')) return;
    const scope = e.target.closest('.fbar').dataset.scope;
    scopes[scope].theme = e.target.value;
    applyFilters(scope);
  });
  const qTimers = {};
  document.addEventListener('input', (e) => {
    if (!e.target.matches('.fbar input[type="search"]')) return;
    const inp = e.target, scope = inp.closest('.fbar').dataset.scope;
    clearTimeout(qTimers[scope]);
    qTimers[scope] = setTimeout(() => { scopes[scope].q = inp.value.trim().toLowerCase(); applyFilters(scope); }, 120);
  });

  [listPane, wallPane].forEach((pane) => pane.addEventListener('click', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) {
      const id = t.dataset.toggle;
      save(id, { date: entryOf(id).date ? null : todayISO(), note: entryOf(id).note });
      return;
    }
    const o = e.target.closest('[data-open]'); if (o) openPeek(o.dataset.open, o.querySelector('.thumb') || o);
  }));
  listPane.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const o = e.target.closest('.lrow[data-open]'); if (o && e.target === o) openPeek(o.dataset.open, o.querySelector('.thumb'));
  });

  addEventListener('resize', () => { if (colsNow() !== renderedCols) renderWall({ animate: false }); });

  /* ---------- pop-forward: a movie's two diary pages over the blurred List/Wall ---------- */
  const peek = document.getElementById('peek');
  const peekSpread = document.getElementById('peekSpread');
  const peekPrev = document.getElementById('peekPrev'), peekNext = document.getElementById('peekNext');
  let peekId = null;
  const peekOpen = () => !peek.hidden;
  const POP = 'cubic-bezier(.2,.85,.25,1)';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;

  function peekSize() {
    const stacked = innerWidth < 760;
    let pageW;
    if (stacked) pageW = Math.min(innerWidth - 88, 440);
    else pageW = Math.min(innerHeight * 0.78, (Math.min(innerWidth - 200, 1200) / 2) / 0.71) * 0.71;
    peekSpread.classList.toggle('stacked', stacked);
    peekSpread.style.setProperty('--pw', `${pageW}px`);
    peekSpread.style.fontSize = `${pageW / 23}px`;
  }
  const peekSeq = () => ordered.filter(matches);   // the popup steps through what the List/Wall is showing
  const sourceFor = (id) => {
    const el = panes[currentView].querySelector(`[data-open="${CSS.escape(id)}"]`);
    return el ? (el.querySelector('.thumb') || el) : null;
  };
  function fillPeek(id) {
    const m = byId[id], p = pageOfMovie[id];
    peekSpread.innerHTML = `<div class="ppage">${movieLeft(m)(p)}</div><div class="ppage">${movieRight(m)(p + 1)}</div>`;
    peekId = id;
    renderEntry(id);
    const s = peekSeq(), i = s.findIndex((x) => x.id === id);
    peekPrev.disabled = i <= 0;
    peekNext.disabled = i < 0 || i >= s.length - 1;
  }
  // transform that makes the spread sit exactly on top of the clicked poster
  function fromRect(src) {
    const a = src.getBoundingClientRect(), b = peekSpread.getBoundingClientRect();
    const k = Math.min(a.width / b.width, a.height / b.height);
    return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${k})`;
  }
  function openPeek(id, src) {
    peek.hidden = false;
    peek.scrollTop = 0;
    peekSize();
    fillPeek(id);
    panes[currentView].inert = true;
    void peek.offsetWidth;
    peek.classList.add('open');
    if (!reduced() && src) {
      peekSpread.animate([{ transform: fromRect(src), opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: POP });
    }
    document.getElementById('peekClose').focus({ preventScroll: true });
  }
  let closing = false;
  async function closePeek() {
    if (!peekOpen() || closing) return;
    closing = true;
    const id = peekId, src = sourceFor(id);
    const r = src && src.getBoundingClientRect();
    const srcVisible = r && r.bottom > 0 && r.top < innerHeight;
    peek.classList.remove('open');
    if (!reduced()) {
      const anim = peekSpread.animate(
        srcVisible ? [{ transform: 'none', opacity: 1 }, { transform: fromRect(src), opacity: 0 }]
                   : [{ transform: 'none', opacity: 1 }, { transform: 'scale(.92)', opacity: 0 }],
        { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      await anim.finished.catch(() => {});
      anim.cancel();
    }
    peek.hidden = true;
    peekSpread.innerHTML = '';
    peekId = null;
    panes[currentView].inert = false;
    renderEntry(id);                 // keep the book's copy of the page in sync
    closing = false;
  }
  async function stepPeek(d) {
    const s = peekSeq(), i = s.findIndex((x) => x.id === peekId), next = s[i + d];
    if (!next) return;
    if (!reduced()) {
      await peekSpread.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d * 60}px)`, opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished;
    }
    fillPeek(next.id);
    peekSpread.getAnimations().forEach((a) => a.cancel());
    if (!reduced()) peekSpread.animate([{ transform: `translateX(${d * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: POP });
    const el = panes[currentView].querySelector(`[data-open="${CSS.escape(next.id)}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }
  peekPrev.onclick = () => stepPeek(-1);
  peekNext.onclick = () => stepPeek(1);
  document.getElementById('peekClose').onclick = closePeek;
  peek.addEventListener('click', (e) => { if (e.target === peek || e.target.classList.contains('peek-stage')) closePeek(); });
  addEventListener('resize', () => { if (peekOpen()) peekSize(); });

  renderBrowse();
  // first visit opens on the book; after that each device comes back to the view it used last
  setView(location.hash.slice(1) || localStorage.getItem('view') || 'book', { push: !location.hash, animate: false });
  // fade the note in after the cover has had a moment on its own
  if (!wallSeen()) setTimeout(() => { if (!wallSeen()) document.body.classList.add('hint-wall'); }, 3000);
  addEventListener('hashchange', () => setView(location.hash.slice(1) || 'book', { push: false }));

  /* ---------- load saved data ---------- */
  (async () => {
    try {
      const r = await api('/api/entries');
      if (r.ok) { state.entries = r.data.entries || {}; renderAll(); renderBrowse(); if (tocFiltered()) renderToc(); }
    } catch { /* offline / static preview: show the book without saved data */ }
    loadWatch(ordered);
  })();
})();
