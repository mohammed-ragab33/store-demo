/* Prototype runtime: screen router, tab bar, sheets, toasts.
   Markup conventions (no JS needed in the app itself):
     <section class="screen" data-screen="home" data-tabbar>   a screen (data-tabbar = show tab bar)
     data-go="details"        navigate to a screen
     data-back                go back
     data-tab="home"          tab bar button (inside <nav class="tabbar">)
     data-sheet="filters"     open <div class="sheet" id="filters">
     data-close               close open sheet
     data-toast="تمت الإضافة"  show a toast
     data-fill="key"          element text is filled from PROTO.state[key]
     data-set="key=value"     set PROTO.state[key] and refresh data-fill elements
*/
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const cfg = window.PROTO || {};
  cfg.state = cfg.state || {};

  // Brand color
  if (cfg.primary) document.documentElement.style.setProperty('--primary', cfg.primary);
  if (cfg.primarySoft) document.documentElement.style.setProperty('--primary-soft', cfg.primarySoft);

  // Wrap #app in a phone frame
  const app = $('#app');
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.innerHTML = '<div class="device"></div>' +
    '<div class="stage-caption">نموذج أولي تفاعلي — <b>' + (cfg.name || '') + '</b> · افتح الرابط من موبايلك لتجربة كاملة</div>';
  app.parentNode.insertBefore(stage, app);
  $('.device', stage).appendChild(app);

  // Status bar
  const sb = document.createElement('div');
  sb.className = 'statusbar';
  sb.innerHTML = '<span>9:41</span><span>●●● ▮</span>';
  app.prepend(sb);

  // Toast + backdrop
  const toast = document.createElement('div'); toast.className = 'toast'; app.appendChild(toast);
  const backdrop = document.createElement('div'); backdrop.className = 'sheet-backdrop'; app.appendChild(backdrop);

  const screens = $$('.screen[data-screen]');
  const tabbar = $('.tabbar');
  if (tabbar) app.appendChild(tabbar);
  $$('.sheet').forEach(s => app.appendChild(s));

  function show(name) {
    const target = screens.find(s => s.dataset.screen === name) || screens[0];
    if (!target) return;
    screens.forEach(s => s.classList.toggle('active', s === target));
    target.scrollTop = 0;
    const withTabs = target.hasAttribute('data-tabbar');
    if (tabbar) {
      tabbar.classList.toggle('visible', withTabs);
      target.classList.toggle('has-tabbar', withTabs);
      $$('[data-tab]', tabbar).forEach(b => b.classList.toggle('active', b.dataset.tab === target.dataset.screen));
    }
    closeSheet();
    if (typeof cfg.onScreen === 'function') cfg.onScreen(target.dataset.screen, cfg.state);
    refresh();
  }

  function go(name) {
    if (location.hash.slice(1) === name) show(name); else location.hash = name;
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  function openSheet(id) {
    const s = document.getElementById(id);
    if (!s) return;
    s.classList.add('open'); backdrop.classList.add('open');
  }
  function closeSheet() {
    $$('.sheet.open').forEach(s => s.classList.remove('open'));
    backdrop.classList.remove('open');
  }

  function refresh() {
    $$('[data-fill]').forEach(el => {
      const v = cfg.state[el.dataset.fill];
      if (v !== undefined) el.textContent = v;
    });
    if (window.lucide) window.lucide.createIcons();
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-go],[data-back],[data-tab],[data-sheet],[data-close],[data-toast],[data-set]');
    if (!el) { if (e.target === backdrop) closeSheet(); return; }
    if (el.dataset.set) {
      el.dataset.set.split(';').forEach(pair => {
        const i = pair.indexOf('=');
        if (i > 0) cfg.state[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
      });
      refresh();
    }
    if (el.hasAttribute('data-close')) closeSheet();
    if (el.dataset.sheet) openSheet(el.dataset.sheet);
    if (el.dataset.toast) showToast(el.dataset.toast);
    if (el.hasAttribute('data-back')) history.length > 1 ? history.back() : go(screens[0].dataset.screen);
    const dest = el.dataset.go || el.dataset.tab;
    if (dest) go(dest);
  });

  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  window.proto = { go, toast: showToast, openSheet, closeSheet, refresh, state: cfg.state };
  show(location.hash.slice(1));
})();
