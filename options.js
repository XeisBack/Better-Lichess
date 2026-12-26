(() => {
  const status = document.getElementById('status');
  const radios = [...document.querySelectorAll('input[name="theme"]')];
  const fallback = window.LR_DEFAULT_THEME === 'dark' ? 'dark' : 'light';

  const setStatus = (text, kind = '') => {
    status.textContent = text;
    status.className = kind;
  };

  const select = (theme) => {
    radios.forEach((radio) => { radio.checked = radio.value === theme; });
  };

  const init = async () => {
    let theme = fallback;
    try {
      const stored = await browser.storage.local.get('lrTheme');
      if (stored.lrTheme === 'light' || stored.lrTheme === 'dark') theme = stored.lrTheme;
    } catch (_) { /* use the packaged default */ }
    select(theme);
    setStatus('Changes are saved automatically.');
  };

  radios.forEach((radio) => {
    radio.addEventListener('change', async () => {
      if (!radio.checked) return;
      try {
        await browser.storage.local.set({ lrTheme: radio.value });
        setStatus(`Saved: ${radio.value === 'dark' ? 'Dark' : 'Light'} mode. Reload lichess.org to see it everywhere.`, 'ok');
      } catch (error) {
        setStatus(`Could not save: ${error.message}`, 'error');
      }
    });
  });

  init();
})();
