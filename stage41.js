/* MathSpace Stage 41 — New Year garlands around the MathSpace logo and around every lesson / test title.
   Works with the winter theme from stage40.js (shown while the theme is on, hidden when it is off). No SQL.
   Load LAST (after stage40.js). */
(function () {
  'use strict';
  if (window.__ms41) return;
  window.__ms41 = true;

  const COL = ['#ff4d5e', '#ffd23f', '#3ddc84', '#4aa8ff'];
  const NS = 'http://www.w3.org/2000/svg';

  const css = document.createElement('style');
  css.id = 'ms41-style';
  css.textContent = `
  @keyframes ms41-tw{0%,100%{opacity:1}50%{opacity:.45}}
  html.ms40 .pill.green{color:#208a58}
  html.ms40 .pill.amber{color:#a8780c}
  html:not(.ms40) .ms41-w{display:none}
  .ms41-w{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:2}
  .ms41-w svg{position:absolute;left:0;top:0;overflow:visible}
  html.ms40 .ms41-t,html.ms40 .ms41-h,html.ms40 .brand,html.ms40 .logo{isolation:isolate}
  .ms41-w .g0{animation:ms41-tw 2.2s ease-in-out infinite}
  .ms41-w .g1{animation:ms41-tw 2.2s ease-in-out -.55s infinite}
  .ms41-w .g2{animation:ms41-tw 2.2s ease-in-out -1.1s infinite}
  .ms41-w .g3{animation:ms41-tw 2.2s ease-in-out -1.65s infinite}
  html.ms40 .brand::after,html.ms40 .logo::after{content:none!important}
  html.ms40 .brand,html.ms40 .logo{position:relative}
  html.ms40 .ms41-h{position:relative;width:fit-content}
  html.ms40 .ms41-t{position:relative}
  @media (prefers-reduced-motion:reduce){.ms41-w .g0,.ms41-w .g1,.ms41-w .g2,.ms41-w .g3{animation:none}}
  @media print{.ms41-w{display:none}}`;
  document.head.appendChild(css);

  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };

  function layer(box, cls, W, H, z) {
    let l = box.querySelector('.' + cls);
    if (!l) { l = document.createElementNS(NS, 'svg'); l.setAttribute('class', cls); box.appendChild(l); }
    l.style.zIndex = z; l.setAttribute('width', W); l.setAttribute('height', H);
    l.textContent = '';
    return l;
  }

  /* одна гірлянда під текстом: тонкий темний дріт дугами (гострі піки), лампочки висять донизу */
  function wrap(target) {
    let box = target.querySelector(':scope > .ms41-w');
    if (!box) { box = document.createElement('span'); box.className = 'ms41-w'; target.appendChild(box); }
    const W = target.offsetWidth, H = target.offsetHeight;
    if (!W || !H) return;
    if (box.dataset.sz === W + 'x' + H) return;
    box.dataset.sz = W + 'x' + H;
    const svg = layer(box, 'ms41-front', W, H, 2);
    // межі самого напису
    const tr = target.getBoundingClientRect(); let L = 1e9, Rr = -1e9, Bt = -1e9;
    [...target.childNodes].forEach(n => {
      if (n === box) return;
      const rg = document.createRange(); rg.selectNode(n);
      [...rg.getClientRects()].forEach(q => { if (q.width < 1) return; L = Math.min(L, q.left); Rr = Math.max(Rr, q.right); Bt = Math.max(Bt, q.bottom); });
    });
    if (Rr < 0) { L = tr.left; Rr = tr.right; Bt = tr.bottom; }
    const xs = L - tr.left, TW = Rr - L, y0 = Bt - tr.top - 1;
    // синусоїда: ціле число хвиль на довжину напису
    const n = Math.max(1, Math.round(TW / 40)), lam = TW / n, A = 3.5, yc = y0 + A + 1;
    const Y = x => yc + A * Math.sin(2 * Math.PI * (x - xs) / lam);
    let d = '';
    for (let x = xs; x <= xs + TW + .01; x += 1.5) d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + Y(x).toFixed(1);
    svg.appendChild(el('path', { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', stroke: '#1d3b2f', 'stroke-width': 1.1 }));
    let k = 0;
    for (let x = xs + lam / 8; x <= xs + TW - 2; x += lam / 3, k++) {
      const y = Y(x), ci = k % 4, c = COL[ci];
      const b = el('g', { class: 'g' + ci, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(.62)` });
      b.appendChild(el('circle', { cx: 0, cy: 5.5, r: 7.5, fill: c, opacity: .3 }));
      b.appendChild(el('rect', { x: -1.5, y: -1, width: 3, height: 3.2, rx: .8, fill: '#243f33' }));
      b.appendChild(el('ellipse', { cx: 0, cy: 5.5, rx: 3.2, ry: 4.2, fill: c }));
      b.appendChild(el('ellipse', { cx: -1, cy: 4.3, rx: .9, ry: 1.3, fill: '#fff', opacity: .8 }));
      svg.appendChild(b);
    }
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => es.forEach(e => wrap(e.target))) : null;
  function dress(target) { wrap(target); if (ro && !target.dataset.ms41ro) { target.dataset.ms41ro = '1'; ro.observe(target); } }

  /* ---------- які елементи вважати назвою уроку або тесту ---------- */
  const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const RE_STAFF_LESSON = new RegExp('#/t/lessons/' + ID + '/' + ID + '$', 'i');   // викладач: урок учня
  const RE_ONE_ID_LESSON = new RegExp('#/t/lessons/' + ID + '$', 'i');             // учень: урок
  const RE_LIB = new RegExp('#/t/library/' + ID + '$', 'i');                       // бібліотека тестів
  const GENERIC = /^(матеріали|тест|домашнє завдання|спроби учня|що хочете створити\??|час на тест|завдання тесту|нова вправа|вправи|моя бібліотека уроків|мої тести|бібліотека тестів)/i;

  const ALL = true;   // змінити на true, коли ефект на логотипі схвалено
  const mark = (e, block) => {
    if (!e || e.dataset.ms41) return;
    e.dataset.ms41 = '1';
    e.classList.add(block ? 'ms41-h' : 'ms41-t');
    dress(e);
  };

  function decorate() {
    if (!document.documentElement.classList.contains('ms40')) return;
    document.querySelectorAll('.side .brand, .logo').forEach(dress);
    if (!window.__ms41_all && !ALL) return;   // демо: поки що лише логотип
    const main = document.querySelector('.main');
    if (!main) return;
    const student = typeof S !== 'undefined' && S.profile && S.profile.role === 'student';

    // 1) рядки списків: назва уроку або тесту
    main.querySelectorAll('.row').forEach(row => {
      if (row.querySelector('[data-ms41]')) return;
      const a = [...row.querySelectorAll('a[href^="#/t/"]')].find(x => {
        const h = x.getAttribute('href');
        return RE_STAFF_LESSON.test(h) || RE_LIB.test(h) || (student && RE_ONE_ID_LESSON.test(h));
      });
      if (!a) return;
      const b = row.querySelector('b');
      if (b && !b.closest('.end')) mark(b, false);
    });

    // 2) заголовок сторінки уроку або тесту
    const h = location.hash;
    const onPage = RE_STAFF_LESSON.test(h) || RE_LIB.test(h) || (student && RE_ONE_ID_LESSON.test(h));
    if (onPage) {
      const title = [...main.querySelectorAll('h2')].find(x =>
        !x.closest('.notice') && !x.dataset.ms41 && !GENERIC.test(x.textContent.trim()));
      if (title) mark(title, true);
    }
  }

  let timer = 0;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(decorate, 60); };
  document.addEventListener('ms:rendered', schedule);
  window.addEventListener('hashchange', schedule);
  // тема може бути ввімкнена пізніше (кнопка ❄️), тому перевіряємо ще й після кліку
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#ms40-btn')) setTimeout(decorate, 100); });
  setTimeout(decorate, 1200);
})();
