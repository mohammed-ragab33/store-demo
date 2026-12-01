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
   Search & filter (works for any list):
     <div data-list-id="meds"> ... <div data-cat="cold" data-keywords="باراسيتامول"> ... </div>
     <input data-search="meds">                    live search (Arabic-normalized) over items' text + data-keywords
     <div data-filter-for="meds"><span data-filter="all" class="chip selected">الكل</span><span data-filter="cold">…</span></div>
     <div data-filter-section> heading + items </div>  hidden automatically when none of its items match
     <div data-empty="meds" style="display:none">مفيش نتايج</div>
     data-go="meds" data-focus="meds"             navigate then focus that list's search box
     data-go="meds" data-pick="meds:cold"         navigate and preselect a filter chip
     data-go="menu" data-scroll="section-id"      navigate then scroll to an element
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
    if (location.hash.slice(1) !== name) history.pushState(null, '', '#' + name);
    show(name);
  }

  // ---------- Search & filter ----------
  const norm = t => (t || '').toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();
  function applyFilter(id) {
    const list = $(`[data-list-id="${id}"]`);
    if (!list) return;
    const chip = $(`[data-filter-for="${id}"] [data-filter].selected`);
    const cat = chip ? chip.dataset.filter : 'all';
    const input = $(`[data-search="${id}"]`);
    const q = norm(input && input.value);
    let shown = 0;
    $$('[data-cat]', list).forEach(it => {
      const okCat = cat === 'all' || it.dataset.cat.split(' ').includes(cat);
      const okQ = !q || q.split(' ').every(w => norm(it.textContent + ' ' + (it.dataset.keywords || '')).includes(w));
      it.style.display = okCat && okQ ? '' : 'none';
      if (okCat && okQ) shown++;
    });
    $$('[data-filter-section]', list).forEach(sec => {
      sec.style.display = $$('[data-cat]', sec).some(i => i.style.display !== 'none') ? '' : 'none';
    });
    const empty = $(`[data-empty="${id}"]`);
    if (empty) empty.style.display = shown ? 'none' : '';
  }
  function pickFilter(id, cat) {
    $$(`[data-filter-for="${id}"] [data-filter]`).forEach(c => c.classList.toggle('selected', c.dataset.filter === cat));
    applyFilter(id);
  }
  document.addEventListener('input', e => {
    const inp = e.target.closest('[data-search]');
    if (inp) applyFilter(inp.dataset.search);
  });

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
    const f = e.target.closest('[data-filter]');
    if (f) { const g = f.closest('[data-filter-for]'); if (g) pickFilter(g.dataset.filterFor, f.dataset.filter); }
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
    if (el.dataset.pick) { const [id, cat] = el.dataset.pick.split(':'); pickFilter(id, cat); }
    if (el.dataset.focus) { const inp = $(`[data-search="${el.dataset.focus}"]`); if (inp) inp.focus(); }
    if (el.dataset.scroll) { const t = document.getElementById(el.dataset.scroll); if (t) t.scrollIntoView({ block: 'start' }); }
  });

  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  window.proto = { go, toast: showToast, openSheet, closeSheet, refresh, filter: applyFilter, pickFilter, state: cfg.state };
  show(location.hash.slice(1));
})();
