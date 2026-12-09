/* MathSpace Stage 41 — новорічна гірлянда, що обвиває логотип і назви уроків/тестів.
   Підлаштовано під реальну розмітку MathSpace:
   - логотип: .side .brand та .auth-card .logo;
   - учень: #/t/lessons/{lessonId};
   - викладач: #/t/lessons/{studentId}/{lessonId};
   - список уроків: посилання на відповідні маршрути.
   Гірлянда показується лише коли активна зимова тема Stage 40 (html.ms40).
   Підключати ОСТАННІМ, після stage40.js та інших stage-файлів. SQL не потрібен. */

(function () {
  'use strict';

  if (window.__ms41WrappedGarland) return;
  window.__ms41WrappedGarland = true;

  const STYLE_ID = 'ms41-garland-style';
  const COLORS = ['#f27b89', '#f4c96e', '#72c9a5', '#8eacf4', '#b29af2'];
  const WIRE = '#315c4b';

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .ms41-garland-wrap {
        position:relative;
        display:inline-block;
        max-width:100%;
        vertical-align:baseline;
        isolation:isolate;
      }
      .ms41-garland-wrap.ms41-brand-wrap {
        display:inline-flex;
        align-items:center;
        vertical-align:middle;
        white-space:nowrap;
      }
      .ms41-garland-copy {
        position:relative;
        z-index:1;
        display:inline-block;
        max-width:100%;
      }
      .ms41-brand-wrap .ms41-garland-copy {
        display:inline-flex;
        align-items:center;
        gap:8px;
        white-space:nowrap;
      }
      .ms41-garland-svg {
        position:absolute;
        overflow:visible;
        pointer-events:none;
        display:block;
      }
      .ms41-garland-back { z-index:0; }
      .ms41-garland-front { z-index:2; }
      .ms41-garland-bulb {
        transform-box:fill-box;
        transform-origin:center;
        animation:ms41-soft-twinkle 3.2s ease-in-out infinite;
      }
      @keyframes ms41-soft-twinkle {
        0%,100% { opacity:1; }
        45% { opacity:.72; }
        58% { opacity:.96; }
      }
      @media (prefers-reduced-motion:reduce) {
        .ms41-garland-bulb { animation:none; }
      }
      @media print {
        .ms41-garland-wrap { display:contents; }
        .ms41-garland-svg { display:none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const resizeItems = new WeakMap();
  const copyItems = new WeakMap();
  let resizeObserver = null;
  let appObserver = null;
  let themeObserver = null;
  let timer = 0;

  function svgNode(className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('ms41-garland-svg', className);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('preserveAspectRatio', 'none');
    return svg;
  }

  function addPath(svg, d, width, color, opacity) {
    if (!d) return;
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', String(width));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('opacity', String(opacity));
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(path);
  }

  function addBulb(svg, x, y, color, hangDown, index) {
    const group = document.createElementNS(SVG_NS, 'g');
    group.classList.add('ms41-garland-bulb');
    group.style.animationDelay = `${(index % 5) * -0.42}s`;
    group.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);

    const direction = hangDown ? 1 : -1;
    const halo = document.createElementNS(SVG_NS, 'circle');
    halo.setAttribute('cx', '0');
    halo.setAttribute('cy', String(direction * 3.8));
    halo.setAttribute('r', '5.8');
    halo.setAttribute('fill', color);
    halo.setAttribute('opacity', '.2');
    group.appendChild(halo);

    const socket = document.createElementNS(SVG_NS, 'rect');
    socket.setAttribute('x', '-1.15');
    socket.setAttribute('y', '-1.8');
    socket.setAttribute('width', '2.3');
    socket.setAttribute('height', '2.5');
    socket.setAttribute('rx', '.55');
    socket.setAttribute('fill', WIRE);
    group.appendChild(socket);

    const bulb = document.createElementNS(SVG_NS, 'ellipse');
    bulb.setAttribute('cx', '0');
    bulb.setAttribute('cy', String(direction * 4.4));
    bulb.setAttribute('rx', '2.75');
    bulb.setAttribute('ry', '3.45');
    bulb.setAttribute('fill', color);
    bulb.setAttribute('stroke', '#fff');
    bulb.setAttribute('stroke-width', '.55');
    group.appendChild(bulb);

    const shine = document.createElementNS(SVG_NS, 'ellipse');
    shine.setAttribute('cx', '-.8');
    shine.setAttribute('cy', String(direction * 3.25));
    shine.setAttribute('rx', '.7');
    shine.setAttribute('ry', '1.15');
    shine.setAttribute('fill', '#fff');
    shine.setAttribute('opacity', '.82');
    group.appendChild(shine);

    svg.appendChild(group);
  }

  function drawGarland(item) {
    const rect = item.copy.getBoundingClientRect();
    const width = Math.max(24, rect.width);
    const height = Math.max(16, rect.height);
    const padX = 10;
    const padY = 9;
    const svgWidth = Math.ceil(width + padX * 2);
    const svgHeight = Math.ceil(height + padY * 2);

    const loops = Math.max(1, Math.min(5, Math.round(width / 72)));
    const segment = width / loops;
    const midY = padY + height * .53;
    const startX = 2;
    let backPath = `M ${startX} ${midY.toFixed(1)}`;
    const frontParts = [];
    const bulbs = [];

    for (let i = 0; i < loops; i++) {
      const x0 = padX + i * segment;
      const x1 = padX + (i + 1) * segment;
      const topX = x0 + segment * .37;
      const bottomX = x0 + segment * .79;
      const topY = padY - 1;
      const bottomY = padY + height + 1;

      backPath +=
        ` C ${(x0 + segment * .08).toFixed(1)} ${(padY - 7).toFixed(1)}` +
        ` ${(x0 + segment * .22).toFixed(1)} ${(padY - 7).toFixed(1)}` +
        ` ${topX.toFixed(1)} ${topY.toFixed(1)}` +
        ` C ${(x0 + segment * .52).toFixed(1)} ${(padY + height * .24).toFixed(1)}` +
        ` ${(x0 + segment * .57).toFixed(1)} ${(bottomY + 7).toFixed(1)}` +
        ` ${bottomX.toFixed(1)} ${bottomY.toFixed(1)}` +
        ` C ${(x0 + segment * .94).toFixed(1)} ${(bottomY + 5).toFixed(1)}` +
        ` ${(x1 - segment * .08).toFixed(1)} ${(midY + 4).toFixed(1)}` +
        ` ${(x1 + (i === loops - 1 ? 8 : 0)).toFixed(1)} ${midY.toFixed(1)}`;

      frontParts.push(
        `M ${topX.toFixed(1)} ${topY.toFixed(1)}` +
        ` C ${(x0 + segment * .52).toFixed(1)} ${(padY + height * .24).toFixed(1)}` +
        ` ${(x0 + segment * .57).toFixed(1)} ${(bottomY + 7).toFixed(1)}` +
        ` ${bottomX.toFixed(1)} ${bottomY.toFixed(1)}`
      );

      bulbs.push({ x: topX, y: topY, down: true });
      bulbs.push({ x: bottomX, y: bottomY, down: false });
    }

    item.back.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
    item.front.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    [item.back, item.front].forEach(svg => {
      svg.setAttribute('width', String(svgWidth));
      svg.setAttribute('height', String(svgHeight));
      svg.style.width = `${svgWidth}px`;
      svg.style.height = `${svgHeight}px`;
      svg.style.left = `${-padX}px`;
      svg.style.top = `${-padY}px`;
    });

    item.back.replaceChildren();
    item.front.replaceChildren();

    addPath(item.back, backPath, 3.1, '#fff', .78);
    addPath(item.back, backPath, 1.35, WIRE, .96);

    const frontPath = frontParts.join(' ');
    addPath(item.front, frontPath, 3.2, '#fff', .82);
    addPath(item.front, frontPath, 1.45, WIRE, 1);

    bulbs.forEach((b, i) => {
      addBulb(item.front, b.x, b.y, COLORS[i % COLORS.length], b.down, i);
    });
  }

  function wrapElement(el, kind) {
    if (!el || el.dataset.ms41Garland === '1') return;

    const wrap = document.createElement('span');
    wrap.className = 'ms41-garland-wrap' + (kind === 'brand' ? ' ms41-brand-wrap' : '');

    const back = svgNode('ms41-garland-back');
    const copy = document.createElement('span');
    copy.className = 'ms41-garland-copy';

    while (el.firstChild) copy.appendChild(el.firstChild);

    const front = svgNode('ms41-garland-front');
    wrap.append(back, copy, front);
    el.appendChild(wrap);
    el.dataset.ms41Garland = '1';

    const item = { el, wrap, copy, back, front };
    resizeItems.set(el, item);
    copyItems.set(copy, item);
    drawGarland(item);
    if (resizeObserver) resizeObserver.observe(copy);
  }

  function unwrapAll() {
    document.querySelectorAll('[data-ms41-garland="1"]').forEach(el => {
      const wrap = el.firstElementChild;
      if (!wrap || !wrap.classList.contains('ms41-garland-wrap')) {
        delete el.dataset.ms41Garland;
        return;
      }
      const item = resizeItems.get(el);
      if (item && resizeObserver) resizeObserver.unobserve(item.copy);
      if (item) copyItems.delete(item.copy);
      const copy = wrap.querySelector('.ms41-garland-copy');
      if (copy) {
        while (copy.firstChild) el.insertBefore(copy.firstChild, wrap);
      }
      wrap.remove();
      delete el.dataset.ms41Garland;
      resizeItems.delete(el);
    });
  }

  function cleanText(el) {
    return (el?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function routeParts() {
    return location.hash.split('?')[0].replace(/^#\/?/, '').split('/').filter(Boolean);
  }

  function isGenericHeading(text) {
    return /^(матеріали|тест|домашнє завдання|спроби учня|що хочете створити\??|час на тест|завдання тесту(?:\s*\(\d+\))?|нова вправа|вправи|моя бібліотека уроків|мої тести|бібліотека тестів|уроки)$/i.test(text);
  }

  function decorateLogo() {
    document.querySelectorAll('.side .brand, .auth-card .logo').forEach(el => {
      wrapElement(el, 'brand');
    });
  }

  function decorateLessonRows(main, isStudent) {
    main.querySelectorAll('.row').forEach(row => {
      const link = row.querySelector('a[href^="#/t/lessons/"]');
      if (!link) return;

      const parts = link.getAttribute('href').split('?')[0].replace(/^#\/?/, '').split('/').filter(Boolean);
      const isStudentLessonLink = parts.length === 3 && parts[0] === 't' && parts[1] === 'lessons';
      const isStaffLessonLink = parts.length === 4 && parts[0] === 't' && parts[1] === 'lessons';

      if (!(isStudent ? isStudentLessonLink : isStaffLessonLink)) return;

      const title = row.querySelector('b');
      if (title && !title.closest('.end')) wrapElement(title, 'title');
    });
  }

  function decorateLessonPage(main, isStudent) {
    const parts = routeParts();
    const isStudentPage = isStudent &&
      parts.length === 3 && parts[0] === 't' && parts[1] === 'lessons';
    const isStaffPage = !isStudent &&
      parts.length === 4 && parts[0] === 't' && parts[1] === 'lessons';

    if (!isStudentPage && !isStaffPage) return;

    const headings = [...main.querySelectorAll('.card h2')];

    if (isStudentPage) {
      const lessonTitle = headings.find(h => {
        const text = cleanText(h);
        return text && !/^тест$/i.test(text) && !isGenericHeading(text);
      });
      if (lessonTitle) wrapElement(lessonTitle, 'title');

      if (main.querySelector('form[data-form="attempt"]')) {
        const testTitle = headings.find(h => /^тест$/i.test(cleanText(h)));
        if (testTitle) wrapElement(testTitle, 'title');
      }
      return;
    }

    const testTitle = headings.find(h => /^завдання тесту\b/i.test(cleanText(h)));
    if (testTitle) wrapElement(testTitle, 'title');

    if (main.querySelector('form[data-form="editlesson"]')) {
      const lessonHeading = headings.find(h => /^урок(?:\s|№|$)/i.test(cleanText(h)));
      if (lessonHeading) wrapElement(lessonHeading, 'title');
    }
  }

  function decorate() {
    const winterOn = document.documentElement.classList.contains('ms40');
    if (!winterOn) {
      unwrapAll();
      return;
    }

    decorateLogo();

    const main = document.querySelector('.main');
    if (!main) return;

    const isStudent = !!(window.S && S.profile && S.profile.role === 'student');
    decorateLessonRows(main, isStudent);
    decorateLessonPage(main, isStudent);
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(decorate, 90);
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(entries => {
      entries.forEach(entry => {
        const item = copyItems.get(entry.target);
        if (item && item.wrap.isConnected) drawGarland(item);
      });
    });
  }

  function startObservers() {
    const app = document.getElementById('app') || document.body;
    if (app && typeof MutationObserver !== 'undefined') {
      appObserver = new MutationObserver(schedule);
      appObserver.observe(app, { childList: true, subtree: true });

      themeObserver = new MutationObserver(schedule);
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });
    }

    window.addEventListener('hashchange', schedule);
    window.addEventListener('resize', schedule);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(schedule).catch(() => {});
    }

    schedule();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObservers, { once: true });
  } else {
    startObservers();
  }
})();
