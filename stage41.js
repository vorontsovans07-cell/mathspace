/* MathSpace Stage 41 — New Year garlands around the MathSpace logo and around every lesson / test title.
   Works with the winter theme from stage40.js (shown while the theme is on, hidden when it is off). No SQL.
   Load LAST (after stage40.js). */
(function () {
  'use strict';
  if (window.__ms41) return;
  window.__ms41 = true;

  /* ---------- плитка гірлянди: дріт, що провисає, і 4 лампочки різних кольорів ---------- */
  const bulbs = [[9, 4.6, '#ff4d5e'], [27, 7.6, '#ffd23f'], [45, 7.6, '#3ddc84'], [63, 4.6, '#4aa8ff']];
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='72' height='16' viewBox='0 0 72 16'>"
    + "<path d='M0 2 Q36 14 72 2' fill='none' stroke='#2d6a4f' stroke-width='1.2'/>"
    + bulbs.map(([x, y, c]) =>
        `<circle cx='${x}' cy='${y + 3.4}' r='4.8' fill='${c}' opacity='.25'/>`
      + `<rect x='${x - 1}' y='${y - 0.4}' width='2' height='1.8' rx='.5' fill='#2d6a4f'/>`
      + `<ellipse cx='${x}' cy='${y + 3.3}' rx='2.2' ry='2.8' fill='${c}'/>`
      + `<ellipse cx='${x - 0.7}' cy='${y + 2.4}' rx='.7' ry='1' fill='#fff' opacity='.7'/>`).join('')
    + '</svg>';
  const TILE = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';

  const css = document.createElement('style');
  css.id = 'ms41-style';
  css.textContent = `
  @keyframes ms41-tw{0%,100%{opacity:1}50%{opacity:.55}}
  /* кольори зелених і бурштинових плашок не повинні ставати синіми */
  html.ms40 .pill.green{color:#208a58}
  html.ms40 .pill.amber{color:#a8780c}

  /* спільне для всіх гірлянд */
  html.ms40 .brand::before,html.ms40 .brand::after,html.ms40 .logo::before,html.ms40 .logo::after,
  html.ms40 .ms41-t::before,html.ms40 .ms41-t::after,html.ms40 .ms41-h::before,html.ms40 .ms41-h::after{
    content:'';position:absolute;left:0;right:0;height:16px;margin:0;font-size:0;pointer-events:none;
    background:${TILE} repeat-x 0 0/72px 16px;animation:ms41-tw 2.4s ease-in-out infinite}
  html.ms40 .brand::before,html.ms40 .logo::before,html.ms40 .ms41-t::before,html.ms40 .ms41-h::before{top:0}
  html.ms40 .brand::after,html.ms40 .logo::after,html.ms40 .ms41-t::after,html.ms40 .ms41-h::after{
    bottom:0;background-position:36px 0;animation-delay:-1.2s}

  /* логотип */
  html.ms40 .brand,html.ms40 .logo{position:relative}
  html.ms40 .side .brand{padding:18px 10px 20px}
  html.ms40 .logo{padding:18px 6px}

  /* заголовки сторінок уроку й тесту */
  html.ms40 .ms41-h{position:relative;padding:18px 0}

  /* назви уроків і тестів у списках: компактніша гірлянда */
  html.ms40 .ms41-t{position:relative;display:inline-block;padding:13px 4px 13px 2px}
  html.ms40 .ms41-t::before,html.ms40 .ms41-t::after{height:12px;background-size:54px 12px}

  @media (prefers-reduced-motion:reduce){
    html.ms40 .brand::before,html.ms40 .brand::after,html.ms40 .logo::before,html.ms40 .logo::after,
    html.ms40 .ms41-t::before,html.ms40 .ms41-t::after,html.ms40 .ms41-h::before,html.ms40 .ms41-h::after{animation:none}}
  @media print{html.ms40 .ms41-t::before,html.ms40 .ms41-t::after,html.ms40 .ms41-h::before,html.ms40 .ms41-h::after,
    html.ms40 .brand::before,html.ms40 .brand::after{display:none}}`;
  document.head.appendChild(css);

  /* ---------- які елементи вважати назвою уроку або тесту ---------- */
  const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const RE_STAFF_LESSON = new RegExp('#/t/lessons/' + ID + '/' + ID + '$', 'i');   // викладач: урок учня
  const RE_ONE_ID_LESSON = new RegExp('#/t/lessons/' + ID + '$', 'i');             // учень: урок
  const RE_LIB = new RegExp('#/t/library/' + ID + '$', 'i');                       // бібліотека тестів
  const GENERIC = /^(матеріали|тест|домашнє завдання|спроби учня|що хочете створити\??|час на тест|завдання тесту|нова вправа|вправи|моя бібліотека уроків|мої тести|бібліотека тестів)/i;

  const mark = (el, block) => {
    if (!el || el.dataset.ms41) return;
    el.dataset.ms41 = '1';
    el.classList.add(block ? 'ms41-h' : 'ms41-t');
  };

  function decorate() {
    if (!document.documentElement.classList.contains('ms40')) return;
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
