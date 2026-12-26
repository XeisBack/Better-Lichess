(() => {
  const LR = window.LR;
  const login = document.getElementById('app-login');
  const form = document.getElementById('login-form');
  const status = document.getElementById('login-status');
  let apiToken = localStorage.getItem('betterLichessToken') || '';

  // The desktop app talks to Lichess' public API instead of Firefox's same-origin session.
  LR.pageUrl = (path) => `https://lichess.org${path}`;
  LR.absUrl = (url) => { try { return url ? new URL(url, 'https://lichess.org').href : ''; } catch (_) { return ''; } };
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (apiToken && url.startsWith('https://lichess.org/api/')) {
      init.headers = { ...(init.headers || {}), Authorization: `Bearer ${apiToken}` };
    }
    return nativeFetch(input, init);
  };

  const savedTheme = localStorage.getItem('betterLichessTheme') === 'dark' ? 'dark' : 'light';
  LR.applyTheme(savedTheme);

  const enhanceApp = () => {
    const bottom = document.querySelector(`#${LR.ROOT_ID} .ref-rail-bottom`);
    if (!bottom || bottom.querySelector('[data-app-theme]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ref-rail-link';
    button.dataset.appTheme = 'true';
    button.title = 'Toggle dark mode';
    button.setAttribute('aria-label', 'Toggle dark mode');
    button.innerHTML = LR.icon('palette', 18);
    button.addEventListener('click', () => {
      const next = LR.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('betterLichessTheme', next);
      LR.applyTheme(next);
    });
    bottom.appendChild(button);
  };
  const originalSetRoot = LR.setRoot;
  LR.setRoot = (inner) => { originalSetRoot(inner); enhanceApp(); };

  // Lichess links open in the user's default browser; the app stays on the dashboard.
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('data:')) return;
    event.preventDefault();
    try { window.open(new URL(href, 'https://lichess.org').href, '_blank'); } catch (_) { /* noop */ }
  });

  const showError = (message) => { status.textContent = message; status.className = 'error'; };

  const startDashboard = async (username) => {
    status.textContent = 'Loading your real Lichess data…';
    status.className = '';
    LR.state.me = username;
    LR.state.username = username;
    try {
      await LR.loadBootData(username);
      const preferredMode = LR.STAT_MODES.find((mode) => LR.ratingPoints(mode.key).length);
      if (preferredMode) LR.state.statMode = preferredMode.key;
      LR.ensureRoot();
      LR.setRoot(LR.homeHtml());
      login.style.display = 'none';
      enhanceApp();
    } catch (error) {
      showError(error?.message || 'Could not load Lichess data. Check the username and try again.');
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('username').value.trim();
    const token = document.getElementById('token').value.trim();
    if (!name) { showError('Enter your Lichess username.'); return; }
    apiToken = token;
    localStorage.setItem('betterLichessUsername', name);
    localStorage.setItem('betterLichessToken', token);
    await startDashboard(name);
  });

  document.getElementById('username').value = localStorage.getItem('betterLichessUsername') || '';
  document.getElementById('token').value = apiToken;
})();
