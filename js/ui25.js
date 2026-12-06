/* v16.4：下バーの絵、ショートカット行、世界のクイックシート */
(function () {
const C = window.CORE, F = window.FXS, K = () => window.UIK, X = window.UIX;
const $ = (q) => document.querySelector(q);
const COL = { skill: '#b58cff', grow: '#6fe3a0', battle: '#ff6a7a', gear: '#ffa24a', world: '#6ab8ff', book: '#5ee0d0', sys: '#c4bfd6', map: '#6ab8ff', goal: '#ffd45a', bounty: '#ff8a98', trial: '#ff9f6a', hidden: '#c79bff', corr: '#9ffcff', arena: '#ffd45a', road: '#8fe3b0', title: '#ffd45a' };
const IC = {
  skill: '<path d="M12 3l2.5 6 6.5.5-5 4.3 1.6 6.4L12 16.8 6.4 20.2 8 13.8 3 9.5l6.5-.5z"/>',
  grow: '<path d="M12 20V6M6 12l6-6 6 6M6 20h12"/>',
  battle: '<path d="M5 19L19 5M14 5h5v5M7 17l-3 3M9 13l2 2"/>',
  gear: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  book: '<path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3zM8 20V4"/>',
  sys: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  title: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 13v4M8 20h8"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  goal: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
  bounty: '<path d="M12 3a7 7 0 00-4 12.7V19h8v-3.7A7 7 0 0012 3zM9.5 11h.01M14.5 11h.01M10 19v2M14 19v2"/>',
  trial: '<path d="M4 21h16M6 21V9l6-5 6 5v12M10 21v-5h4v5"/>',
  hidden: '<path d="M12 3l8 9-8 9-8-9zM12 8l3.5 4-3.5 4-3.5-4z"/>',
  corr: '<path d="M5 21V10a7 7 0 0114 0v11M9 21v-8a3 3 0 016 0v8"/>',
  arena: '<path d="M4 18l-1-10 5 4 4-7 4 7 5-4-1 10zM4 21h16"/>',
  road: '<path d="M12 3v18M5 6h10l3 2.5-3 2.5H5zM19 13H9l-3 2.5L9 18h10z"/>'
};
const svg = (n, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${COL[n]}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

/* 下バーと上のショートカットに絵を付ける */
function icons() {
  document.querySelectorAll('#tabs button').forEach((b) => { const t = b.dataset.t, n = b.textContent; b.innerHTML = `<span class="ico">${svg(t, 26)}</span><span class="lbl">${n}</span>`; b.setAttribute('aria-label', n); });
  document.querySelectorAll('#subtabs button').forEach((b) => { const k = b.dataset.t || (b.dataset.go === 'goal' ? 'title' : 'map'), n = b.textContent; b.innerHTML = `${svg(k, 18)}<span>${n}</span>`; });
}

/* 世界のクイックシート */
let sheet = null;
const closeSheet = () => { if (sheet) { sheet.hidden = true; } };
function openSheet() {
  const { state, tabOpen, worldViews, go, setTab } = K();
  if (!sheet) { sheet = document.createElement('div'); sheet.id = 'wsheet'; sheet.hidden = true; sheet.onclick = (e) => { if (e.target === sheet) closeSheet(); }; document.body.append(sheet); document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); }); }
  const todos = C.todos(state), mark = (tab, view) => todos.some((x) => x.tab === tab && (!view || x.view === view));
  const items = worldViews().map(([v, l]) => ({ k: v, l, dot: mark('world', v), f: () => go('world', v, {}) }));
  if (tabOpen('book')) items.push({ k: 'book', l: '図鑑', dot: mark('book'), f: () => setTab('book') });
  items.push({ k: 'sys', l: '記録', dot: mark('sys'), f: () => setTab('sys') });
  sheet.innerHTML = '<div class="sheet" role="dialog" aria-label="世界のメニュー"><header><b>世界</b><button class="all">すべて見る ›</button></header><div class="grid"></div></div>';
  const g = sheet.querySelector('.grid');
  for (const it of items) { const b = document.createElement('button'); b.style.setProperty('--c', COL[it.k]); b.innerHTML = `${svg(it.k, 24)}<span>${it.l}</span>${it.dot ? '<i class="rd"></i>' : ''}`; b.dataset.k = 'ws-' + it.k; b.onclick = () => { F.SFX.tap(); closeSheet(); it.f(); }; g.append(b); }
  sheet.querySelector('.all').onclick = () => { F.SFX.tap(); closeSheet(); setTab('world'); };
  const nav = $('#tabs').getBoundingClientRect(), box = sheet.firstChild; box.style.bottom = Math.max(0, innerHeight - nav.top + 6) + 'px';
  sheet.hidden = false;
}
X.sheetOpen = () => !!(sheet && !sheet.hidden);

function wire() {
  icons();
  const wb = $('#tabs [data-t=world]'), old = wb.onclick, T = window.TUTORIAL;
  wb.onclick = function (e) {
    const { state, game } = K();
    if (T.active || T.pending(state, game, 'world')) return old.call(wb, e);
    F.unlock(); F.SFX.tap(); if (X.sheetOpen()) closeSheet(); else openSheet();
  };
  document.querySelectorAll('#tabs button').forEach((b) => { if (b !== wb) { const o = b.onclick; b.onclick = (e) => { closeSheet(); return o.call(b, e); }; } });
  document.querySelectorAll('#subtabs [data-go]').forEach((b) => { b.onclick = () => { F.unlock(); F.SFX.tap(); K().go('world', b.dataset.go, {}); }; });
  setInterval(() => { const on = K().tabOpen('world'); document.querySelectorAll('#subtabs [data-go]').forEach((b) => { b.hidden = !on; }); }, 500);
}

/* 切り替え帯は、選んでいるものが見える位置へ */
X.after = function (p) { p.querySelectorAll('.seg, .chapters').forEach((s) => { const a = s.querySelector('[aria-pressed=true]'); if (a) s.scrollLeft = Math.max(0, a.offsetLeft - (s.clientWidth - a.offsetWidth) / 2); }); };

wire();
})();
