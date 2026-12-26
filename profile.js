(() => {
  const LR = window.LR;
  const { esc, icon } = LR;

  LR.state.profile = {
    username: '', user: null, avatar: '', history: [], games: [], learn: null,
    mode: 'rapid', range: 'Year', search: '', error: '',
  };
  LR.MODE_WINDOWS = { Year: 365, Month: 30, Week: 7 };

  LR.chooseProfileMode = (user) => {
    const keys = ['classical', 'rapid', 'blitz', 'bullet'];
    let best = 'rapid';
    let bestGames = -1;
    for (const key of keys) {
      const perf = user?.perfs?.[key] || {};
      const games = Number(perf.games) || 0;
      if (games > bestGames) { best = key; bestGames = games; }
    }
    return best;
  };

  /* ------------------------------------------------------------------ hero */
  LR.profileTabs = (username, active) => {
    const u = encodeURIComponent(username || '');
    const tabs = [
      ['general', 'General', `/@/${u}`],
      ['friends', 'Friends', `/@/${u}/following`],
      ['activity', 'Activity', `/insights/${u}`],
      ['games', 'History Games', `/@/${u}/all`],
      ['settings', 'Settings', '/account/preferences/notification'],
    ];
    return tabs.map(([key, label, href]) => `<a class="${active === key ? 'active' : ''}" href="${href}">${label}</a>`).join('');
  };

  LR.profileMetaHtml = (user) => {
    const parts = [];
    if (user?.createdAt) parts.push(`<span>Joined <span class="ref-mono">${esc(LR.formatJoined(user.createdAt))}</span></span>`);
    if (user?.playTime && user.playTime.total != null) parts.push(`<span>Time played <span class="ref-mono">${esc(LR.formatPlayTime(user.playTime.total))}</span></span>`);
    if (user?.patron) parts.push('<span>Patron</span>');
    if (user?.verified) parts.push('<span>Verified title</span>');
    return parts.join('<i></i>');
  };

  LR.profileHeroHtml = ({
    user = {}, username = '', avatarUrl = '', active = 'general', searchValue = '',
    searchPlaceholder = 'Search your games…', searchInput = 'profile-search',
  } = {}) => {
    const name = user.name || user.username || username || 'Player';
    const uname = user.username || user.id || username || name;
    const title = user.title ? `<span class="ref-user-title">${esc(user.title)}</span>` : '';
    const meta = LR.profileMetaHtml(user) || '<span>Lichess player</span>';
    const search = searchInput
      ? `<label class="ref-hero-search-pill"><input data-input="${searchInput}" value="${esc(searchValue)}" placeholder="${esc(searchPlaceholder)}" aria-label="${esc(searchPlaceholder)}" autocomplete="off" spellcheck="false"></label>`
      : `<span class="ref-hero-search-pill ref-hero-search-static">Your real Lichess account</span>`;
    return `<section class="ref-hero ref-hero--light">
      <div class="ref-hero-topline">
        <div class="ref-hero-search">
          <span class="ref-hero-search-icon" aria-hidden="true">${icon('search', 18)}</span>
          ${search}
        </div>
        <div class="ref-hero-actions">
          <a class="ref-circle-btn" href="/inbox" aria-label="Messages" title="Messages">${icon('message', 18)}</a>
          <a class="ref-circle-btn" href="/inbox?view=notifications" aria-label="Notifications" title="Notifications">${icon('bell', 18)}</a>
        </div>
      </div>
      <div class="ref-profile-row">
        ${LR.avatar(avatarUrl, name, '')}
        <div class="ref-profile-copy">
          <h1>${title}${esc(name)}</h1>
          <div class="ref-profile-meta">${meta}</div>
        </div>
      </div>
      <nav class="ref-hero-tabs" aria-label="Profile sections">${LR.profileTabs(uname, active)}</nav>
    </section>`;
  };

  /* ------------------------------------------------------------------ cards */
  LR.puzzleCardHtml = (user) => {
    const puzzle = user?.perfs?.puzzle || {};
    const rating = Number(puzzle.rating) || 0;
    const games = Number(puzzle.games) || 0;
    const R = 54;
    const C = 2 * Math.PI * R;
    const progress = rating ? Math.min(1, Math.max(0.04, (rating - 400) / 2600)) : 0;
    const dash = `${(C * progress).toFixed(1)} ${C.toFixed(1)}`;
    const caption = rating
      ? `${games} rated puzzle${games === 1 ? '' : 's'} played`
      : 'Play a puzzle to get a real rating';
    return `<section class="ref-card ref-card--puzzle" aria-label="Real puzzle rating">
      <div class="ref-card-head">
        <div><h2 class="ref-card-title">Puzzles</h2><p class="ref-card-sub">Real puzzle rating</p></div>
        <a class="ref-circle-btn" href="/training" aria-label="Open Lichess puzzles" title="Open puzzles">${icon('arrow', 17)}</a>
      </div>
      <div class="ref-donut-wrap">
        <div class="ref-donut">
          <svg viewBox="0 0 160 160" role="img" aria-label="Puzzle rating ${esc(rating || 'unrated')}">
            <circle cx="80" cy="80" r="${R}" fill="none" stroke="#dde4e0" stroke-width="12"/>
            <circle cx="80" cy="80" r="${R}" fill="none" stroke="#dcf710" stroke-width="12" stroke-linecap="round" stroke-dasharray="${dash}" transform="rotate(-90 80 80)"/>
          </svg>
          <div class="ref-donut-center"><strong>${rating || '—'}</strong><span>${rating ? 'puzzle rating' : 'unrated'}</span></div>
        </div>
        <span class="ref-card-footnote">${esc(caption)}</span>
      </div>
    </section>`;
  };

  LR.playsCardHtml = (user) => {
    const count = user?.count || {};
    const win = Number(count.win) || 0;
    const loss = Number(count.loss) || 0;
    const draw = Number(count.draw) || 0;
    const total = win + loss + draw;
    const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    const R = 60;
    const segments = [];
    if (total) {
      let offset = 0;
      const add = (n, color) => {
        if (!n) return;
        const share = (n / total) * 100;
        segments.push(`<path d="M20 80 A${R} ${R} 0 0 1 140 80" fill="none" stroke="${color}" stroke-width="13" pathLength="100" stroke-dasharray="${share.toFixed(2)} ${(100 - share).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`);
        offset += share;
      };
      add(win, '#dcf710');
      add(loss, '#5f6360');
      add(draw, '#b9b8c8');
    }
    return `<section class="ref-card ref-card--plays" aria-label="Your real game statistics">
      <div class="ref-card-head">
        <div><h2 class="ref-card-title">Your Statistics</h2><p class="ref-card-sub">All Lichess games</p></div>
        <a class="ref-circle-btn" href="/@/${encodeURIComponent(user?.username || LR.state.profile.username || '')}/all" aria-label="See all your games" title="All games">${icon('arrow', 17)}</a>
      </div>
      <div class="ref-gauge-wrap">
        <div class="ref-gauge">
          <svg viewBox="0 0 160 92" role="img" aria-label="${win} wins, ${loss} losses, ${draw} draws">
            <path d="M20 80 A${R} ${R} 0 0 1 140 80" fill="none" stroke="#e1e8e4" stroke-width="13"/>
            ${segments.join('')}
          </svg>
          <div class="ref-gauge-center"><span>Games</span><strong>${total}</strong></div>
        </div>
        <div class="ref-legend">
          <div><span><i class="win"></i>Win</span><strong>${pct(win)}% · ${win}</strong></div>
          <div><span><i class="loss"></i>Loss</span><strong>${pct(loss)}% · ${loss}</strong></div>
          <div><span><i class="draw"></i>Draw</span><strong>${pct(draw)}% · ${draw}</strong></div>
        </div>
      </div>
    </section>`;
  };

  LR.profileSeries = () => {
    const p = LR.state.profile;
    const all = LR.ratingPoints(p.mode, p.history || []);
    const days = LR.MODE_WINDOWS[p.range] || 365;
    const end = Date.now();
    const start = end - days * 86400000;
    return { all, points: all.filter((pt) => pt.t >= start && pt.t <= end) };
  };

  LR.profileRatingCardHtml = (user) => {
    const p = LR.state.profile;
    const { all, points } = LR.profileSeries();
    const modeLabel = LR.statModeLabel(p.mode);
    const rangeLabel = p.range === 'Year' ? 'last 12 months' : p.range === 'Month' ? 'last 30 days' : 'last 7 days';
    let chart = '';
    if (!points.length) {
      chart = `<div class="ref-rating-chart-lg"><svg viewBox="0 0 480 190" preserveAspectRatio="none" aria-hidden="true"><path d="M10 130 C90 110 150 150 240 126 C320 104 380 142 470 118" fill="none" stroke="rgba(31,34,32,.2)" stroke-width="1.3" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/></svg><div class="ref-chart-empty">No rated ${esc(modeLabel.toLowerCase())} games in the ${esc(rangeLabel)}</div></div>`;
    } else {
      const W = 480;
      const H = 190;
      const coords = LR.chartCoords(points, W, H, 12, 30, 60);
      const line = LR.smoothLinePath(coords.pts);
      const area = `${line} L${W - 12} ${H} L12 ${H} Z`;
      const last = coords.pts[coords.pts.length - 1];
      const leftPct = Math.min(86, Math.max(14, (last.x / W) * 100));
      const topPct = (last.y / H) * 100;
      const below = topPct < 26;
      const tagStyle = `left:${leftPct.toFixed(1)}%;top:${topPct.toFixed(1)}%;transform:translate(-50%, ${below ? '12px' : 'calc(-100% - 10px)'})`;
      const ticks = 4;
      const yLabels = Array.from({ length: ticks }, (_, i) => Math.round(coords.max - ((coords.max - coords.min) * i) / (ticks - 1)));
      const dateFmt = (t) => {
        try { return new Intl.DateTimeFormat('en', { month: 'short', day: p.range === 'Year' ? undefined : 'numeric', timeZone: 'UTC' }).format(new Date(t)); } catch (_) { return ''; }
      };
      const mid = points[Math.floor((points.length - 1) / 2)];
      const xs = points.length === 1 ? [dateFmt(points[0].t)] : [dateFmt(points[0].t), dateFmt(mid.t), dateFmt(last.t)];
      chart = `<div class="ref-rating-chart-lg">
        <div class="ref-chart-ylabels">${yLabels.map((v) => `<span>${v}</span>`).join('')}</div>
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Real ${esc(modeLabel)} rating history for ${esc(user?.username || p.username)}">
          <defs><linearGradient id="ref-profile-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2f65a" stop-opacity=".92"/><stop offset=".62" stop-color="#dcf710" stop-opacity=".4"/><stop offset="1" stop-color="#dcf710" stop-opacity=".03"/></linearGradient></defs>
          <path d="${area}" fill="url(#ref-profile-area)"/>
          <path d="${line}" fill="none" stroke="#4d551d" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
          <circle cx="${last.x.toFixed(2)}" cy="${last.y.toFixed(2)}" r="3.4" fill="#2a2d1d" stroke="#dcf710" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="ref-rating-point-tag" style="${tagStyle}"><strong>${last.r}</strong><small>${esc(dateFmt(last.t))}</small></div>
        <div class="ref-chart-xlabels">${xs.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
      </div>`;
    }
    const perf = (user?.perfs && typeof user.perfs === 'object' && user.perfs[p.mode]) || {};
    const ratingText = points.length ? String(points[points.length - 1].r) : (perf.rating ? `${perf.rating}${perf.prov ? '?' : ''}` : '—');
    const currentPts = points.length ? `${points.length} of ${all.length} rated pts` : `All-time: ${all.length ? all[all.length - 1].r : '—'}`;
    return `<section class="ref-card ref-card--rating" aria-label="Real rating history">
      <div class="ref-rating-head">
        <label class="ref-filter-select"><span>Mode</span><select data-change="profile-mode" aria-label="Rating mode">${LR.STAT_MODES.map((m) => `<option value="${m.key}" ${p.mode === m.key ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>${icon('down', 14)}</label>
        <div class="ref-radio-group" role="radiogroup" aria-label="Rating history window">
          ${['Year', 'Month', 'Week'].map((r) => `<label class="ref-radio"><input type="radio" name="profile-range" value="${r}" data-change="profile-range" ${p.range === r ? 'checked' : ''}><i></i>${r}</label>`).join('')}
        </div>
      </div>
      ${chart}
      <div class="ref-stats-footnote">${esc(modeLabel)} ${esc(ratingText)} · ${esc(currentPts)} · ${esc(rangeLabel)}</div>
    </section>`;
  };

  LR.filteredProfileGames = () => {
    const p = LR.state.profile;
    const query = p.search.trim().toLowerCase();
    return (p.games || []).filter((game) => {
      if (!query) return true;
      return `${game.opponent} ${game.mode} ${game.type} ${game.outcome} ${game.time} ${game.id} ${game.date}`.toLowerCase().includes(query);
    });
  };

  LR.profileGameRowsHtml = () => {
    const games = LR.filteredProfileGames().slice(0, 5);
    if (!games.length) {
      return `<div class="ref-lobby-empty"><strong>No games found</strong><span>${LR.state.profile.games.length ? 'Try another search.' : 'No recent games returned for this player.'}</span></div>`;
    }
    return games.map((game) => {
      const outcomeClass = game.outcome === 'Win' ? 'win' : game.outcome === 'Loss' ? 'loss' : 'draw';
      const avatarClass = game.outcome === 'Win' ? 'ref-avatar--yellow' : 'ref-avatar--mono';
      return `<a class="ref-table-row ref-table-row--games" href="${esc(game.url)}" title="Open real game ${esc(game.id)} on Lichess">
        <span class="ref-rival">${LR.avatar('', game.opponent, avatarClass)}<span>${esc(game.opponent)}</span></span>
        <span>${esc(game.opponentRating || '—')}</span>
        <span>${esc(game.mode)}</span>
        <span>${esc(game.type)}</span>
        <span class="ref-result ${outcomeClass}">${esc(game.outcome === 'Ongoing' ? 'Ongoing' : game.outcome)}</span>
      </a>`;
    }).join('');
  };

  LR.lastGamesCardHtml = () => {
    const p = LR.state.profile;
    const shown = Math.min(LR.filteredProfileGames().length, 5);
    return `<section class="ref-card ref-card--lastgames" aria-label="Recent real games">
      <div class="ref-card-head">
        <div><h2 class="ref-card-title">Last Games</h2><p class="ref-card-sub">${shown} of ${p.games.length} real recent games</p></div>
        <a class="ref-circle-btn" href="/@/${encodeURIComponent(p.username)}/all" aria-label="Open full game history" title="Full game history">${icon('arrow', 17)}</a>
      </div>
      <div class="ref-table" role="table" aria-label="Last games">
        <div class="ref-table-head ref-table-head--games" role="row"><span>Rival</span><span>Rating</span><span>Mode</span><span>Type</span><span class="ref-result">Result</span></div>
        <div class="ref-table-rows" role="rowgroup" data-profile-game-rows>${LR.profileGameRowsHtml()}</div>
      </div>
    </section>`;
  };

  LR.lessonsCardHtml = (viewingSelf) => {
    const learn = viewingSelf ? LR.state.profile.learn : null;
    const summary = viewingSelf ? LR.learnSummaryFrom(learn) : { pct: 0, completed: 0, total: 18, categories: [
      { key: 'chess-pieces', label: 'Chess pieces', pct: 0, completed: 0, total: 6 },
      { key: 'fundamentals', label: 'Fundamentals', pct: 0, completed: 0, total: 6 },
      { key: 'intermediate', label: 'Intermediate', pct: 0, completed: 0, total: 4 },
      { key: 'advanced', label: 'Advanced', pct: 0, completed: 0, total: 2 },
    ] };
    const bars = summary.categories.map((c) => `<div class="ref-lessons-bar" title="${esc(c.label)}: ${c.completed} of ${c.total} stages"><i style="height:${Math.max(8, Math.round(c.pct * 0.82))}px"></i><span>${esc(c.label)}</span></div>`).join('');
    const foot = viewingSelf
      ? `${summary.completed} of ${summary.total} stages completed`
      : 'Lesson progress is private to each player';
    return `<section class="ref-card ref-card--lessons ref-card--lav" aria-label="Real Lichess lesson progress">
      <div class="ref-card-head">
        <div><h2 class="ref-card-title">Lessons</h2><p class="ref-card-sub">Lichess Learn</p></div>
        <a class="ref-circle-btn" href="/learn" aria-label="Open Lichess Learn" title="Open Learn">${icon('arrow', 17)}</a>
      </div>
      <div class="ref-lessons-body">
        <div class="ref-lessons-big"><strong>${viewingSelf ? summary.pct : '—'}${viewingSelf ? '%' : ''}</strong><span>${esc(foot)}</span></div>
        <div class="ref-lessons-bars">${bars}</div>
      </div>
    </section>`;
  };

  /* ------------------------------------------------------------------ page */
  LR.profileHtml = () => {
    const p = LR.state.profile;
    const user = p.user || {};
    const me = LR.state.me || '';
    const viewingSelf = String(p.username).toLowerCase() === String(me).toLowerCase();
    const hero = LR.profileHeroHtml({
      user, username: p.username, avatarUrl: p.avatar, active: 'general',
      searchValue: p.search, searchPlaceholder: 'Search last games…', searchInput: 'profile-search',
    });
    const grid = `<div class="ref-profile-grid">
      ${LR.puzzleCardHtml(user)}
      ${LR.playsCardHtml(user)}
      ${LR.profileRatingCardHtml(user)}
      ${LR.lastGamesCardHtml()}
      ${LR.lessonsCardHtml(viewingSelf)}
    </div>`;
    return LR.shell(hero + grid, { active: '' });
  };

  LR.refreshProfileGames = () => {
    const rows = document.querySelector(`#${LR.ROOT_ID} [data-profile-game-rows]`);
    if (rows) rows.innerHTML = LR.profileGameRowsHtml();
    const sub = document.querySelector(`#${LR.ROOT_ID} .ref-card--lastgames .ref-card-sub`);
    if (sub) sub.textContent = `${LR.filteredProfileGames().length} of ${LR.state.profile.games.length} real recent games`;
  };
  LR.rerenderProfile = () => LR.setRoot(LR.profileHtml());

  LR.inputs['profile-search'] = (event, el) => {
    LR.state.profile.search = el.value;
    LR.refreshProfileGames();
  };
  LR.changes['profile-mode'] = (event, el) => {
    LR.state.profile.mode = el.value;
    LR.rerenderProfile();
  };
  LR.changes['profile-range'] = (event, el) => {
    if (!el.checked) return;
    LR.state.profile.range = el.value;
    LR.rerenderProfile();
  };

  LR.loadProfile = async (username, me) => {
    const p = LR.state.profile;
    const viewingSelf = String(username).toLowerCase() === String(me).toLowerCase();
    const [userRes, historyRes, learnRes, avatarRes, gamesRes] = await Promise.allSettled([
      LR.api.user(username),
      LR.api.ratingHistory(username),
      viewingSelf ? LR.api.learn() : Promise.resolve(null),
      viewingSelf && LR.state.avatar ? Promise.resolve(LR.state.avatar) : LR.avatarFor(username),
      LR.api.games(username, 40),
    ]);
    if (userRes.status === 'rejected') throw userRes.reason;
    const user = userRes.value || {};
    p.username = user.username || username;
    p.user = user;
    p.history = historyRes.status === 'fulfilled' && Array.isArray(historyRes.value) ? historyRes.value : [];
    p.learn = learnRes.status === 'fulfilled' ? learnRes.value : null;
    p.avatar = avatarRes.status === 'fulfilled' ? avatarRes.value : '';
    p.games = gamesRes.status === 'fulfilled' && Array.isArray(gamesRes.value) ? gamesRes.value : [];
    p.mode = LR.chooseProfileMode(user);
    p.range = 'Year';
    p.search = '';
    p.error = '';
    return p;
  };

  LR.bootProfile = async (username) => {
    const root = LR.ensureRoot();
    root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.loadingHtml('Loading the real Lichess profile…')}`;
    try {
      const me = await LR.resolveAccount();
      if (!me) {
        root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Sign in to Lichess', 'Real profiles and stats are available after you sign in.', `/login?referrer=${encodeURIComponent(location.pathname)}`, 'Log in')}`;
        return;
      }
      LR.state.me = me;
      LR.state.username = me;
      LR.state.avatar = await LR.avatarFor(me);
      await LR.loadProfile(username, me);
      LR.setRoot(LR.profileHtml());
    } catch (error) {
      root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Unable to load this profile', error?.message || 'Please reload and try again.', location.pathname, 'Retry')}`;
    }
  };
})();
