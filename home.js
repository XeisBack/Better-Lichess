(() => {
  const LR = window.LR;
  const { esc, icon } = LR;

  /* ------------------------------------------------------------------ chart helpers */
  LR.STAT_MODES = [
    { key: 'classical', label: 'Classic', perf: 'Classical' },
    { key: 'rapid', label: 'Rapid', perf: 'Rapid' },
    { key: 'blitz', label: 'Blitz', perf: 'Blitz' },
    { key: 'bullet', label: 'Bullet', perf: 'Bullet' },
  ];
  LR.statModeLabel = (key) => LR.STAT_MODES.find((m) => m.key === key)?.label || 'Classic';
  LR.statPerfName = (key) => LR.STAT_MODES.find((m) => m.key === key)?.perf || 'Classical';

  LR.ratingPoints = (modeKey, history) => {
    const name = LR.statPerfName(modeKey).toLowerCase();
    const source = Array.isArray(history) ? history : (LR.state.ratingHistory || []);
    const entry = (source || []).find((item) => String(item?.name || '').toLowerCase() === name);
    const points = Array.isArray(entry?.points) ? entry.points : [];
    return points.map((p) => ({ t: Date.UTC(Number(p[0]), Number(p[1]), Number(p[2]) || 1), r: Number(p[3]) }))
      .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.r))
      .sort((a, b) => a.t - b.t);
  };
  LR.pointsBetween = (points, start, end) => points.filter((p) => p.t >= start && p.t <= end);
  LR.ratingWindow = (modeKey, weeks) => {
    const end = Date.now();
    const start = end - weeks * 7 * 24 * 3600 * 1000;
    return LR.pointsBetween(LR.ratingPoints(modeKey), start, end);
  };
  LR.curvePath = (pts) => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
  };
  LR.chartCoords = (points, width, height, padX = 0, padY = 6, minSpan = 40) => {
    if (!points.length) return { pts: [], min: 0, max: 0 };
    const ratings = points.map((p) => p.r);
    let min = Math.min(...ratings);
    let max = Math.max(...ratings);
    if (max - min < minSpan) { const mid = (max + min) / 2; min = mid - minSpan / 2; max = mid + minSpan / 2; }
    const span = max - min || 1;
    const t0 = points[0].t;
    const t1 = points[points.length - 1].t;
    const pts = points.map((p, i) => ({
      x: padX + ((points.length === 1 ? .5 : (p.t - t0) / (t1 - t0 || 1)) * (width - padX * 2)),
      y: padY + (1 - (p.r - min) / span) * (height - padY * 2),
      ...p,
    }));
    return { pts, min, max };
  };
  LR.smoothLinePath = (pts) => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${(pts[0].x - 18).toFixed(2)} ${pts[0].y.toFixed(2)} L${(pts[0].x + 18).toFixed(2)} ${pts[0].y.toFixed(2)}`;
    let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = Math.min(pts[i].y, pts[i + 1].y) - Math.abs(p2.y - p0.y) * .08 + (p1.y + p2.y) / 2 - (p1.y + p2.y) / 2 + (p1.y + c2yFix(p1, p2, p3)) * 0;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
  };
  function c2yFix() { return 0; }

  /* ------------------------------------------------------------------ learn progress */
  LR.learnSummaryFrom = (learn) => {
    const stages = learn?.stages && typeof learn.stages === 'object' ? learn.stages : {};
    const groups = [
      ['chess-pieces', 'Chess pieces', ['rook', 'bishop', 'queen', 'king', 'knight', 'pawn']],
      ['fundamentals', 'Fundamentals', ['capture', 'protection', 'combat', 'check1', 'outOfCheck', 'checkmate1']],
      ['intermediate', 'Intermediate', ['setup', 'castling', 'enpassant', 'stalemate']],
      ['advanced', 'Advanced', ['value', 'check2']],
    ];
    const done = (key) => {
      const scores = Array.isArray(stages[key]?.scores) ? stages[key].scores : [];
      return scores.some((score) => Number(score) > 0);
    };
    const categories = groups.map(([key, label, list]) => {
      const completed = list.filter(done).length;
      return { key, label, completed, total: list.length, pct: Math.round((completed / list.length) * 100) };
    });
    const completed = categories.reduce((sum, c) => sum + c.completed, 0);
    const total = categories.reduce((sum, c) => sum + c.total, 0);
    return { pct: total ? Math.round((completed / total) * 100) : 0, completed, total, categories };
  };
  LR.learnSummary = () => LR.learnSummaryFrom(LR.state.learn);

  /* ------------------------------------------------------------------ home stats */
  LR.homeSeriesHtml = () => {
    const points = LR.ratingWindow(LR.state.statMode, LR.state.statRange);
    const W = 300;
    const H = 100;
    if (!points.length) {
      return `<div class="ref-rating-chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 72 C46 58 82 80 122 66 C160 52 196 78 236 62 C260 54 280 58 300 66" fill="none" stroke="rgba(31,34,32,.22)" stroke-width="1.4" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/></svg><div class="ref-chart-empty">No rated ${esc(LR.statModeLabel(LR.state.statMode).toLowerCase())} games in the last ${LR.state.statRange} week${LR.state.statRange > 1 ? 's' : ''}</div></div>`;
    }
    const coords = LR.chartCoords(points, W, H, 6, 10, 60);
    const line = LR.smoothLinePath(coords.pts);
    const area = `${line} L${W - 6} ${H} L6 ${H} Z`;
    const last = coords.pts[coords.pts.length - 1];
    return `<div class="ref-rating-chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Real rating history for ${esc(LR.statPerfName(LR.state.statMode))}">
      <defs><linearGradient id="ref-home-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2f65a" stop-opacity=".92"/><stop offset=".62" stop-color="#dcf710" stop-opacity=".42"/><stop offset="1" stop-color="#dcf710" stop-opacity=".04"/></linearGradient></defs>
      <path d="${area}" fill="url(#ref-home-area)"/>
      <path d="${line}" fill="none" stroke="#4d551d" stroke-width="1.45" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      <circle cx="${last.x.toFixed(2)}" cy="${last.y.toFixed(2)}" r="2.6" fill="#2a2d1d" stroke="#dcf710" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    </svg></div>`;
  };

  LR.homeStatsHtml = () => {
    const user = LR.state.user || {};
    const count = user.count || {};
    const learn = LR.learnSummary();
    const mode = LR.state.statMode;
    const selectedPoints = LR.ratingWindow(mode, LR.state.statRange);
    const allPoints = LR.ratingPoints(mode);
    const highest = allPoints.length ? Math.max(...allPoints.map((p) => p.r)) : null;
    const modeGames = (LR.state.games || []).filter((g) => g.modeKey === mode);
    const wins = modeGames.filter((g) => g.outcome === 'Win').length;
    const losses = modeGames.filter((g) => g.outcome === 'Loss').length;
    const draws = modeGames.filter((g) => g.outcome === 'Draw').length;
    const weekLabels = [1, 2, 3, 4];
    return `<section class="ref-stats-card" aria-label="Your real Lichess statistics">
      <div class="ref-stats-heading"><h2>Stats</h2><span class="ref-live-dot" title="Live Lichess data"></span></div>
      <div class="ref-stats-summary">
        <div><span>Games</span><strong>${esc(count.all || 0)}</strong></div>
        <div><span>Puzzles</span><strong>${esc(count.puzzle ?? user.perfs?.puzzle?.games ?? 0)}</strong></div>
        <div><span>Lessons</span><strong>${esc(learn.completed)}</strong></div>
      </div>
      <div class="ref-stats-divider"></div>
      <div class="ref-stats-mode-head">
        <span class="ref-stats-mode-name">${esc(LR.statModeLabel(mode))}</span>
        <button type="button" data-action="next-stat-mode" aria-label="Change rating mode"><span class="ref-stats-mode-value">${esc(LR.ratingText(mode))} ${icon('up', 13)}</span></button>
      </div>
      ${LR.homeSeriesHtml()}
      <div class="ref-chart-ranges" role="group" aria-label="Rating history window">${weekLabels.map((n) => `<button type="button" class="${LR.state.statRange === n ? 'active' : ''}" data-action="stat-range" data-value="${n}" title="Last ${n} week${n > 1 ? 's' : ''}">${n}week</button>`).join('')}</div>
      <div class="ref-stats-details">
        <div><span>Highest</span><strong>${highest ?? '—'}</strong></div>
        <div><span>Games</span><strong>${selectedPoints.length}</strong></div>
        <div><span>W / L / D</span><strong>${wins} / ${losses} / ${draws}</strong></div>
      </div>
      <div class="ref-rating-list">${LR.STAT_MODES.filter((m) => m.key !== mode).map((m) => `<button type="button" data-action="stat-mode" data-value="${m.key}"><span>${esc(m.label)}</span><span>${esc(LR.ratingText(m.key))} ${icon('down', 13)}</span></button>`).join('')}</div>
      <div class="ref-stats-footnote">Live data · ${esc(LR.formatPlayTime(user.playTime?.total))} played</div>
    </section>`;
  };

  /* ------------------------------------------------------------------ home lobby */
  LR.filteredGames = () => {
    const query = LR.state.lobbySearch.trim().toLowerCase();
    return (LR.state.games || []).filter((game) => {
      const hay = `${game.opponent} ${game.mode} ${game.type} ${game.outcome} ${game.id} ${game.time}`.toLowerCase();
      return (!query || hay.includes(query)) && (LR.state.lobbyMode === 'All' || game.mode === LR.state.lobbyMode) && (LR.state.lobbyType === 'All' || game.type === LR.state.lobbyType);
    });
  };
  LR.lobbyRowsHtml = () => {
    const games = LR.filteredGames();
    if (!games.length) {
      return `<div class="ref-lobby-empty">${icon('search', 20)}<strong>No games found</strong><span>Try another search or filter.</span></div>`;
    }
    return games.map((game) => `<a class="ref-lobby-row" href="${esc(game.url)}" title="Open game against ${esc(game.opponent)}">
      <span class="ref-lobby-name">${LR.avatar('', game.opponent, game.isWhite ? 'ref-avatar--yellow' : 'ref-avatar--mono')}<strong>${esc(game.opponent)}</strong></span>
      <span>${esc(game.rating || '—')}</span><span>${esc(game.mode)}</span>
      <span class="ref-game-type ${game.outcome.toLowerCase()}"><i></i>${esc(game.type)} <small>· ${esc(game.outcome)}</small></span>
      <span>${esc(game.time)}</span>
    </a>`).join('');
  };
  LR.updateLobby = () => {
    const rows = document.querySelector(`#${LR.ROOT_ID} .ref-lobby-rows`);
    if (rows) rows.innerHTML = LR.lobbyRowsHtml();
    const count = document.querySelector(`#${LR.ROOT_ID} .ref-lobby-footer > span:first-child`);
    if (count) count.innerHTML = `<i></i>${LR.filteredGames().length} real games`;
  };
  LR.refreshHomeStats = () => {
    const container = document.querySelector(`#${LR.ROOT_ID} [data-stats-container]`);
    if (container) container.innerHTML = LR.homeStatsHtml();
  };

  LR.homeLobbyHtml = () => {
    const modes = ['All', 'Bullet', 'Blitz', 'Rapid', 'Classical', 'Correspondence'];
    const types = ['All', 'Rated', 'Casual'];
    return `<section class="ref-lobby-card" aria-label="Your real Lichess games">
      <div class="ref-lobby-header">
        <div><h2>Lobby</h2><span class="ref-lobby-subtitle">Your real recent Lichess games</span></div>
        <div class="ref-lobby-filters">
          <label class="ref-filter-select"><span>Mode</span><select data-change="lobby-mode" aria-label="Filter by mode">${modes.map((m) => `<option ${LR.state.lobbyMode === m ? 'selected' : ''}>${m}</option>`).join('')}</select>${icon('down', 14)}</label>
          <label class="ref-filter-select"><span>Type</span><select data-change="lobby-type" aria-label="Filter by game type">${types.map((t) => `<option ${LR.state.lobbyType === t ? 'selected' : ''}>${t}</option>`).join('')}</select>${icon('down', 14)}</label>
        </div>
      </div>
      <div class="ref-lobby-table" role="table" aria-label="Recent games">
        <div class="ref-lobby-table-head" role="row"><span>Name</span><span>Rating</span><span>Mode</span><span>Type</span><span>Time</span></div>
        <div class="ref-lobby-rows" role="rowgroup">${LR.lobbyRowsHtml()}</div>
      </div>
      <div class="ref-lobby-footer"><span><i></i>${LR.filteredGames().length} real games</span><span>Live from lichess.org ${icon('arrow', 12)}</span></div>
    </section>`;
  };

  LR.playTile = (label, href, type, iconName, accent = false) => `<a class="ref-play-tile ${accent ? 'ref-play-tile--accent' : ''}" href="${href}" data-action="open-setup" data-type="${type}">
    <span class="ref-play-tile-icon">${icon(iconName, 19)}</span>
    <span class="ref-play-tile-label">${label}</span>
    <span class="ref-play-tile-arrow">${icon('arrow', 17)}</span>
  </a>`;

  LR.homeHtml = () => {
    const hero = `<section class="ref-hero">
      <div class="ref-hero-topline">
        <div class="ref-hero-search">
          <span class="ref-hero-search-icon">${icon('search', 18)}</span>
          <label class="ref-hero-search-pill"><input data-input="lobby-search" value="${esc(LR.state.lobbySearch)}" placeholder="Search your games…" aria-label="Search your games" autocomplete="off"></label>
        </div>
        <div class="ref-hero-actions">
          <a class="ref-circle-btn ref-circle-btn--dark" href="/inbox" aria-label="Messages" title="Messages">${icon('message', 18)}</a>
          <a class="ref-circle-btn ref-circle-btn--dark" href="/inbox?view=notifications" aria-label="Notifications" title="Notifications">${icon('bell', 18)}</a>
        </div>
      </div>
      <div class="ref-hero-copy">
        <h1>Lichess</h1>
        <p>Is the space for everyone who wants to play, learn, and grow in chess. Battle players from around the world, challenge a smart AI, or master strategies through interactive lessons.</p>
      </div>
      <div class="ref-hero-art" aria-hidden="true"></div>
      <nav class="ref-hero-tabs" aria-label="Lichess sections">
        <a class="active" href="/">Play</a><a href="/training">Puzzles</a><a href="/learn">Learn</a>
      </nav>
    </section>`;
    const grid = `<div class="ref-home-grid">
      <div data-stats-container>${LR.homeStatsHtml()}</div>
      <div class="ref-home-right">
        <div class="ref-play-actions" aria-label="Start a game">
          ${LR.playTile('Play', '/?play=hook#hook', 'hook', 'play', true)}
          ${LR.playTile('VS Computer', '/?play=ai#ai', 'ai', 'monitor')}
          ${LR.playTile('VS Friend', '/?play=friend#friend', 'friend', 'handshake')}
        </div>
        ${LR.homeLobbyHtml()}
      </div>
    </div>`;
    return LR.shell(hero + grid, { active: 'home' });
  };

  LR.maybeOpenSetupFromUrl = () => {
    if (location.pathname !== '/' && location.pathname !== '') return;
    const query = new URLSearchParams(location.search);
    const fromQuery = query.get('play');
    const fromHash = location.hash.replace('#', '');
    const type = [fromQuery, fromHash].find((v) => ['ai', 'friend', 'hook'].includes(v));
    if (!type) return;
    const s = LR.state.setup;
    s.type = type; s.open = true; s.error = ''; s.status = ''; s.busy = false;
    LR.renderModal();
    setTimeout(() => { const first = document.querySelector('#lichess-reference-root .ref-modal select, #lichess-reference-root .ref-modal input'); if (first) first.focus({ preventScroll: true }); }, 30);
  };

  LR.bootHome = async () => {
    const root = LR.ensureRoot();
    root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.loadingHtml('Loading your Lichess home…')}`;
    try {
      const username = await LR.resolveAccount();
      if (!username) { root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Sign in to Lichess', 'Your real home dashboard and games will appear here after you sign in.', '/login?referrer=/', 'Log in')}`; return; }
      LR.state.username = username;
      LR.state.me = username;
      await LR.loadBootData(username);
      // Start on the mode that actually has rating history, preferring Classic when available.
      const preferredMode = LR.STAT_MODES.find((m) => LR.ratingPoints(m.key).length);
      if (preferredMode) LR.state.statMode = preferredMode.key;
      LR.setRoot(LR.homeHtml());
      LR.maybeOpenSetupFromUrl();
    } catch (error) {
      root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Unable to load Lichess data', error?.message || 'Please reload and try again.', '/', 'Retry')}`;
    }
  };

  /* ------------------------------------------------------------------ setup modal actions */
  const VARIANTS = ['standard', 'chess960', 'fromPosition', 'kingOfTheHill', 'threeCheck', 'antichess', 'atomic', 'horde', 'racingKings', 'crazyhouse'];
  let hookWatchToken = 0;

  LR.actions['open-setup'] = (event, el) => {
    event.preventDefault();
    const type = el.dataset.type || 'hook';
    const s = LR.state.setup;
    s.type = type; s.open = true; s.error = ''; s.status = ''; s.busy = false;
    if (location.pathname === '/' || location.pathname === '') {
      history.replaceState({}, '', `/?play=${type}#${type}`);
    }
    LR.renderModal();
    setTimeout(() => { const first = document.querySelector('#lichess-reference-root .ref-modal select'); if (first) first.focus({ preventScroll: true }); }, 30);
  };
  LR.actions['close-setup'] = (event) => {
    if (event) event.preventDefault();
    hookWatchToken += 1;
    const s = LR.state.setup;
    s.open = false; s.busy = false; s.error = ''; s.status = '';
    LR.renderModal();
    if (location.pathname === '/' || location.pathname === '') history.replaceState({}, '', '/');
  };
  LR.inputs['lobby-search'] = (event, el) => { LR.state.lobbySearch = el.value; LR.updateLobby(); };
  LR.changes['lobby-mode'] = (event, el) => { LR.state.lobbyMode = el.value; LR.updateLobby(); };
  LR.changes['lobby-type'] = (event, el) => { LR.state.lobbyType = el.value; LR.updateLobby(); };
  LR.actions['stat-mode'] = (event, el) => { LR.state.statMode = el.dataset.value; LR.refreshHomeStats(); };
  LR.actions['stat-range'] = (event, el) => { LR.state.statRange = Number(el.dataset.value) || 4; LR.refreshHomeStats(); };
  LR.actions['next-stat-mode'] = () => {
    const keys = LR.STAT_MODES.map((m) => m.key);
    LR.state.statMode = keys[(keys.indexOf(LR.state.statMode) + 1) % keys.length];
    LR.refreshHomeStats();
  };

  LR.inputs['setup-range'] = (event, el) => {
    const key = el.dataset.setupRange;
    const s = LR.state.setup;
    s[key] = Number(el.value);
    const label = document.querySelector(`#${LR.ROOT_ID} [data-setup-value="${key}"]`);
    if (label) label.textContent = String(s[key]);
  };
  LR.inputs['setup-field'] = (event, el) => { LR.state.setup[el.dataset.setup] = el.value; };
  LR.changes['setup'] = (event, el) => {
    const key = el.dataset.setup;
    const s = LR.state.setup;
    if (!key) return;
    s[key] = ['level', 'days', 'time', 'increment'].includes(key) ? Number(el.value) : el.value;
    s.error = ''; s.status = '';
    LR.renderModal();
    setTimeout(() => { const next = document.querySelector(`#${LR.ROOT_ID} [data-setup="${key}"]`); if (next) next.focus({ preventScroll: true }); }, 0);
  };

  const randomSri = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let out = '';
    const bytes = new Uint8Array(10);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    for (const b of bytes) out += chars[b % chars.length];
    return out;
  };

  LR.submitSetup = async () => {
    const s = LR.state.setup;
    if (s.busy) return;
    if (s.type === 'friend' && !s.friend.trim()) {
      s.error = 'Enter your friend\'s Lichess username.';
      LR.renderModal();
      return;
    }
    s.error = ''; s.status = ''; s.busy = true;
    LR.renderModal();
    const sri = LR.setupSri || (LR.setupSri = randomSri());
    const path = s.type === 'ai' ? '/setup/ai' : s.type === 'friend' ? `/setup/friend?user=${encodeURIComponent(s.friend.trim())}` : `/setup/hook/${encodeURIComponent(sri)}`;
    const body = new URLSearchParams();
    body.set('variant', String(Math.max(0, VARIANTS.indexOf(s.variant)) + 1));
    if (s.variant === 'fromPosition' && s.fen) body.set('fen', s.fen);
    body.set('timeMode', s.timeMode === 'realTime' ? '1' : s.timeMode === 'correspondence' ? '2' : '0');
    body.set('time', String(s.time));
    body.set('increment', String(s.increment));
    body.set('days', String(s.days));
    body.set('mode', s.mode === 'rated' ? '1' : '0');
    body.set('ratingRange', s.type === 'hook' ? String(s.ratingRange || '') : '');
    body.set('level', String(s.level));
    body.set('color', s.color);
    const target = LR.pageUrl(path);
    try {
      // Mirror Lichess' own setupCtrl: XHR header only; Lichess redirects
      // /setup/ai and /setup/friend to the new game, and returns JSON for hooks.
      const res = await fetch(target, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body,
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
      if (!res.ok) {
        let detail = '';
        if (data && typeof data === 'object') {
          detail = Object.entries(data).filter(([k]) => k !== 'error').map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ');
          if (!detail && data.error) detail = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        } else if (typeof data === 'string') detail = data;
        throw new Error(detail || `Lichess returned ${res.status}${res.status === 403 ? ' — challenge refused' : ''}`);
      }
      if (res.redirected && res.url && res.url !== target) { location.href = res.url; return; }
      if (data && (data.redirected || data.redirect) && (data.url || data.location)) { location.href = data.url || data.location; return; }
      if (data && data.ok === false) throw new Error(typeof data.error === 'string' ? data.error : data.message || 'Lichess refused the setup.');
      if (s.type === 'hook') {
        if (!res.ok) throw new Error('Lichess refused the seek.');
        s.busy = false;
        s.status = 'Seek created — waiting for an opponent…';
        LR.renderModal();
        startHookWatch();
        return;
      }
      // JSON fallbacks (API negotiation shapes) if Lichess ever answers those directly.
      const gameId = data?.game?.id || data?.gameId || data?.challenge?.id || data?.id;
      const gameUrl = data?.challenge?.url || data?.url;
      if (gameId) { location.href = `/game/${encodeURIComponent(gameId)}`; return; }
      if (gameUrl) { location.href = gameUrl; return; }
      throw new Error('Lichess did not return a game. Please try again.');
    } catch (error) {
      s.busy = false;
      s.error = error?.message || 'Could not create the game.';
      LR.renderModal();
    }
  };
  LR.submits['setup-form'] = (event) => { event.preventDefault(); LR.submitSetup(); };

  function startHookWatch() {
    const token = ++hookWatchToken;
    const started = Date.now();
    const tick = async () => {
      if (token !== hookWatchToken || !LR.state.setup.open) return;
      try {
        const data = await LR.fetchJson('/api/account/playing');
        const list = Array.isArray(data?.nowPlaying) ? data.nowPlaying : [];
        const game = list[0];
        if (game) {
          const id = game.gameId || game.id || String(game.url || '').match(/[a-zA-Z0-9]{8,12}/)?.[0];
          location.href = game.url || (id ? `/game/${id}` : '/');
          return;
        }
      } catch (_) { /* keep polling */ }
      if (Date.now() - started > 75000) {
        if (token === hookWatchToken) {
          LR.state.setup.status = 'Still waiting — your seek is live in the lobby.';
          LR.renderModal();
        }
        return;
      }
      setTimeout(tick, 1800);
    };
    setTimeout(tick, 1500);
  }
})();
