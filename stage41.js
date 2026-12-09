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
  html.ms40 .side .brand{padding:12px 16px;margin:10px 10px 8px}
  html.ms40 .logo{padding:12px 16px}
  html.ms40 .ms41-h{position:relative;display:inline-block;padding:9px 14px}
  html.ms40 .ms41-t{position:relative;display:inline-block;padding:7px 12px}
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

  /* спіральна гірлянда: дріт обвиває текст, як по гвинту — то перед літерами, то за ними */
  function wrap(target) {
    let box = target.querySelector(':scope > .ms41-w');
    if (!box) { box = document.createElement('span'); box.className = 'ms41-w'; target.appendChild(box); }
    const W = target.offsetWidth, H = target.offsetHeight;
    if (!W || !H) return;
    if (box.dataset.sz === W + 'x' + H) return;
    box.dataset.sz = W + 'x' + H;
    const back = layer(box, 'ms41-back', W, H, -1), front = layer(box, 'ms41-front', W, H, 2);
    const P = 38, B = 0, A = H / 2 - 1, cy = H / 2, x0 = -4, x1 = W + 4;
    const T = 2 * Math.PI * (x1 - x0) / P;
    const X = t => x0 + P * t / (2 * Math.PI);   // петлі, що йдуть вздовж тексту
    const Y = t => cy + A * Math.sin(t);
    const isF = t => Math.cos(t) > 0;                                   // спереду / ззаду
    let runs = [], cur = null;
    for (let t = 0; t <= T; t += 0.08) {
      const f = isF(t), px = X(t), py = Y(t);
      if (!cur || cur.f !== f) {
        const prev = cur; cur = { f: f, d: '' };
        if (prev) cur.d = prev.last;
        runs.push(cur);
      }
      const pt = (cur.d ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1);
      cur.d += pt; cur.last = 'M' + px.toFixed(1) + ' ' + py.toFixed(1);
    }
    runs.forEach(r => {
      (r.f ? front : back).appendChild(el('path', { d: r.d, fill: 'none', 'stroke-linecap': 'round',
        stroke: r.f ? '#2f6b52' : '#7fa896', 'stroke-width': r.f ? 1 : .9 }));
    });
    // лампочки по дроту, висять донизу; ззаду тьмяніші
    let k = 0;
    for (let t = -Math.PI / 2; t <= T; t += Math.PI, k++) {
      const px = X(t), py = Y(t);
      if (px < x0 || px > x1) continue;
      const c = COL[k % 4], fr = isF(t);
      const b = el('g', { class: 'g' + (k % 4), transform: `translate(${px.toFixed(1)},${py.toFixed(1)}) rotate(${Math.sin(t) > 0 ? 0 : 180}) scale(.85)` });
      b.appendChild(el('circle', { cx: 0, cy: 5, r: 6.5, fill: c, opacity: .3 }));
      b.appendChild(el('rect', { x: -1.5, y: -1, width: 3, height: 3, rx: .8, fill: '#3f7a5e' }));
      b.appendChild(el('ellipse', { cx: 0, cy: 5, rx: 2.8, ry: 3.6, fill: c }));
      b.appendChild(el('ellipse', { cx: -.9, cy: 4, rx: .8, ry: 1.2, fill: '#fff', opacity: .75 }));
      front.appendChild(b);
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

  const mark = (e, block) => {
    if (!e || e.dataset.ms41) return;
    e.dataset.ms41 = '1';
    e.classList.add(block ? 'ms41-h' : 'ms41-t');
    dress(e);
  };

  function decorate() {
    if (!document.documentElement.classList.contains('ms40')) return;
    document.querySelectorAll('.side .brand, .logo').forEach(dress);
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
