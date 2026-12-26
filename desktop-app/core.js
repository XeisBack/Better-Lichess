(() => {
  const LR = (window.LR = window.LR || {});
  LR.ROOT_ID = 'lichess-reference-root';
  LR.actions = LR.actions || {};
  LR.inputs = LR.inputs || {};
  LR.changes = LR.changes || {};
  LR.submits = LR.submits || {};

  /* Theme is loaded before any page boots so dark mode has no flash. */
  LR.theme = window.LR_DEFAULT_THEME === 'dark' ? 'dark' : 'light';
  LR.applyTheme = (theme) => {
    LR.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.classList.toggle('ref-theme-dark', LR.theme === 'dark');
    document.documentElement.classList.toggle('ref-theme-light', LR.theme === 'light');
    document.documentElement.dataset.refTheme = LR.theme;
  };
  LR.applyTheme(LR.theme);
  LR.themeReady = (async () => {
    try {
      if (typeof browser !== 'undefined' && browser.storage?.local) {
        const stored = await browser.storage.local.get('lrTheme');
        if (stored.lrTheme === 'dark' || stored.lrTheme === 'light') LR.applyTheme(stored.lrTheme);
      }
    } catch (_) { /* the packaged default remains active */ }
  })();
  if (typeof browser !== 'undefined' && browser.storage?.onChanged) {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.lrTheme) LR.applyTheme(changes.lrTheme.newValue);
    });
  }

  LR.knightPath = 'M96 48L82.7 61.3C70.7 73.3 64 89.5 64 106.5v132.4c0 10.7 5.3 20.7 14.2 26.6l10.6 7c14.3 9.6 32.7 10.7 48.1 3l3.2-1.6c2.6-1.3 5-2.8 7.3-4.5l49.4-37c6.6-5 15.7-5 22.3 0c10.2 7.7 9.9 23.1-.7 30.3L90.4 350C73.9 361.3 64 380 64 400h320l28.9-159c2.1-11.3 3.1-22.8 3.1-34.3v-14.7C416 86 330 0 224 0H83.8C72.9 0 64 8.9 64 19.8c0 7.5 4.2 14.3 10.9 17.7L96 48zm24 68a20 20 0 1 1 40 0 20 20 0 1 1-40 0zM22.6 473.4c-4.2 4.2-6.6 10-6.6 16C16 501.9 26.1 512 38.6 512h370.7c12.5 0 22.6-10.1 22.6-22.6c0-6-2.4-11.8-6.6-16L384 432H64L22.6 473.4z';

  const icons = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2"/><circle cx="17" cy="9" r="2"/><path d="M16 14h2a4 4 0 0 1 4 4v2"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5-5L7.6 3.4a4 4 0 0 0 5 5l7.9 7.9a2.1 2.1 0 0 1-3 3l-7.9-7.9a4 4 0 0 0-5-5l2.1 2.1"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>',
    arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    play: '<path d="M6 4v16l14-8Z"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6Z"/><path d="m9 12 2 2 4-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2l-3.5-3.5"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2L15 11"/><path d="M3 10 7 6l4 2 2-2 4 4 4-2"/><path d="m2 12 5 5"/><path d="m22 10-4 4"/>',
    board: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h6M14 18h6"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="12" cy="18" r="2"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.2-1 1.6-2.1-.7-1.3.2-2.9 1.8-2.9H17a4 4 0 0 0 4-4c0-5-4-9-9-9Z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="10" r="1"/>',
    game: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v4M5 12h4"/><circle cx="16" cy="11" r="1"/><circle cx="18.5" cy="13.5" r="1"/>',
    shieldUser: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6Z"/><circle cx="12" cy="10" r="2.2"/><path d="M8 16.5c.8-1.5 2.2-2.2 4-2.2s3.2.7 4 2.2"/>',
    volume: '<path d="M5 9v6h4l5 4V5L9 9Z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z"/>',
    repeat: '<path d="M20 11a8 8 0 0 0-14-5L3 9M4 13a8 8 0 0 0 14 5l3-3"/><path d="M3 4v5h5M21 20v-5h-5"/>',
    puzzle: '<path d="M9 3h6v3a2 2 0 1 0 4 0h2v6h-3a2 2 0 1 0 0 4h3v5H9v-3a2 2 0 1 0-4 0H3V9h3a2 2 0 1 0 0-4H3V3h6Z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M12 13v4M8 21h8M10 17h4"/>',
    activity: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  };
  LR.icon = (name, size = 18, cls = '') => {
    const body = icons[name] || icons.arrow;
    return `<svg class="ref-icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };
  LR.logo = (size = 22) => `<svg class="ref-icon" width="${size}" height="${size}" viewBox="0 0 448 512" aria-hidden="true"><path fill="currentColor" d="${LR.knightPath}"/></svg>`;

  LR.esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  LR.absUrl = (url) => { try { return url ? new URL(url, location.origin).href : ''; } catch (_) { return ''; } };
  LR.pageUrl = (path) => new URL(path, location.origin).href;
  LR.qs = (sel, root = document) => root.querySelector(sel);
  LR.qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  LR.initial = (name) => String(name || '?').trim().replace(/^@/, '').charAt(0).toUpperCase() || '?';
  LR.avatar = (url, name, cls = '') => {
    const label = LR.esc(name || 'Player');
    const source = LR.absUrl(url);
    if (source) return `<span class="ref-avatar ${cls}" aria-label="${label}"><img src="${LR.esc(source)}" alt="" loading="lazy"></span>`;
    return `<span class="ref-avatar ${cls}" aria-hidden="true"><b>${LR.esc(LR.initial(name))}</b></span>`;
  };

  LR.state = {
    username: '',
    user: null,
    avatar: '',
    games: [],
    ratingHistory: [],
    learn: null,
    activity: null,
    lobbySearch: '',
    lobbyMode: 'All',
    lobbyType: 'All',
    statMode: 'classical',
    statRange: 4,
    profileMode: 'classical',
    profileRange: 'Year',
    setup: {
      open: false, type: 'hook', variant: 'standard', mode: 'casual', timeMode: 'realTime',
      time: 10, increment: 5, days: 3, level: 4, color: 'random', friend: '', busy: false, error: '', status: '',
    },
    messages: {
      view: 'inbox', contacts: [], conversation: null, activeContact: '', search: '', request: 0,
      notifications: [], unread: 0,
    },
    prefs: { loaded: false, snapshot: null, toggles: {}, fields: [], busy: false, status: '', error: '' },
  };

  /* ------------------------------------------------------------------ fetch */
  LR.fetchJson = async (path, options = {}) => {
    const res = await fetch(LR.pageUrl(path), {
      credentials: 'same-origin',
      ...options,
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(options.headers || {}) },
    });
    const type = res.headers.get('content-type') || '';
    if (!res.ok) {
      let detail = '';
      try { detail = type.includes('json') ? JSON.stringify(await res.json()) : ''; } catch (_) { /* noop */ }
      const error = new Error(`Lichess returned ${res.status}${detail && detail !== '{}' ? ` (${detail.slice(0, 160)})` : ''}`);
      error.status = res.status;
      throw error;
    }
    if (type.includes('text/html')) throw new Error('Lichess returned an HTML page instead of data. Please sign in again.');
    return res.json();
  };

  LR.fetchText = async (path, options = {}) => {
    const res = await fetch(LR.pageUrl(path), { credentials: 'same-origin', ...options });
    if (!res.ok) { const error = new Error(`Lichess returned ${res.status}`); error.status = res.status; throw error; }
    return res.text();
  };

  LR.detectUsernameFromDom = () => {
    const selectors = [
      '#top .site-buttons a[href^="/@/"]', '#top a[href^="/@/"]', '#top a.user-link', '#top [data-href^="/@/"]',
      'header a[href^="/@/"]', '.site-buttons a[href^="/@/"]', '[data-username]',
    ];
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      if (!node) continue;
      const value = node.getAttribute('data-href') || node.getAttribute('href') || node.getAttribute('data-username') || '';
      const match = value.match(/\/@\/([^/?#]+)/);
      if (match) {
        try { return decodeURIComponent(match[1]); } catch (_) { return match[1]; }
      }
    }
    return document.body?.dataset?.username || document.body?.dataset?.user || '';
  };

  LR.resolveAccount = async () => {
    try {
      const account = await LR.fetchJson('/api/account');
      const username = account?.username || account?.id || '';
      if (username) { LR.state.account = account; return username; }
    } catch (_) { /* fall back to DOM */ }
    let username = LR.detectUsernameFromDom();
    for (let i = 0; i < 20 && !username; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      username = LR.detectUsernameFromDom();
    }
    return username;
  };

  /* ------------------------------------------------------------------ data */
  LR.api = {
    user: (username) => LR.fetchJson(`/api/user/${encodeURIComponent(username)}`),
    async games(username, max = 30) {
      const res = await fetch(LR.pageUrl(`/api/games/user/${encodeURIComponent(username)}?max=${max}&moves=false&clocks=false&evals=false&opening=false`), {
        credentials: 'same-origin',
        headers: { Accept: 'application/x-chess-pgn' },
      });
      if (!res.ok) throw new Error(`Games returned ${res.status}`);
      const type = res.headers.get('content-type') || '';
      if (type.includes('text/html')) throw new Error('Sign in to load your games.');
      return LR.parseGames(await res.text(), username);
    },
    async ratingHistory(username) {
      try {
        const data = await LR.fetchJson(`/api/user/${encodeURIComponent(username)}/rating-history`);
        return Array.isArray(data) ? data : [];
      } catch (_) { return []; }
    },
    async learn() {
      try {
        const res = await fetch(LR.pageUrl('/learn'), {
          credentials: 'same-origin',
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        });
        if (!res.ok) return null;
        const type = res.headers.get('content-type') || '';
        if (!type.includes('json')) return null;
        return await res.json();
      } catch (_) { return null; }
    },
    async avatar(username) {
      try {
        const html = await LR.fetchText(`/@/${encodeURIComponent(username)}`);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const img = doc.querySelector('.upt__info img, .user-show__header img, img.user-avatar, .profile-side img, .user-link img');
        const src = img?.getAttribute('src') || '';
        if (src && !/lichess-favicon|logo/.test(src)) return LR.absUrl(src);
      } catch (_) { /* monogram fallback */ }
      return '';
    },
    async activity(username) {
      try { return await LR.fetchJson(`/api/user/${encodeURIComponent(username)}/activity`); } catch (_) { return null; }
    },
  };

  LR.formatTimeControl = (value) => {
    if (!value || value === '-') return '∞';
    const [baseRaw, incRaw = '0'] = String(value).split('+');
    const base = Number(baseRaw);
    if (!Number.isFinite(base)) return String(value);
    if (base >= 60) return `${Math.round(base / 60)}+${incRaw}`;
    return `${base}+${incRaw}`;
  };

  LR.parseGames = (pgn, username) => {
    const me = String(username || '').toLowerCase();
    return String(pgn || '').split(/(?=\[Event ")/).map((block) => {
      const tags = {};
      for (const match of block.matchAll(/\[(\w+) "([^"]*)"\]/g)) tags[match[1]] = match[2];
      if (!tags.GameId) return null;
      const white = tags.White || '';
      const black = tags.Black || '';
      const isWhite = white.toLowerCase() === me;
      const opponent = isWhite ? black : white;
      const result = tags.Result || '*';
      let outcome = 'Draw';
      if (result === '1-0') outcome = isWhite ? 'Win' : 'Loss';
      else if (result === '0-1') outcome = isWhite ? 'Loss' : 'Win';
      else if (result === '*') outcome = 'Ongoing';
      const event = (tags.Event || '').toLowerCase();
      const modeKey = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence'].find((m) => event.includes(m)) || 'rapid';
      const mode = modeKey.charAt(0).toUpperCase() + modeKey.slice(1);
      const rated = event.includes('rated');
      const rawDate = (tags.Date || tags.UTCDate || '').replace(/\./g, '-');
      const rawTime = tags.UTCTime || tags.Time || '00:00:00';
      const timestamp = Date.parse(`${rawDate}T${rawTime}Z`) || 0;
      const myRating = Number(isWhite ? tags.WhiteElo : tags.BlackElo) || null;
      const opponentRating = Number(isWhite ? tags.BlackElo : tags.WhiteElo) || null;
      return {
        id: tags.GameId,
        white, black, opponent, isWhite, outcome, modeKey, mode,
        type: rated ? 'Rated' : 'Casual',
        rated,
        rating: opponentRating || myRating,
        opponentRating,
        myRating,
        time: LR.formatTimeControl(tags.TimeControl),
        event: tags.Event || '',
        date: rawDate,
        timestamp,
        url: `/game/${tags.GameId}`,
      };
    }).filter(Boolean).sort((a, b) => b.timestamp - a.timestamp);
  };

  LR.formatJoined = (ms) => {
    if (!ms) return '';
    try { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(ms)); } catch (_) { return ''; }
  };
  LR.formatPlayTime = (seconds) => {
    const total = Number(seconds) || 0;
    if (!total) return '0m';
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
  };
  LR.formatShortDate = (ms) => {
    if (!ms) return '';
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(date);
  };
  LR.formatChatDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    return new Intl.DateTimeFormat('en', sameDay ? { hour: '2-digit', minute: '2-digit' } : { month: 'short', day: 'numeric' }).format(date);
  };

  LR.perf = (key) => {
    const perf = LR.state.user?.perfs?.[key];
    return perf && typeof perf === 'object' ? perf : {};
  };
  LR.ratingText = (key) => {
    const perf = LR.perf(key);
    if (!perf.rating) return '—';
    return `${perf.rating}${perf.prov ? '?' : ''}`;
  };
  LR.ratingNumber = (key, fallback = 1500) => {
    const rating = Number(LR.perf(key).rating);
    return rating || fallback;
  };

  LR.avatarCache = LR.avatarCache || {};
  LR.avatarFor = async (username, fresh = false) => {
    const key = String(username || '').toLowerCase();
    if (!key) return '';
    if (!fresh && key in LR.avatarCache) return LR.avatarCache[key];
    const url = await LR.api.avatar(username).catch(() => '');
    LR.avatarCache[key] = url;
    return url;
  };

  LR.loadBootData = async (username, { games = true, history = true, learn = true, avatar = true } = {}) => {
    const jobs = [
      LR.api.user(username),
      history ? LR.api.ratingHistory(username) : Promise.resolve([]),
      learn ? LR.api.learn() : Promise.resolve(null),
      avatar ? LR.api.avatar(username) : Promise.resolve(''),
      games ? LR.api.games(username).catch(() => []) : Promise.resolve([]),
    ];
    const [userRes, historyRes, learnRes, avatarRes, gamesRes] = await Promise.allSettled(jobs);
    if (userRes.status === 'rejected') throw userRes.reason;
    LR.state.user = userRes.value;
    LR.state.ratingHistory = historyRes.status === 'fulfilled' ? historyRes.value : [];
    LR.state.learn = learnRes.status === 'fulfilled' ? learnRes.value : null;
    LR.state.avatar = avatarRes.status === 'fulfilled' ? avatarRes.value : '';
    LR.state.games = gamesRes.status === 'fulfilled' ? gamesRes.value : [];
    LR.state.username = LR.state.user?.username || username;
    return LR.state;
  };

  /* ------------------------------------------------------------------ rail + shell */
  LR.rail = (active = '') => {
    const username = LR.state.me || LR.state.username || '';
    const profile = username ? `/@/${encodeURIComponent(username)}` : '/login';
    const item = (key, href, label, iconName) => `<a class="ref-rail-link ${active === key ? 'active' : ''}" href="${href}" aria-label="${label}" title="${label}">${LR.icon(iconName, 19)}</a>`;
    return `<aside class="ref-rail" aria-label="Lichess navigation">
      <a class="ref-rail-logo" href="/" aria-label="Lichess home" title="Lichess home">${LR.logo(23)}</a>
      <nav class="ref-rail-pill" aria-label="Primary">
        ${item('home', '/', 'Home', 'home')}
        ${item('play', '/?play=ai#ai', 'Play against the computer', 'monitor')}
        ${item('friend', '/?play=friend#friend', 'Play a friend', 'users')}
        ${item('tools', '/account', 'Account and tools', 'wrench')}
      </nav>
      <div class="ref-rail-pill ref-rail-bottom">
        <a class="ref-rail-profile" href="${profile}" aria-label="Your Lichess profile" title="${LR.esc(username || 'Profile')}">${LR.avatar(LR.state.avatar, username, 'ref-avatar')}</a>
        ${item('settings', '/account/preferences/notification', 'Preferences', 'settings')}
        <a class="ref-rail-link" href="/logout" aria-label="Log out" title="Log out">${LR.icon('logout', 18)}</a>
      </div>
    </aside>`;
  };

  LR.shell = (mainHtml, { active = '', mainClass = '' } = {}) => `<div class="ref-backdrop" aria-hidden="true"></div>
    <div class="ref-shell">
      ${LR.rail(active)}
      <main class="ref-main ${mainClass}">${mainHtml}</main>
    </div>`;

  LR.loadingHtml = (message = 'Loading your real Lichess data…') => `<div class="ref-loading"><span class="ref-loading-knight">${LR.logo(24)}</span><strong>${LR.esc(message)}</strong><span class="ref-mono">Connecting to lichess.org</span></div>`;

  LR.messageHtml = (title, message, link = '', linkLabel = 'Open Lichess') => `<div class="ref-message"><span class="ref-loading-knight">${LR.logo(24)}</span><h1>${LR.esc(title)}</h1><p>${LR.esc(message)}</p>${link ? `<a href="${LR.esc(link)}">${LR.esc(linkLabel)}</a>` : ''}</div>`;

  LR.toast = (message) => {
    const root = document.getElementById(LR.ROOT_ID);
    if (!root) return;
    root.querySelectorAll('.ref-toast').forEach((node) => node.remove());
    const toast = document.createElement('div');
    toast.className = 'ref-toast';
    toast.textContent = message;
    root.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
  };

  LR.setRoot = (inner) => {
    const root = document.getElementById(LR.ROOT_ID);
    if (!root) return;
    root.innerHTML = inner;
    LR.renderModal();
  };

  LR.modalHtml = () => {
    const s = LR.state.setup;
    const variants = [
      ['standard', 'Classic'], ['chess960', 'Chess960'], ['kingOfTheHill', 'King of the Hill'], ['threeCheck', 'Three-check'],
      ['antichess', 'Antichess'], ['atomic', 'Atomic'], ['horde', 'Horde'], ['racingKings', 'Racing Kings'], ['crazyhouse', 'Crazyhouse'],
    ];
    const selectField = (label, key, options, extra = '') => `<label class="ref-field ${extra}"><span>${label}</span><select data-setup="${key}">${options.map(([value, text]) => `<option value="${value}" ${String(s[key]) === String(value) ? 'selected' : ''}>${text}</option>`).join('')}</select>${LR.icon('down', 14)}</label>`;
    const modes = s.timeMode === 'realTime' ? 'Real time' : s.timeMode === 'correspondence' ? 'Correspondence' : 'Unlimited';
    const typeOptions = [['casual', 'Casual'], ['rated', 'Rated']];
    const timeOptions = [['realTime', 'Real time'], ['correspondence', 'Correspondence'], ['unlimited', 'Unlimited']];
    const colorOptions = [['random', 'Random'], ['white', 'White'], ['black', 'Black']];
    const slider = (key, label, min, max) => `<div class="ref-slider-field"><div class="ref-slider-label"><span>${label}</span><strong data-setup-value="${key}">${s[key]}</strong></div><div class="ref-slider-track"><input type="range" min="${min}" max="${max}" step="1" value="${s[key]}" data-input="setup-range" data-setup-range="${key}" aria-label="${label}"></div></div>`;
    let kindFields = '';
    if (s.type === 'ai') {
      kindFields = selectField('Computer level', 'level', Array.from({ length: 8 }, (_, i) => [i + 1, `Level ${i + 1}`]));
    } else if (s.type === 'friend') {
      kindFields = `<label class="ref-field"><span>Friend's username</span><input type="text" data-input="setup-field" data-setup="friend" value="${LR.esc(s.friend)}" placeholder="e.g. DrNykterstein" autocomplete="off" spellcheck="false"></label>`;
    } else {
      kindFields = selectField('Opponent rating', 'ratingRange', [['', 'Any rating'], ['-500-500', 'Within 500 of me'], ['-300-300', 'Within 300 of me'], ['-200-200', 'Within 200 of me'], ['-100-100', 'Within 100 of me'], ['1800-2400', '1800 – 2400'], ['1200-1800', '1200 – 1800']]);
    }
    const timeFields = s.timeMode === 'realTime'
      ? slider('time', 'Minutes per side', 1, 60) + slider('increment', 'Increment in seconds', 0, 30)
      : s.timeMode === 'correspondence'
        ? selectField('Days per turn', 'days', [1, 2, 3, 5, 7, 10, 14].map((d) => [d, `${d} day${d > 1 ? 's' : ''}`]))
        : '';
    const titles = { hook: 'New game', ai: 'New game · VS Computer', friend: 'New game · VS Friend' };
    return `<div class="ref-modal-backdrop" data-setup-backdrop role="presentation">
      <section class="ref-modal" role="dialog" aria-modal="true" aria-label="${titles[s.type] || 'New game'}">
        <form class="ref-modal-form" data-setup-form novalidate>
          <div class="ref-modal-head"><span class="ref-modal-badge">${LR.logo(16)}</span><h2>${titles[s.type] || 'New game'}</h2><button type="button" class="ref-modal-close" data-action="close-setup" aria-label="Close">${LR.icon('x', 17)}</button></div>
          <div class="ref-field-row">
            ${selectField('Type', 'mode', typeOptions)}
            ${selectField('Mode', 'variant', variants)}
          </div>
          <div class="ref-field-row">
            ${selectField('Time control', 'timeMode', timeOptions)}
            ${selectField('Choose a side', 'color', colorOptions)}
          </div>
          ${kindFields}
          ${timeFields}
          <div class="ref-setup-error" data-setup-error role="alert">${LR.esc(s.error || '')}</div>
          <div class="ref-modal-actions">
            <span class="ref-setup-status">${LR.esc(s.status || (s.type === 'hook' ? 'Open seek in the real lobby' : s.type === 'ai' ? 'Played on lichess.org' : 'Private challenge'))}</span>
            <button type="button" class="ref-btn" data-action="close-setup">Cancel</button>
            <button type="submit" class="ref-btn ref-btn--dark" ${s.busy ? 'disabled' : ''}>${s.busy ? (s.type === 'hook' ? 'Searching…' : 'Creating…') : 'Create'}</button>
          </div>
        </form>
        <div class="ref-modal-art" aria-hidden="true"><span class="ref-modal-art-label ref-mono">${LR.esc(modes.toUpperCase())} · ${LR.esc(variants.find(([v]) => v === s.variant)?.[1] || 'Classic')}</span></div>
      </section>
    </div>`;
  };

  LR.renderModal = () => {
    const root = document.getElementById(LR.ROOT_ID);
    if (!root) return;
    root.querySelectorAll('.ref-modal-backdrop').forEach((node) => node.remove());
    if (LR.state.setup.open) root.insertAdjacentHTML('beforeend', LR.modalHtml());
  };
})();
