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
  // alphabetical by title, ignoring a leading "The", "A" or "An" (so The Matrix sits under M);
  // the theme is only a label
  const sortKey = (t) => t.replace(/^(the|a|an)\s+/i, '').toLowerCase();
  const ordered = movies.slice().sort((x, y) => sortKey(x.title).localeCompare(sortKey(y.title), 'en', { numeric: true }));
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

  /* ---------- shared: search TMDB for any movie (suggestions and polls) ---------- */
  const movieOf = Object.fromEntries(ordered.map((m) => [m.id, m]));
  const listByTmdb = Object.fromEntries(ordered.filter((m) => m.tmdb).map((m) => [m.tmdb, m]));
  const posterUrl = (p, size = 'w185') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : '');
  const thumb = (info) => `<span class="p-thumb" style="${info.poster ? `background-image:url('${encodeURI(info.poster)}')` : ''}">${info.poster ? '' : esc((info.title || '?').slice(0, 1))}</span>`;
  const searchCache = {};  // query -> Promise of TMDB results
  const searchTmdb = (q) => {
    q = q.trim().toLowerCase();
    if (!searchCache[q]) {
      searchCache[q] = fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : { results: [] })).then((d) => d.results || [])
        .catch(() => { delete searchCache[q]; return []; });
    }
    return searchCache[q];
  };
  // a search box that waits for typing to pause, and only shows the answer for the latest query
  function liveSearch(onResults) {
    let timer = 0;
    let seq = 0;
    return (q) => {
      clearTimeout(timer);
      const mine = ++seq;
      if (q.trim().length < 2) { onResults(q, null); return; }
      onResults(q, undefined);  // searching…
      timer = setTimeout(async () => {
        const hits = await searchTmdb(q);
        if (mine === seq) onResults(q, hits);
      }, 300);
    };
  }

  /* ---------- suggestions: anyone suggests a movie; James picks which go in the diary ---------- */
  const sugModal = document.getElementById('suggestModal');
  const sugList = document.getElementById('sugList');
  const sugInput = document.getElementById('sugInput');
  const sugMsg = document.getElementById('sugMsg');
  const sugResults = document.getElementById('sugResults');
  let suggestions = null;
  let sugHits = [];
  // Two tabs: ideas still waiting, and the ones that made it onto our list. A suggestion moves over
  // by itself once its movie is in movies.js (matched by TMDB id, or by title if it was just typed).
  const sugTabs = document.getElementById('sugTabs');
  let sugTab = 'new';
  const listByTitle = Object.fromEntries(ordered.map((m) => [m.title.toLowerCase(), m]));
  const madeIt = (s) => Boolean(s.tmdb ? listByTmdb[s.tmdb] : listByTitle[s.title.toLowerCase()]);
  function renderSuggestions() {
    const all = suggestions || [];
    const added = all.filter(madeIt);
    const waiting = all.filter((s) => !madeIt(s));
    const count = (l) => (suggestions ? ` (${l.length})` : '');
    sugTabs.innerHTML = [['new', `Suggested${count(waiting)}`], ['added', `Now on our list${count(added)}`]]
      .map(([k, t]) => `<button type="button" data-sugtab="${k}" class="${sugTab === k ? 'on' : ''}" aria-pressed="${sugTab === k}">${t}</button>`).join('');
    if (!suggestions) { sugList.innerHTML = '<li class="empty-act">Loading…</li>'; return; }
    const isAdded = sugTab === 'added';
    const rows = isAdded ? added : waiting;
    if (!rows.length) {
      sugList.innerHTML = `<li class="empty-act">${isAdded ? 'None yet. Suggestions show up here once they’re added.' : all.length ? 'No new suggestions. Got another idea?' : 'No suggestions yet. Be the first!'}</li>`;
      return;
    }
    sugList.innerHTML = rows.map((s) => `<li>
        <div class="sug-row">${thumb({ title: s.title, poster: posterUrl(s.poster, 'w92') })}<span class="sug-t">${esc(s.title)}${s.year ? ` <em>${esc(s.year)}</em>` : ''}</span>
          ${isAdded ? '<span class="sug-in">✓ Added</span>' : `<span class="sug-when">${esc(ago(s.at))}</span>
          <button class="sug-x" data-remove="${s.id}" aria-label="Remove ${esc(s.title)}" title="Remove">✕</button>`}</div>
      </li>`).join('');
  }
  async function loadSuggestions() {
    const r = await api('/api/suggestions');
    if (r.ok) suggestions = r.data.suggestions || [];
    else if (!suggestions) suggestions = [];
    renderSuggestions();
  }
  const say = (t, err = false) => { sugMsg.textContent = t; sugMsg.classList.toggle('err', err); };
  const sugSearch = liveSearch((q, hits) => {
    sugResults.hidden = hits === null;
    if (hits === null) { sugHits = []; sugResults.innerHTML = ''; return; }
    if (hits === undefined) { sugHits = []; sugResults.innerHTML = '<li class="p-empty">Searching…</li>'; return; }
    sugHits = hits;
    const typed = q.trim().replace(/\s+/g, ' ');
    sugResults.innerHTML = hits.map((h, i) => {
      const onList = listByTmdb[h.tmdb];
      return `<li><button type="button" class="p-res ${onList ? 'added' : ''}" data-sug="${i}" ${onList ? 'disabled' : ''}>${thumb({ title: h.title, poster: posterUrl(h.poster, 'w92') })}
        <span class="p-rt">${esc(h.title)}${h.year ? ` <em>${esc(h.year)}</em>` : ''}${onList ? ' <span class="p-tag">already on our list</span>' : ''}</span>
        <span class="p-plus">${onList ? '✓' : '+'}</span></button></li>`;
    }).join('') + `<li><button type="button" class="p-res typed" data-sug="typed"><span class="p-thumb">“</span><span class="p-rt">Just suggest “${esc(typed)}”</span><span class="p-plus">+</span></button></li>`;
  });
  const openSuggest = () => {
    say(''); sugInput.value = ''; sugSearch(''); sugTab = 'new';
    sugModal.classList.add('open'); renderSuggestions(); loadSuggestions(); setTimeout(() => sugInput.focus(), 50);
  };
  const closeSuggest = () => sugModal.classList.remove('open');
  async function addSuggestion(pick, btn) {
    const title = (pick.title || '').replace(/\s+/g, ' ').trim();
    if (!title) { say('Type a movie title first.', true); return; }
    if (pick.tmdb && listByTmdb[pick.tmdb]) { say(`${title} is already on our list.`, true); return; }
    if (btn) btn.disabled = true;
    const r = await api('/api/suggestions', { method: 'POST', body: JSON.stringify(pick) });
    if (btn) btn.disabled = false;
    if (!r.ok) { say(r.data.error || 'Couldn’t add that. Try again.', true); return; }
    sugInput.value = ''; sugSearch('');
    say(`Added “${title}”. Thanks!`);
    suggestions = [r.data.suggestion, ...(suggestions || [])];
    sugTab = 'new';
    renderSuggestions();
    activityStale = true;
  }
  document.getElementById('suggestBtn').onclick = openSuggest;
  document.getElementById('sugClose').onclick = closeSuggest;
  sugInput.addEventListener('input', () => { say(''); sugSearch(sugInput.value); });
  document.getElementById('sugForm').addEventListener('submit', (e) => {
    e.preventDefault();
    addSuggestion({ title: sugInput.value }, e.target.querySelector('button'));
  });
  sugModal.addEventListener('click', async (e) => {
    if (e.target === sugModal) { closeSuggest(); return; }
    const tab = e.target.closest('[data-sugtab]');
    if (tab) { sugTab = tab.dataset.sugtab; renderSuggestions(); sugTabs.querySelector('.on').focus(); return; }
    const pick = e.target.closest('[data-sug]');
    if (pick) {
      const h = pick.dataset.sug === 'typed' ? { title: sugInput.value } : sugHits[Number(pick.dataset.sug)];
      if (h) addSuggestion(h.tmdb ? { title: h.title, tmdb: h.tmdb, year: h.year, poster: h.poster } : { title: h.title }, pick);
      return;
    }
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

  /* ---------- polls: ranked-choice votes on what to watch ----------
     The host starts one, picks how many movies everyone ranks, and texts the link around.
     One vote per device, no changing it, names optional. Results stay hidden until the host reveals them,
     then play back round by round. */
  const pollModal = document.getElementById('pollModal');
  const pollCard = document.getElementById('pollCard');
  const pollLink = (id) => `${location.origin}/?poll=${id}`;
  const store = {
    get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const randomKey = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  const voterKey = () => { let k = store.get('voterKey'); if (!/^[a-z0-9]{16,40}$/.test(k)) { k = randomKey(24); store.set('voterKey', k); } return k; };
  const ownerKey = (id) => store.get(`pollOwner:${id}`);
  const yearOf = (m) => (m.meta || '').slice(0, 4);
  // everything we know about a poll option, whether it's on our list or not
  function optInfo(o) {
    const m = o.movieId && movieOf[o.movieId];
    if (m) return { ...m, year: yearOf(m), onList: true };
    return { title: o.title, poster: posterUrl(o.poster, 'w342'), year: o.year || '', meta: o.year || '', summary: o.summary || '', tmdb: o.tmdb, onList: false };
  }
  const pollDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  let poll = null;        // the open poll, as the server shows it
  let ranking = [];       // option ids in the order this person tapped them
  let draft = null;       // the poll being made: { title, options, rank, tab, q }
  let playRun = 0;        // bumps to stop a results animation when the screen changes
  const show = (html) => { playRun++; pollCard.innerHTML = html; pollCard.scrollTop = 0; };
  const pmsg = (t, err = true) => { const el = pollCard.querySelector('.p-msg'); if (el) { el.textContent = t; el.classList.toggle('err', err); } };
  const pollApi = (path, opts = {}) => api(path, { ...opts, headers: { 'X-Voter': voterKey(), ...(opts.headers || {}) } });

  function openPolls(id) {
    pollModal.classList.add('open');
    if (id) openPoll(id); else showPollList();
  }
  function closePolls() {
    playRun++;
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
    ul.innerHTML = polls.length ? polls.map((p) => `<li><button type="button" class="p-row" data-poll="${esc(p.id)}">
        <span class="p-rt">${esc(p.title)}</span>
        <span class="p-rm"><span class="p-state ${p.closedAt ? 'closed' : ''}">${p.closedAt ? 'Results in' : 'Voting'}</span> ${plural(p.movies, 'movie')} · ${plural(p.votes, 'vote')} · ${esc(pollDate(p.at))}</span>
      </button></li>`).join('') : '<li class="empty-act">No polls yet. Start the first one!</li>';
  }

  // ----- making a poll -----
  function showCreate() {
    if (!draft) draft = { title: '', options: [], rank: 0, tab: 'list', q: '' };
    show(`<h2>Start a poll</h2>
      <input class="p-in" id="pTitle" maxlength="80" placeholder="Poll name, like “Friday movie night”" value="${esc(draft.title)}" aria-label="Poll name">
      <div class="p-picked"></div>
      <div class="p-tabs" role="tablist">
        <button type="button" data-tab="list" class="${draft.tab === 'list' ? 'on' : ''}">From our list</button>
        <button type="button" data-tab="other" class="${draft.tab === 'other' ? 'on' : ''}">Any other movie</button>
      </div>
      <input class="p-in p-find" id="pFind" autocomplete="off" value="${esc(draft.q)}" placeholder="${draft.tab === 'list' ? `Search our ${movies.length} movies` : 'Search for any movie'}" aria-label="Search movies">
      ${draft.tab === 'list' ? '<button type="button" class="p-random" data-act="random">+ Add a random movie from our list</button>' : ''}
      <ul class="p-results"></ul>
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="list">Back</button><button type="button" class="primary" data-act="create">Create poll</button></div>`);
    renderPicked();
    renderResults();
  }
  const keyOf = (o) => (o.movieId ? `m:${o.movieId}` : o.tmdb ? `t:${o.tmdb}` : `n:${o.title.toLowerCase()}`);
  const inDraft = (o) => draft.options.some((x) => keyOf(x) === keyOf(o));
  // everyone ranks every movie by default, until the host picks a smaller number
  const clampRank = () => { const n = draft.options.length || 1; draft.rank = Math.max(1, Math.min(draft.rankSet ? draft.rank : n, n)); };
  function renderPicked() {
    const el = pollCard.querySelector('.p-picked');
    if (!el) return;
    const n = draft.options.length;
    clampRank();
    el.innerHTML = `<div class="p-h">In this poll <span>(${n})</span></div>${n ? `<ul class="p-chips">${draft.options.map((o, i) => `<li>${thumb(optInfo(o))}<span>${esc(o.title)}</span><button type="button" data-unpick="${i}" aria-label="Take ${esc(o.title)} out">✕</button></li>`).join('')}</ul>` : '<div class="p-none">No movies yet. Add some below.</div>'}
      ${n >= 2 ? `<div class="p-rankset"><span>Everyone ranks their top</span>
        <span class="p-step"><button type="button" data-rankstep="-1" ${draft.rank <= 1 ? 'disabled' : ''} aria-label="Fewer">−</button><b>${draft.rank}</b><button type="button" data-rankstep="1" ${draft.rank >= n ? 'disabled' : ''} aria-label="More">+</button></span>
        <span>of ${n}</span></div>` : ''}`;
  }
  const MAX_OPTIONS = 20;
  let shown = [];  // options offered in the results list right now
  function resultRow(o, idx) {
    const info = optInfo(o);
    const added = inDraft(o);
    return `<li><button type="button" class="p-res ${added ? 'added' : ''}" data-pick="${idx}">${thumb(info)}
      <span class="p-rt">${esc(info.title)}${info.year ? ` <em>${esc(info.year)}</em>` : ''}${info.onList && draft.tab === 'other' ? ' <span class="p-tag">on our list</span>' : ''}</span>
      <span class="p-plus">${added ? '✓' : '+'}</span></button></li>`;
  }
  let otherHits = null;  // TMDB results for the "Any other movie" tab (null: nothing typed, undefined: searching)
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
    if (otherHits === undefined) { shown = []; ul.innerHTML = '<li class="p-empty">Searching…</li>'; return; }
    const typed = { title: draft.q.trim().replace(/\s+/g, ' ') };
    shown = (otherHits || []).map((h) => (listByTmdb[h.tmdb] ? { movieId: listByTmdb[h.tmdb].id, title: listByTmdb[h.tmdb].title } : h));
    shown.push(typed);
    ul.innerHTML = shown.slice(0, -1).map(resultRow).join('')
      + `<li><button type="button" class="p-res typed ${inDraft(typed) ? 'added' : ''}" data-pick="${shown.length - 1}"><span class="p-thumb">“</span><span class="p-rt">Just add “${esc(typed.title)}”</span><span class="p-plus">${inDraft(typed) ? '✓' : '+'}</span></button></li>`;
  }
  // a surprise from our list: something we haven't watched and that isn't in the poll yet
  // (watched movies only come up once every unwatched one is in)
  function addRandom() {
    if (draft.options.length >= MAX_OPTIONS) { pmsg(`A poll can have up to ${MAX_OPTIONS} movies.`); return; }
    const free = ordered.filter((m) => !inDraft({ movieId: m.id }));
    const unseen = free.filter((m) => !isWatched(m));
    const from = unseen.length ? unseen : free;
    const m = from[Math.floor(Math.random() * from.length)];
    if (!m) { pmsg('Every movie on our list is already in.'); return; }
    draft.options.push({ movieId: m.id, title: m.title });
    renderPicked(); renderResults();
    pmsg(`Added “${m.title}”.`, false);
  }
  const pollSearch = liveSearch((q, hits) => { if (draft && draft.tab === 'other' && q === draft.q) { otherHits = hits; renderResults(); } });
  async function createPoll(btn) {
    draft.title = (pollCard.querySelector('#pTitle')?.value || '').trim();
    if (!draft.title) { pmsg('Give the poll a name first.'); pollCard.querySelector('#pTitle').focus(); return; }
    if (draft.options.length < 2) { pmsg('Add at least 2 movies.'); return; }
    clampRank();
    btn.disabled = true;
    const r = await api('/api/polls', { method: 'POST', body: JSON.stringify({ title: draft.title, options: draft.options, rankCount: draft.rank }) });
    btn.disabled = false;
    if (!r.ok) { pmsg(r.data.error || 'Couldn’t make the poll. Try again.'); return; }
    store.set(`pollOwner:${r.data.poll.id}`, r.data.ownerToken);
    draft = null;
    poll = r.data;
    showShare(true);
  }

  // ----- sharing -----
  function showShare(fresh = false) {
    const url = pollLink(poll.poll.id);
    show(`<h2>${fresh ? 'Poll ready!' : 'Share this poll'}</h2>
      <p>Text this link to everyone who’s voting. Each person ranks their top ${poll.poll.rankCount || 'picks'}. The results stay hidden until you reveal them.</p>
      <div class="p-link"><input readonly value="${esc(url)}" aria-label="Poll link"><button type="button" data-act="copy">Copy</button></div>
      ${navigator.share ? '<button type="button" class="p-new" data-act="share">Share…</button>' : ''}
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" class="primary" data-act="to-poll">${fresh ? 'Go vote' : 'Back to the poll'}</button></div>`);
  }

  // ----- one poll -----
  async function openPoll(id) {
    show('<h2>Loading…</h2><div class="actions"><button type="button" data-act="close">Close</button></div>');
    const r = await pollApi(`/api/polls/${encodeURIComponent(id)}`);
    if (!r.ok) {
      show(`<h2>Poll not found</h2><p>This poll may have been deleted. Check the link, or see the other polls.</p>
        <div class="actions"><button type="button" data-act="list">All polls</button><button type="button" class="primary" data-act="close">Close</button></div>`);
      return;
    }
    poll = r.data;
    routePoll();
  }
  function routePoll() {
    ranking = [];
    if (poll.poll.closedAt) showResults(true);
    else if (poll.voted) showWaiting();
    else showVote();
  }
  const need = () => poll.poll.rankCount || poll.poll.options.length;
  const kicker = () => `<div class="p-kick">${poll.poll.closedAt ? 'RESULTS' : 'VOTING OPEN'} · ${plural(poll.poll.options.length, 'MOVIE', 'MOVIES')} · ${plural(poll.votes, 'VOTE', 'VOTES')}</div>`;
  const hostBar = () => (ownerKey(poll.poll.id) && !poll.poll.closedAt ? `<div class="p-owner"><span>You’re the host. When everyone’s voted, reveal the results.</span>
      <button type="button" class="primary" data-act="reveal">End voting & reveal results</button><button type="button" class="danger" data-act="delete">Delete poll</button></div>`
    : ownerKey(poll.poll.id) ? '<div class="p-owner"><span>You’re the host.</span><button type="button" class="danger" data-act="delete">Delete poll</button></div>' : '');
  function votersLine() {
    if (!poll.votes) return 'Nobody has voted yet.';
    const named = poll.voters.filter(Boolean);
    const anon = poll.votes - named.length;
    const who = [...named.map(esc), ...(anon ? [`${anon} without a name`] : [])];
    return `Voted so far: ${who.join(', ')}.`;
  }

  function showVote() {
    const n = need();
    show(`${kicker()}<h2>${esc(poll.poll.title)}</h2>
      <p>Pick your top ${n === 1 ? 'movie' : n}${n > 1 ? ', favorite first. Tap them in order' : ''}. Tap <b>i</b> to read about a movie. Votes are final.</p>
      <ul class="p-opts">${poll.poll.options.map((o) => {
        const info = optInfo(o);
        return `<li><button type="button" class="p-opt" data-rank="${esc(o.id)}">
            <span class="p-post" style="${info.poster ? `background-image:url('${encodeURI(info.poster)}')` : ''}">${info.poster ? '' : `<span>${esc(info.title)}</span>`}<span class="p-badge"></span></span>
            <span class="p-ot">${esc(info.title)}</span>${info.year ? `<span class="p-oy">${esc(info.year)}</span>` : ''}
          </button><button type="button" class="p-info" data-info="${esc(o.id)}" aria-label="About ${esc(info.title)}">i</button></li>`;
      }).join('')}</ul>
      <div class="p-order"></div>
      <div class="p-namerow"><input class="p-in" id="pName" maxlength="30" placeholder="Your name (optional)" value="${esc(store.get('pollName'))}" aria-label="Your name, optional"></div>
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="list">All polls</button><button type="button" data-act="share-link">Share</button><button type="button" class="primary" data-act="cast">Vote</button></div>
      ${hostBar()}`);
    renderRanking();
    watchPoll();
  }
  function renderRanking() {
    const n = need();
    pollCard.querySelectorAll('.p-opt').forEach((b) => {
      const i = ranking.indexOf(b.dataset.rank);
      b.classList.toggle('ranked', i >= 0);
      b.classList.toggle('dim', i < 0 && ranking.length >= n);
      b.querySelector('.p-badge').textContent = i >= 0 ? String(i + 1) : '';
    });
    const el = pollCard.querySelector('.p-order');
    if (el) {
      const t = (id) => optInfo(poll.poll.options.find((o) => o.id === id)).title;
      el.innerHTML = `<span class="p-h">Your top ${n} <span>(${ranking.length} of ${n})</span></span> ${ranking.length
        ? `${ranking.map((id, i) => `<span class="p-o"><b>${i + 1}</b> ${esc(t(id))}</span>`).join('')} <button type="button" class="p-clear" data-act="clear">Clear</button>`
        : '<span class="p-none">Tap a movie to start.</span>'}`;
    }
    const cast = pollCard.querySelector('[data-act="cast"]');
    if (cast) cast.classList.toggle('waiting', ranking.length !== n);
  }
  async function castVote(btn) {
    const n = need();
    if (ranking.length !== n) { pmsg(`Pick ${n - ranking.length} more ${n - ranking.length === 1 ? 'movie' : 'movies'} first.`); return; }
    const name = (pollCard.querySelector('#pName')?.value || '').replace(/\s+/g, ' ').trim();
    btn.disabled = true;
    const r = await pollApi(`/api/polls/${poll.poll.id}`, { method: 'POST', body: JSON.stringify({ voter: voterKey(), name, ranking }) });
    btn.disabled = false;
    if (!r.ok) {
      pmsg(r.data.error || 'Couldn’t save your vote. Try again.');
      if (r.status === 409 && /already voted in/.test(r.data.error || '')) setTimeout(() => openPoll(poll.poll.id), 1500);
      return;
    }
    if (name) store.set('pollName', name);
    poll = r.data;
    ranking = [];
    showWaiting(true);
  }

  // after voting, until the host reveals the results
  function showWaiting(justVoted = false) {
    show(`${kicker()}<h2>${esc(poll.poll.title)}</h2>
      <div class="p-wait">
        <div class="p-wk">${justVoted ? 'YOUR VOTE IS IN' : 'YOU’VE VOTED'}</div>
        <p>The results stay secret until the host reveals them. Check back here, or wait for the host to tell you.</p>
        <p class="p-voters">${votersLine()}</p>
        <p class="p-live"><span class="p-dot"></span>The results will appear here on their own.</p>
      </div>
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="list">All polls</button><button type="button" data-act="share-link">Share</button></div>
      ${hostBar()}`);
    watchPoll();
  }

  // While someone is waiting (or voting), check the poll every few seconds: keep the vote count current,
  // and jump straight to the animated results the moment the host reveals them.
  let watchTimer = 0;
  function watchPoll() {
    clearTimeout(watchTimer);
    const run = playRun;
    const id = poll.poll.id;
    const tick = async () => {
      if (run !== playRun || !pollModal.classList.contains('open')) return;
      if (document.visibilityState === 'visible') {
        const r = await pollApi(`/api/polls/${id}`);
        if (run !== playRun || !pollModal.classList.contains('open')) return;
        if (r.ok) {
          const was = poll;
          poll = { ...r.data };
          if (poll.poll.closedAt) { showResults(true); return; }
          if (poll.votes !== was.votes) {
            const k = pollCard.querySelector('.p-kick'); if (k) k.outerHTML = kicker();
            const v = pollCard.querySelector('.p-voters'); if (v) v.innerHTML = votersLine();
          }
        }
      }
      watchTimer = setTimeout(tick, 4000);
    };
    watchTimer = setTimeout(tick, 4000);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && pollModal.classList.contains('open') && poll && !poll.poll.closedAt && pollCard.querySelector('.p-wait, .p-opts')) {
      clearTimeout(watchTimer); watchPoll();
    }
  });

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

  // ----- results: played back one round at a time, ending on the winner -----
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function showResults(animate = true) {
    const { result, ballots } = poll;
    const opt = Object.fromEntries(poll.poll.options.map((o) => [o.id, o]));
    const t = (id) => esc(optInfo(opt[id]).title);
    const list = (ids) => (ids.length > 2 ? `${ids.slice(0, -1).map(t).join(', ')}, and ${t(ids[ids.length - 1])}` : ids.map(t).join(' and '));
    const total = Math.max(1, ballots.length);
    const ids = poll.poll.options.map((o) => o.id);
    let finale;
    if (!ballots.length) finale = '<div class="p-win none"><div><div class="p-wk">NO VOTES</div><div class="p-wt small">Nobody voted in this poll.</div></div></div>';
    else if (result.winner) {
      const w = optInfo(opt[result.winner]);
      finale = `<div class="p-win">${w.poster ? `<span class="p-wp" style="background-image:url('${encodeURI(w.poster)}')"></span>` : ''}
        <div><div class="p-wk">THE WINNER</div><div class="p-wt">${esc(w.title)}</div></div></div>`;
    } else finale = `<div class="p-win"><div><div class="p-wk">IT’S A TIE</div><div class="p-wt small">${list(result.tie || [])}</div></div></div>`;
    show(`${kicker()}<h2>${esc(poll.poll.title)}</h2>
      <div class="p-stage">
        <div class="p-rh"><span class="p-rnum">${ballots.length ? 'Counting first choices…' : ''}</span></div>
        <div class="p-bars">
          <div class="p-half" title="More than half wins"><span>HALF</span></div>
          ${ids.map((id) => `<div class="p-bar" data-bar="${id}"><span class="p-bt">${t(id)}</span><span class="p-bw"><span></span></span><span class="p-bn">0</span></div>`).join('')}
        </div>
        <div class="p-note"></div>
      </div>
      <div class="p-finale">${finale}</div>
      ${ballots.length ? `<details class="p-ballots"><summary>Everyone’s ballots (${ballots.length})</summary><ul>${ballots.map((b) => `<li><b>${b.name ? esc(b.name) : '<i>No name</i>'}</b> ${b.ranking.map((id, i) => `<span>${i + 1}. ${t(id)}</span>`).join(' ')}</li>`).join('')}</ul></details>` : ''}
      <div class="actions"><button type="button" data-act="list">All polls</button>${ballots.length ? '<button type="button" data-act="replay">Replay</button><button type="button" data-act="video">Save as video</button>' : ''}<button type="button" class="primary" data-act="close">Done</button></div>
      ${hostBar()}`);
    playResults(animate && ballots.length, { result, total, list, t });
  }
  async function playResults(animate, { result, total, list, t }) {
    const run = playRun;
    const stage = pollCard.querySelector('.p-stage');
    const finale = pollCard.querySelector('.p-finale');
    const label = stage.querySelector('.p-rnum');
    const note = stage.querySelector('.p-note');
    const half = stage.querySelector('.p-half');
    const bar = (id) => stage.querySelector(`[data-bar="${id}"]`);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rounds = result.rounds;
    const gone = new Set();
    const paint = (rd, i) => {
      label.textContent = `Round ${i + 1} of ${rounds.length}`;
      stage.querySelector('.p-bars').style.setProperty('--f', String(rd.active / 2 / total));
      half.hidden = false;
      Object.keys(rd.counts).forEach((id) => {
        const b = bar(id);
        b.querySelector('.p-bw span').style.width = `${(rd.counts[id] / total) * 100}%`;
        b.querySelector('.p-bn').textContent = rd.counts[id];
      });
      // keep the leaders on top
      const order = Object.keys(rd.counts).sort((a, b) => rd.counts[b] - rd.counts[a]);
      order.forEach((id, k) => { bar(id).style.order = k; });
    };
    const noteFor = (rd, i) => {
      if (i === rounds.length - 1) {
        if (result.winner) return `${t(result.winner)} has ${rd.counts[result.winner]} of ${rd.active} ${rd.active === 1 ? 'vote' : 'votes'}, more than half. It wins!`;
        return 'Nobody can be knocked out without a tie, so it’s a tie.';
      }
      const low = Math.min(...Object.values(rd.counts));
      const tied = Object.keys(rd.counts).filter((id) => rd.counts[id] === low);
      return `Nobody has more than half. ${list(rd.out)} ${rd.out.length > 1 ? 'are' : 'is'} knocked out, and those votes move to each person’s next choice.${low > 0 && tied.length > rd.out.length ? ` (${list(tied)} tied for last; ${list(rd.out)} ranked lowest overall.)` : ''}`;
    };
    if (!animate || reduce) {
      rounds.forEach((rd) => rd.out.forEach((id) => gone.add(id)));
      const last = rounds[rounds.length - 1];
      if (last) { paint(last, rounds.length - 1); note.innerHTML = noteFor(last, rounds.length - 1); }
      gone.forEach((id) => bar(id).classList.add('gone'));
      if (result.winner) bar(result.winner).classList.add('win');
      finale.classList.add('in');
      return;
    }
    stage.classList.add('playing');
    // hold the bar area's height so the card doesn't jump as knocked-out rows drop away
    const barsEl = stage.querySelector('.p-bars');
    barsEl.style.minHeight = `${barsEl.offsetHeight}px`;
    await wait(500);
    for (let i = 0; i < rounds.length; i++) {
      if (run !== playRun) return;
      const rd = rounds[i];
      note.classList.remove('in');
      paint(rd, i);
      await wait(1300);
      if (run !== playRun) return;
      note.innerHTML = noteFor(rd, i);
      note.classList.add('in');
      if (i < rounds.length - 1) {
        rd.out.forEach((id) => bar(id).classList.add('out'));
        await wait(2200);
        if (run !== playRun) return;
        rd.out.forEach((id) => { bar(id).classList.add('gone'); gone.add(id); });
        await wait(500);
      }
    }
    if (result.winner) bar(result.winner).classList.add('win');
    await wait(900);
    if (run !== playRun) return;
    stage.classList.remove('playing');
    finale.classList.add('in');
    finale.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ----- results as a video, for people who missed the reveal -----
  // Draws the same round-by-round playback onto a canvas and records it (MP4 where the browser can, otherwise WebM).
  const W = 1080;
  const H = 1350;
  const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
  const lerp = (a, b, k) => a + (b - a) * k;
  const posterPath = (url) => ((url || '').match(/\/t\/p\/w\d+(\/[A-Za-z0-9_-]+\.(?:jpg|png))$/) || [])[1] || '';
  function loadImg(src) {
    return new Promise((res) => {
      if (!src) { res(null); return; }
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }
  function wrapLines(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    words.forEach((w) => {
      const tryLine = line ? `${line} ${w}` : w;
      if (ctx.measureText(tryLine).width > maxW && line) { lines.push(line); line = w; } else line = tryLine;
    });
    if (line) lines.push(line);
    return lines;
  }
  function fitText(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
    return `${s.trim()}…`;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // the timeline: each round fills in, its knocked-out movies turn red and drop away; the last ends on the winner
  function videoScript(result, total) {
    const rounds = result.rounds;
    const starts = [];
    let t = 0.6;
    rounds.forEach((rd, i) => { starts.push(t); t += i < rounds.length - 1 ? 4.6 : 7; });
    return { rounds, starts, duration: t, total };
  }
  function drawVideoFrame(ctx, time, d) {
    const { rounds, starts, total, names, notes, winner, tieText, posterImg, title } = d;
    // desk and paper
    ctx.fillStyle = '#120b09'; ctx.fillRect(0, 0, W, H);
    const px = 60; const py = 60;
    roundRect(ctx, px, py, W - 2 * px, H - 2 * py, 22); ctx.fillStyle = '#f1e8d7'; ctx.fill();
    roundRect(ctx, px + 18, py + 18, W - 2 * px - 36, H - 2 * py - 36, 12); ctx.strokeStyle = 'rgba(106,20,32,.35)'; ctx.lineWidth = 2; ctx.stroke();
    const L = 130; const R = W - 130;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#6a1420'; ctx.font = '600 24px Inter';
    ctx.fillText('THE FAMILY MOVIE DIARY · POLL RESULTS', L, 190);
    ctx.fillStyle = '#2b1d16'; ctx.font = '500 64px Fraunces';
    wrapLines(ctx, title, R - L).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, L, 270 + i * 72));

    let r = 0;
    while (r < rounds.length - 1 && time >= starts[r + 1]) r++;
    const rd = rounds[r];
    const lt = time - starts[r];
    const last = r === rounds.length - 1;
    const top = title.length > 26 ? 420 : 360;

    ctx.fillStyle = '#6b5546'; ctx.font = '600 24px Inter';
    if (time >= starts[0]) ctx.fillText(`ROUND ${r + 1} OF ${rounds.length}`, L, top);

    // bars
    const nameW = 300; const numW = 60;
    const bx = L + nameW + 20; const bw = R - numW - 20 - bx;
    const rowH = 66; const barsTop = top + 50;
    const prev = r > 0 ? rounds[r - 1] : null;
    const ids = Object.keys(rd.counts);
    const order = ids.slice().sort((a, b) => rd.counts[b] - rd.counts[a]);
    const prevOrder = prev ? ids.slice().sort((a, b) => prev.counts[b] - prev.counts[a]) : order;
    const grow = ease(lt / 1.1);
    const move = ease(lt / 0.7);
    // the "more than half" line
    const halfFrom = prev ? prev.active / 2 / total : rd.active / 2 / total;
    const hx = bx + bw * lerp(halfFrom, rd.active / 2 / total, grow);
    ctx.save();
    ctx.strokeStyle = 'rgba(106,20,32,.6)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(hx, barsTop - 14); ctx.lineTo(hx, barsTop + ids.length * rowH - 10); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#6a1420'; ctx.font = '600 18px Inter'; ctx.textAlign = 'center';
    ctx.fillText('HALF', hx, barsTop - 22); ctx.textAlign = 'left';
    const outAt = 1.5; const dropAt = 3.9;
    ids.forEach((id) => {
      const y = barsTop + lerp(prevOrder.indexOf(id), order.indexOf(id), move) * rowH;
      const isOut = !last && rd.out.includes(id) && lt >= outAt;
      const alpha = isOut ? 1 - ease((lt - dropAt) / 0.5) : 1;
      if (alpha <= 0) return;
      const from = prev ? prev.counts[id] : 0;
      const n = lerp(from, rd.counts[id], grow);
      const isWin = last && winner && id === winner.id && lt >= outAt;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isOut ? '#b02a2a' : '#2b1d16'; ctx.font = `${isWin ? 600 : 400} 34px Fraunces`;
      const label = fitText(ctx, names[id], nameW);
      ctx.fillText(label, L, y + 36);
      if (isOut) { const tw = ctx.measureText(label).width; ctx.fillRect(L, y + 24, tw, 3); }
      roundRect(ctx, bx, y + 12, bw, 30, 15); ctx.fillStyle = 'rgba(43,29,22,.09)'; ctx.fill();
      if (n > 0.01) { roundRect(ctx, bx, y + 12, Math.max(30, (bw * n) / total), 30, 15); ctx.fillStyle = isOut ? '#b02a2a' : isWin ? '#6a1420' : '#d9b15f'; ctx.fill(); }
      ctx.fillStyle = '#6b5546'; ctx.font = '600 30px Inter'; ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(n)), R, y + 38); ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    });

    // what happened this round
    const noteY = barsTop + ids.length * rowH + 40;
    const noteA = ease((lt - outAt) / 0.4) * (last ? 1 : 1 - ease((lt - 4.3) / 0.3));
    if (noteA > 0) {
      ctx.globalAlpha = noteA; ctx.fillStyle = '#2b1d16'; ctx.font = 'italic 400 30px Inter';
      wrapLines(ctx, notes[r], R - L).slice(0, 4).forEach((ln, i) => ctx.fillText(ln, L, noteY + i * 42));
      ctx.globalAlpha = 1;
    }

    // the winner card
    if (last) {
      const k = ease((lt - 2.8) / 0.7);
      if (k > 0) {
        const cardH = 330; const cy = H - py - 60 - cardH + (1 - k) * 40;
        ctx.globalAlpha = k;
        roundRect(ctx, L - 10, cy, R - L + 20, cardH, 18); ctx.fillStyle = '#fffaf0'; ctx.fill();
        ctx.strokeStyle = 'rgba(106,20,32,.35)'; ctx.lineWidth = 2; ctx.stroke();
        let tx = L + 30;
        if (posterImg) { ctx.drawImage(posterImg, L + 20, cy + 25, 187, 280); tx = L + 240; }
        ctx.fillStyle = '#6a1420'; ctx.font = '600 26px Inter';
        ctx.fillText(winner ? 'THE WINNER' : 'IT’S A TIE', tx, cy + 120);
        ctx.fillStyle = '#2b1d16'; ctx.font = `500 ${winner ? 58 : 40}px Fraunces`;
        wrapLines(ctx, winner ? winner.title : tieText, R - tx - 10).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, tx, cy + 185 + i * (winner ? 64 : 48)));
        ctx.globalAlpha = 1;
      }
    }
  }

  // fast path: encode every frame as quickly as the device can (WebCodecs + mp4-muxer), a few seconds total
  async function encodeFast(canvas, ctx, d, onProgress, run) {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    let config = null;
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42003e']) {
      const c = { codec, width: W, height: H, bitrate: 4000000, framerate: 30 };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { config = c; break; } } catch { /* try the next */ }
    }
    if (!config) return null;
    const { Muxer, ArrayBufferTarget } = await import('/js/vendor/mp4-muxer.mjs');
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H }, fastStart: 'in-memory' });
    let failed = null;
    const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failed = e; } });
    enc.configure(config);
    const fps = 30;
    const frames = Math.ceil((d.duration + 0.5) * fps);
    for (let f = 0; f < frames; f++) {
      if (run !== playRun || failed) { try { enc.close(); } catch { /* closed */ } return failed ? null : 'cancelled'; }
      drawVideoFrame(ctx, Math.min(f / fps, d.duration), d);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((f * 1e6) / fps), duration: Math.round(1e6 / fps) });
      enc.encode(frame, { keyFrame: f % 60 === 0 });
      frame.close();
      if (enc.encodeQueueSize > 8) await new Promise((r) => enc.addEventListener('dequeue', r, { once: true }));
      if (f % 15 === 0) { onProgress(f / frames); await new Promise((r) => setTimeout(r, 0)); }
    }
    await enc.flush();
    enc.close();
    if (failed) return null;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }
  // slow fallback for browsers without WebCodecs: record the canvas while it plays in real time
  async function encodeRealtime(canvas, ctx, d, onProgress, run) {
    const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const type = window.MediaRecorder && canvas.captureStream && types.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return null;
    const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 5000000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise((res) => { rec.onstop = res; });
    drawVideoFrame(ctx, 0, d);
    rec.start(250);
    const t0 = performance.now();
    await new Promise((res) => {
      const tick = () => {
        if (run !== playRun) { res(); return; }
        const t = (performance.now() - t0) / 1000;
        drawVideoFrame(ctx, Math.min(t, d.duration), d);
        onProgress(t / d.duration);
        if (t >= d.duration + 0.3) res(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    rec.stop();
    await done;
    if (run !== playRun) return 'cancelled';
    return new Blob(chunks, { type: type.split(';')[0] });
  }

  async function makeVideo() {
    const { result, ballots } = poll;
    if (!ballots || !ballots.length) return;
    show(`<h2>Making the video…</h2><p>Just a moment.</p>
      <div class="p-prog"><span></span></div>
      <div class="actions"><button type="button" data-act="video-cancel">Cancel</button></div>`);
    const run = playRun;
    const bar = pollCard.querySelector('.p-prog span');
    const onProgress = (k) => { if (bar) bar.style.width = `${Math.min(100, k * 100)}%`; };
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    await Promise.all(['500 64px Fraunces', '400 34px Fraunces', '600 34px Fraunces', '600 24px Inter', 'italic 400 30px Inter'].map((f) => document.fonts.load(f).catch(() => {})));

    const opt = Object.fromEntries(poll.poll.options.map((o) => [o.id, o]));
    const names = Object.fromEntries(poll.poll.options.map((o) => [o.id, optInfo(o).title]));
    const listTxt = (ids) => (ids.length > 2 ? `${ids.slice(0, -1).map((i) => names[i]).join(', ')}, and ${names[ids[ids.length - 1]]}` : ids.map((i) => names[i]).join(' and '));
    const notes = result.rounds.map((rd, i) => {
      if (i === result.rounds.length - 1) return result.winner ? `${names[result.winner]} has ${rd.counts[result.winner]} of ${rd.active} votes, more than half. It wins!` : 'Nobody can be knocked out without a tie, so it’s a tie.';
      return `Nobody has more than half. ${listTxt(rd.out)} ${rd.out.length > 1 ? 'are' : 'is'} knocked out, and those votes move to each person’s next choice.`;
    });
    const win = result.winner ? { id: result.winner, title: names[result.winner] } : null;
    const path = win ? posterPath(optInfo(opt[win.id]).poster) : '';
    const posterImg = await loadImg(path ? `/api/img?s=w342&p=${encodeURIComponent(path)}` : '');
    const d = { ...videoScript(result, Math.max(1, ballots.length)), names, notes, winner: win, tieText: listTxt(result.tie || []), posterImg, title: poll.poll.title };

    let blob = null;
    try { blob = await encodeFast(canvas, ctx, d, onProgress, run); } catch { blob = null; }
    if (blob === 'cancelled' || run !== playRun) return;
    if (!blob) {
      const p = pollCard.querySelector('p');
      if (p) p.textContent = 'This browser makes the video by playing it once (about 20 seconds). Keep this screen open.';
      blob = await encodeRealtime(canvas, ctx, d, onProgress, run);
      if (blob === 'cancelled' || run !== playRun) return;
      if (!blob) { showResults(false); pmsg('This browser can’t make videos. Try Chrome or Safari.'); return; }
    }
    const ext = blob.type === 'video/mp4' ? 'mp4' : 'webm';
    const name = `${poll.poll.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'poll'}-results.${ext}`;
    const file = new File([blob], name, { type: blob.type });
    const url = URL.createObjectURL(blob);
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    makeVideo.file = file;
    show(`<h2>Your video is ready</h2><p>${canShare ? 'Send it straight from here, or save it.' : 'It’s downloading now. Send it to whoever missed the reveal.'}</p>
      <video class="p-vidout" src="${url}" controls playsinline muted></video>
      <div class="p-msg" role="status"></div>
      <div class="actions"><button type="button" data-act="video-back">Back to results</button>
        <a class="p-dl" href="${url}" download="${esc(name)}">Save video</a>
        ${canShare ? '<button type="button" class="primary" data-act="video-share">Send video</button>' : ''}</div>`);
    if (!canShare) pollCard.querySelector('.p-dl').click();
  }

  async function hostAction(kind, btn) {
    const id = poll.poll.id;
    const headers = { 'X-Owner': ownerKey(id) };
    if (kind === 'delete') {
      if (!confirm(`Delete “${poll.poll.title}” and all its votes? This can’t be undone.`)) return;
      btn.disabled = true;
      const r = await api(`/api/polls/${id}`, { method: 'DELETE', headers });
      if (!r.ok) { btn.disabled = false; pmsg(r.data.error || 'Couldn’t delete it. Try again.'); return; }
      showPollList();
      return;
    }
    if (!confirm(`End voting and reveal the results to everyone? ${poll.votes} ${poll.votes === 1 ? 'person has' : 'people have'} voted. This can’t be undone.`)) return;
    btn.disabled = true;
    const r = await pollApi(`/api/polls/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ reveal: true }) });
    btn.disabled = false;
    if (!r.ok) { pmsg(r.data.error || 'Couldn’t do that. Try again.'); return; }
    poll = r.data;
    showResults(true);
  }

  document.getElementById('pollBtn').onclick = () => openPolls();
  pollModal.addEventListener('click', async (e) => {
    if (e.target === pollModal) { closePolls(); return; }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.poll) { openPoll(b.dataset.poll); return; }
    if (b.dataset.tab) {
      draft.title = pollCard.querySelector('#pTitle').value; draft.tab = b.dataset.tab; draft.q = ''; otherHits = null;
      showCreate(); pollCard.querySelector('#pFind').focus(); return;
    }
    if (b.dataset.pick !== undefined) {
      const o = shown[Number(b.dataset.pick)];
      if (!o) return;
      if (inDraft(o)) draft.options = draft.options.filter((x) => keyOf(x) !== keyOf(o));
      else if (draft.options.length >= MAX_OPTIONS) { pmsg(`A poll can have up to ${MAX_OPTIONS} movies.`); return; }
      else draft.options.push(o);
      pmsg('');
      renderPicked(); renderResults();
      return;
    }
    if (b.dataset.unpick !== undefined) { draft.options.splice(Number(b.dataset.unpick), 1); renderPicked(); renderResults(); return; }
    if (b.dataset.rankstep) { draft.rank += Number(b.dataset.rankstep); draft.rankSet = true; renderPicked(); return; }
    if (b.dataset.rank) {
      const id = b.dataset.rank;
      if (ranking.includes(id)) ranking = ranking.filter((x) => x !== id);
      else if (ranking.length >= need()) { pmsg(`You’ve picked your top ${need()}. Tap one of them to take it out.`); return; }
      else ranking = [...ranking, id];
      pmsg('');
      renderRanking();
      return;
    }
    if (b.dataset.info) { showInfo(b.dataset.info); return; }
    switch (b.dataset.act) {
      case 'close': closePolls(); break;
      case 'list': showPollList(); break;
      case 'new': draft = null; otherHits = null; showCreate(); pollCard.querySelector('#pTitle').focus(); break;
      case 'create': createPoll(b); break;
      case 'random': addRandom(); break;
      case 'copy': {
        const input = pollCard.querySelector('.p-link input');
        try { await navigator.clipboard.writeText(input.value); pmsg('Link copied. Paste it into a text!', false); }
        catch { input.select(); pmsg('Select the link and copy it.', false); }
        break;
      }
      case 'share': try { await navigator.share({ title: poll.poll.title, text: `Vote on “${poll.poll.title}” in the Family Movie Diary`, url: pollLink(poll.poll.id) }); } catch { /* cancelled */ } break;
      case 'share-link': showShare(); break;
      case 'to-poll': routePoll(); break;
      case 'replay': showResults(true); break;
      case 'video': makeVideo(); break;
      case 'video-cancel': showResults(false); break;
      case 'video-back': showResults(false); break;
      case 'video-share': try { await navigator.share({ files: [makeVideo.file], title: poll.poll.title }); } catch { /* cancelled */ } break;
      case 'clear': ranking = []; pmsg(''); renderRanking(); break;
      case 'cast': castVote(b); break;
      case 'info-back': { const keep = ranking; showVote(); ranking = keep; renderRanking(); break; }
      case 'reveal': case 'delete': hostAction(b.dataset.act, b); break;
      default: break;
    }
  });
  pollModal.addEventListener('input', (e) => {
    if (e.target.id === 'pFind') { draft.q = e.target.value; if (draft.tab === 'list') renderResults(); else pollSearch(draft.q); }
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
    // is there space beside the open book for the big "Check out the wall!" note?
    document.body.classList.toggle('hint-room', (innerWidth - 2 * pageW) / 2 >= 165);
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
  const filters = { status: 'all', theme: 'all', q: '', sort: 'title' };   // List and Wall share these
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
  // sorting for the List and Wall; the book itself always stays alphabetical.
  // Runtime and rating are read out of `meta`. Ties stay alphabetical, since `ordered` already is.
  const minutes = (m) => { const t = /(?:(\d+)h )?(\d+)m/.exec(m.meta || ''); return t ? Number(t[1] || 0) * 60 + Number(t[2]) : null; };
  const stars = (m) => { const t = /★ ([\d.]+)/.exec(m.meta || ''); return t ? Number(t[1]) : null; };
  // by last name of the (first) director
  const dirKey = (m) => { const n = (m.director || '').split(' & ')[0].trim().split(' '); return n[0] ? `${n[n.length - 1]} ${n.slice(0, -1).join(' ')}`.toLowerCase() : null; };
  const byNum = (val, dir) => (a, b) => { const x = val(a), y = val(b); return x === null || y === null ? (x === null) - (y === null) : (x - y) * dir; };
  const SORTS = {
    title: ['Title A–Z', null],
    short: ['Shortest first', byNum(minutes, 1)],
    long: ['Longest first', byNum(minutes, -1)],
    director: ['Director A–Z', (a, b) => { const x = dirKey(a), y = dirKey(b); return x === null || y === null ? (x === null) - (y === null) : x.localeCompare(y, 'en'); }],
    stars: ['Highest rated', byNum(stars, -1)],
  };
  document.querySelectorAll('.sortSel').forEach((sel) => { sel.innerHTML = Object.entries(SORTS).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join(''); });
  // the movies showing on the List and Wall, in the chosen order
  function browseItems() {
    const items = ordered.filter(matches);
    const cmp = SORTS[filters.sort][1];
    return cmp ? items.sort(cmp) : items;
  }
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
    const shown = browseItems();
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
        <div class="meta">${esc((themeName[m.theme] || '').toUpperCase())}${m.meta ? ` · ${esc(m.meta)}` : ''}${filters.sort === 'director' && m.director ? `<div class="dir">${esc(m.director)}</div>` : ''}</div></div>
      <button class="chk${w ? ' on' : ''}" data-toggle="${esc(m.id)}" title="${w ? 'Unmark' : 'Mark watched'}" aria-pressed="${w}" aria-label="Watched: ${esc(m.title)}">✓</button>`;
  };
  function renderList() {
    const items = browseItems();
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
      bar.querySelector('.themeSel').value = f.theme;
      const sortSel = bar.querySelector('.sortSel');
      if (sortSel) sortSel.value = f.sort;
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
    const sorting = e.target.matches('.sortSel');
    scopes[scope][sorting ? 'sort' : 'theme'] = e.target.value;
    applyFilters(scope);
    if (sorting) (currentView === 'wall' ? wallPane : listPane).scrollTop = 0;   // start at the top of the new order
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
  const peekSeq = () => browseItems();   // the popup steps through what the List/Wall is showing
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
  if (!wallSeen()) setTimeout(() => { if (!wallSeen()) document.body.classList.add('hint-wall'); }, 8000);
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
