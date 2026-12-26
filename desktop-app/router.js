(() => {
  const LR = window.LR;
  const { esc, icon } = LR;

  LR.waitForElement = (getter, timeout = 8000) => new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      let el = null;
      try { el = getter(); } catch (_) { el = null; }
      if (el) { resolve(el); return; }
      if (Date.now() - started >= timeout) { resolve(null); return; }
      setTimeout(tick, 60);
    };
    tick();
  });

  /* ------------------------------------------------------------------ root */
  LR.bindRoot = (root) => {
    if (root.dataset.refBound) return;
    root.dataset.refBound = '1';
    root.addEventListener('click', (event) => {
      const backdrop = event.target.closest('[data-setup-backdrop]');
      if (backdrop && event.target === backdrop) {
        const fn = LR.actions['close-setup'];
        if (fn) fn(event, backdrop);
        return;
      }
      const el = event.target.closest('[data-action]');
      if (!el || !root.contains(el)) return;
      const fn = LR.actions[el.dataset.action];
      if (typeof fn === 'function') fn(event, el);
    });
    root.addEventListener('input', (event) => {
      const el = event.target.closest('[data-input]');
      if (!el) return;
      const fn = LR.inputs[el.dataset.input];
      if (typeof fn === 'function') fn(event, el);
    });
    root.addEventListener('change', (event) => {
      const el = event.target.closest('[data-change]');
      if (!el) return;
      const fn = LR.changes[el.dataset.change];
      if (typeof fn === 'function') fn(event, el);
    });
    root.addEventListener('submit', (event) => {
      const form = event.target.closest('form');
      if (!form) return;
      if (form.matches('[data-setup-form]')) {
        event.preventDefault();
        const fn = LR.submits['setup-form'];
        if (fn) fn(event, form);
        return;
      }
      const key = form.dataset.form;
      if (!key) return;
      const fn = LR.submits[key];
      if (typeof fn === 'function') {
        event.preventDefault();
        fn(event, form);
      }
    });
  };

  LR.ensureRoot = () => {
    let root = document.getElementById(LR.ROOT_ID);
    if (root) return root;
    root = document.createElement('div');
    root.id = LR.ROOT_ID;
    root.setAttribute('data-ref-app', 'true');
    document.body.appendChild(root);
    document.body.classList.add('lichess-reference-active');
    LR.bindRoot(root);
    return root;
  };

  if (!document.documentElement.dataset.refKeysBound) {
    document.documentElement.dataset.refKeysBound = '1';
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !LR.state.setup.open) return;
      const fn = LR.actions['close-setup'];
      if (fn) fn(event);
    });
  }

  /* ------------------------------------------------------------------ injected pages */
  LR.bootInjected = async () => {
    if (document.getElementById(LR.ROOT_ID)) return;
    const root = document.createElement('div');
    root.id = LR.ROOT_ID;
    root.className = 'ref-root--floating';
    root.setAttribute('data-ref-app', 'floating');
    let username = LR.detectUsernameFromDom();
    LR.state.me = username;
    LR.state.username = username;
    const topImg = document.querySelector('#top .site-buttons img, #top img.user-avatar, #top .user-link img');
    LR.state.avatar = topImg?.getAttribute('src') ? LR.absUrl(topImg.getAttribute('src')) : '';
    root.innerHTML = LR.rail('');
    document.body.appendChild(root);
    try {
      if (!username) {
        const me = await LR.resolveAccount();
        if (me) { LR.state.me = me; LR.state.username = me; username = me; }
      }
      if (!LR.state.avatar && LR.state.me) {
        LR.state.avatar = await LR.avatarFor(LR.state.me);
      }
      root.innerHTML = LR.rail('');
    } catch (_) { /* the rail still works with whatever the real page exposed */ }
  };

  /* ------------------------------------------------------------------ wrapped pages */
  LR.wrappedKind = () => {
    const path = location.pathname;
    if (path === '/logout' || path === '/logout/') {
      return { kind: 'logout', title: 'Log out', active: '', rail: '' };
    }
    if (path === '/account' || path === '/account/' || path.startsWith('/account/')) {
      return { kind: 'account', profile: true, active: 'settings', rail: 'tools' };
    }
    let match = path.match(/^\/@\/([^/]+)\/following\/?$/);
    if (match) return { kind: 'following', profile: true, username: decodeURIComponent(match[1]), active: 'friends', rail: '' };
    match = path.match(/^\/@\/([^/]+)\/all\/?$/);
    if (match) return { kind: 'all', profile: true, username: decodeURIComponent(match[1]), active: 'games', rail: '' };
    match = path.match(/^\/insights\/([^/]+)\/?$/);
    if (match) return { kind: 'insights', profile: true, username: decodeURIComponent(match[1]), active: 'activity', rail: '' };
    return { kind: 'page', profile: false, active: '', rail: '' };
  };

  LR.logoutHeroHtml = (me) => `<section class="ref-hero ref-hero--light ref-hero--subpage">
    <div class="ref-hero-topline">
      <div class="ref-hero-search">
        <a class="ref-hero-search-icon" href="/" aria-label="Lichess home" title="Home">${icon('home', 18)}</a>
        <span class="ref-hero-search-pill ref-hero-search-static">Signed in as <strong>${esc(me || 'your Lichess account')}</strong></span>
      </div>
      <div class="ref-hero-actions">
        <a class="ref-circle-btn" href="/inbox" aria-label="Messages" title="Messages">${icon('message', 18)}</a>
        <a class="ref-circle-btn" href="/inbox?view=notifications" aria-label="Notifications" title="Notifications">${icon('bell', 18)}</a>
      </div>
    </div>
    <div class="ref-hero-copy ref-hero-copy--subpage"><h1>Log out</h1><p>Confirm below to sign out of lichess.org. Your account, games and studies stay safe.</p></div>
    <nav class="ref-hero-tabs" aria-label="Lichess sections"><a href="/">Home</a><a href="/training">Puzzles</a><a href="/learn">Learn</a></nav>
  </section>`;

  LR.bootWrapped = async () => {
    const root = LR.ensureRoot();
    root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.loadingHtml('Loading this Lichess page…')}`;
    const ctx = LR.wrappedKind();
    let me = '';
    try { me = await LR.resolveAccount(); } catch (_) { me = ''; }
    if (me) { LR.state.me = me; LR.state.username = me; }
    let ownUser = null;
    let viewedUser = null;
    let viewedAvatar = '';
    if (ctx.profile) {
      if (ctx.kind === 'account') {
        if (me) {
          const [uRes, aRes] = await Promise.allSettled([LR.api.user(me), LR.avatarFor(me)]);
          ownUser = uRes.status === 'fulfilled' && uRes.value ? uRes.value : { name: me, username: me };
          LR.state.user = ownUser;
          LR.state.avatar = aRes.status === 'fulfilled' ? aRes.value : '';
        }
      } else {
        const target = ctx.username || me;
        if (target) {
          const viewingSelf = me && target.toLowerCase() === me.toLowerCase();
          const [uRes, aRes] = await Promise.allSettled([LR.api.user(target), LR.avatarFor(target)]);
          viewedUser = uRes.status === 'fulfilled' && uRes.value ? uRes.value : { name: target, username: target };
          viewedAvatar = aRes.status === 'fulfilled' ? aRes.value : '';
          if (viewingSelf) {
            ownUser = viewedUser;
            LR.state.user = viewedUser;
            LR.state.avatar = viewedAvatar;
          }
        }
      }
    }
    let hero;
    if (ctx.kind === 'logout') {
      hero = LR.logoutHeroHtml(me);
    } else if (ctx.profile) {
      const heroUser = viewedUser || ownUser || { name: me || 'Player', username: me || '' };
      hero = LR.profileHeroHtml({
        user: heroUser,
        username: viewedUser?.username || (ctx.kind === 'account' ? me : ctx.username || me),
        avatarUrl: viewedAvatar || (ctx.kind === 'account' ? LR.state.avatar : ''),
        active: ctx.active || '',
        searchInput: null,
      });
    } else {
      hero = LR.logoutHeroHtml(me);
    }
    root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>
      <div class="ref-shell">
        ${LR.rail(ctx.rail || '')}
        <main class="ref-main">
          ${hero}
          <div class="ref-native-surface" data-native-surface>${LR.loadingHtml('Loading Lichess…')}</div>
        </main>
      </div>`;
    document.documentElement.classList.add('ref-mounted');
    const mainWrap = await LR.waitForElement(() => document.querySelector('#main-wrap') || document.querySelector('main'), 9000);
    const surface = root.querySelector('[data-native-surface]');
    if (!mainWrap || !surface) {
      if (surface) surface.innerHTML = LR.messageHtml('Unable to open this Lichess page', 'The Lichess page did not finish loading. Reload to try again.', location.pathname, 'Reload');
      return;
    }
    surface.innerHTML = '';
    surface.appendChild(mainWrap);
    document.documentElement.classList.add('ref-native');
  };

  /* ------------------------------------------------------------------ routing */
  const isPassthrough = (p) => {
    if (/^\/\.well-known/.test(p)) return true;
    if (/\.(pgn|gif|png|jpe?g|webp|svg|json|txt|zip|pdf|csv|ndjson|mp3|mp4|css|js|ico)$/i.test(p)) return true;
    return /^\/(login|signup|auth|password|email|appeal|report|mobile|api|assets|opening|editor|embed|game\/export|analysis\/embed)(\/|$)/.test(p);
  };

  const classify = () => {
    const p = location.pathname;
    if (isPassthrough(p)) return { type: 'passthrough' };
    if (p === '/' || p === '') return { type: 'custom', page: 'home' };
    if (p === '/inbox' || p === '/inbox/' || p.startsWith('/inbox/') || p === '/notify' || p === '/notify/' || p.startsWith('/notify/')) return { type: 'custom', page: 'messages' };
    if (p === '/account/preferences' || p === '/account/preferences/' || p === '/account/preferences/notification' || p === '/account/preferences/notification/') return { type: 'custom', page: 'prefs' };
    const profileMatch = p.match(/^\/@\/([^/]+)\/?$/);
    if (profileMatch) return { type: 'custom', page: 'profile', username: decodeURIComponent(profileMatch[1]) };
    if (p === '/account' || p === '/account/' || p.startsWith('/account/')) return { type: 'wrapped' };
    if (p === '/logout' || p === '/logout/') return { type: 'wrapped' };
    if (/^\/@\/[^/]+\/(following|all)\/?$/.test(p)) return { type: 'wrapped' };
    if (/^\/insights\/[^/]+\/?$/.test(p)) return { type: 'wrapped' };
    return { type: 'injected' };
  };

  // Desktop app mode loads the shared UI helpers without starting the Firefox router.
  if (window.LR_APP_MODE) return;

  const info = classify();

  if (info.type === 'custom') document.documentElement.classList.add('ref-custom');
  else if (info.type === 'wrapped') document.documentElement.classList.add('ref-wrapped');
  else if (info.type === 'injected') document.documentElement.classList.add('ref-injected');

  const start = async () => {
    await LR.themeReady;
    try {
      if (info.type === 'custom') {
        if (info.page === 'home') {
          await LR.bootHome();
        } else if (info.page === 'profile') {
          await LR.bootProfile(info.username);
        } else if (info.page === 'messages') {
          await LR.bootMessages();
        } else if (info.page === 'prefs') {
          await LR.bootPrefs();
        }
      } else if (info.type === 'wrapped') {
        await LR.bootWrapped();
      } else if (info.type === 'injected') {
        await LR.bootInjected();
      }
    } catch (error) {
      console.error('[Lichess Reference]', error);
      const root = document.getElementById(LR.ROOT_ID);
      if (root && info.type !== 'injected') {
        root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Something went wrong', error?.message || 'Please reload the page.', location.pathname, 'Reload')}`;
      } else if (info.type !== 'injected') {
        document.documentElement.classList.remove('ref-custom', 'ref-mounted');
      }
    }
  };

  if (info.type === 'passthrough') return;

  const onReady = () => {
    if (info.type === 'custom' && info.page === 'home') {
      window.addEventListener('hashchange', () => {
        if (location.pathname !== '/' && location.pathname !== '') return;
        const hasPlay = location.hash || new URLSearchParams(location.search).get('play');
        if (hasPlay) {
          LR.maybeOpenSetupFromUrl();
        } else if (LR.state.setup.open) {
          LR.state.setup.open = false;
          LR.state.setup.busy = false;
          LR.renderModal();
        }
      });
    }
    start();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady, { once: true });
  else onReady();
})();
