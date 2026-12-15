/* MathSpace Stage 42 (v3: точніше вирізання малюнків) — імпорт тесту з PDF + JSON (JSON готує ШІ за промтом):
   · кнопка «🤖 Імпорт тесту з PDF/JSON» поруч із «Додати тест із бібліотеки» на сторінці уроку (для вчителя);
   · JSON вставляється текстом або файлом; PDF необов'язковий — потрібен лише для автоматичних малюнків;
   · малюнки до завдань сайт знаходить і вирізає зі сторінок PDF сам (pdf.js, у браузері), їх можна замінити або прибрати;
   · перед додаванням — попередній перегляд усіх завдань, відповідей і малюнків; помилки видно одразу.
   Без SQL. Завантажувати ПІСЛЯ stage34 (бажано останнім). Потрібні KaTeX (вже є на сайті) та інтернет для pdf.js (cdnjs). */
(function () {
  'use strict';
  if (window.__ms42) return;
  window.__ms42 = true;
  if (typeof window.staffLesson !== 'function' || typeof A === 'undefined' || typeof sb === 'undefined') {
    console.error('MathSpace Stage 42: staffLesson/A/sb not found. Check script order.');
    return;
  }
  const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m, bad) => { if (typeof toast === 'function') toast(m, !!bad); else alert(m); };

  /* =====================================================================
     1. Автоматичне вирізання малюнків зі сторінок PDF
     ===================================================================== */
  const Figs = (function () {
    const SC = 2, CELL = 4;
    const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    const WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const loadScript = src => new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.onload = res;
      s.onerror = () => rej(new Error('Не вдалося завантажити pdf.js (потрібен інтернет).')); document.head.appendChild(s);
    });
    async function open(buf) {
      if (!window.pdfjsLib) await loadScript(PDFJS_URL);
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;
      return window.pdfjsLib.getDocument({ data: buf }).promise;
    }
    const cache = new Map();
    async function renderPage(pdf, pn) {
      const key = (pdf.fingerprints ? pdf.fingerprints[0] : 'x') + ':' + pn;
      if (cache.has(key)) return cache.get(key);
      const page = await pdf.getPage(pn), vp = page.getViewport({ scale: SC });
      const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const tc = await page.getTextContent(), U = window.pdfjsLib.Util, items = [];
      tc.items.forEach(i => {
        if (!i.str || !i.str.trim()) return;
        const t = U.transform(vp.transform, i.transform), h = Math.hypot(t[2], t[3]);
        if (Math.abs(t[1]) > 0.15 * h) return;                       // повернутий текст (водяний знак)
        items.push({ s: i.str, x: t[4], y: t[5] - h * 0.9, w: i.width * SC, h: h * 1.2 });
      });
      const r = { cv, ctx, items, W: cv.width, H: cv.height };
      cache.set(key, r); return r;
    }
    const CYR1 = s => /^[АБВГД]$/.test(String(s).trim());
    const isGridHead = s => { const t = String(s).replace(/\s+/g, ''); return t.length >= 4 && /^[АБВГД]+$/.test(t); };
    // рядки тексту (однакова y) → горизонтальні групи (розрив > 30 px ділить рядок)
    function lineGroups(items) {
      const lines = [];
      items.slice().sort((a, b) => a.y - b.y || a.x - b.x).forEach(it => {
        const L = lines.find(l => Math.abs(l.y - it.y) < 4);
        if (L) L.parts.push(it); else lines.push({ y: it.y, parts: [it] });
      });
      const groups = [];
      lines.forEach(l => {
        const ps = l.parts.sort((a, b) => a.x - b.x); let cur = [ps[0]];
        for (let k = 1; k < ps.length; k++) {
          const p = ps[k], q = cur[cur.length - 1];
          if (p.x - (q.x + q.w) > 30) { groups.push(cur); cur = [p]; } else cur.push(p);
        }
        groups.push(cur);
      });
      return { lines, groups };
    }

    function band(pg, n) {
      // pdf.js часто віддає «2», «.» і « » окремими шматками — склеюємо шматки одного рядка
      const left = pg.W * 0.2, marks = [];
      lineGroups(pg.items.filter(it => it.x < left)).lines.forEach(l => {
        const s = l.parts.slice().sort((a, b) => a.x - b.x).map(p => p.s).join('');
        const m = /^\s*(\d{1,2})\.(?!\d)/.exec(s);
        if (m) marks.push({ n: +m[1], y: l.y });
      });
      const me = marks.find(m => m.n === n);
      if (!me) return null;
      const next = marks.filter(m => m.y > me.y + 5).sort((a, b) => a.y - b.y)[0];
      const foot = pg.items.filter(i => i.y > pg.H * 0.94).map(i => i.y).sort((a, b) => a - b)[0] || pg.H * 0.95;
      let y1 = next ? next.y - 4 : foot - 6;
      // поле «Відповідь: □□□» — не частина малюнка
      pg.items.forEach(i => { if (/Відповідь/.test(i.s) && i.y > me.y + 5 && i.y < y1) y1 = i.y - 4; });
      return { y0: Math.max(0, me.y - 4), y1 };
    }
    const ink = (d, o) => {
      const r = d[o], g = d[o + 1], b = d[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = .3 * r + .59 * g + .11 * b;
      return lum < 230 || (mx - mn) > 70;          // світло-сірі лінії сітки — так, водяний знак (~238) — ні
    };
    function components(img, W, top, h, mask) {
      const d = new Uint8ClampedArray(img.data);
      mask.forEach(it => {                           // замальовуємо білим звичайний текст (умову, варіанти)
        const x0 = Math.max(0, Math.floor(it.x - 2)), x1 = Math.min(W, Math.ceil(it.x + it.w + 2));
        const y0 = Math.max(0, Math.floor(it.y - top - 2)), y1 = Math.min(h, Math.ceil(it.y - top + it.h + 2));
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * W + x) * 4; d[o] = d[o + 1] = d[o + 2] = 255; }
      });
      const gw = Math.ceil(W / CELL), gh = Math.ceil(h / CELL), grid = new Uint8Array(gw * gh);
      for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) if (ink(d, (y * W + x) * 4)) grid[((y / CELL) | 0) * gw + ((x / CELL) | 0)] = 1;
      const seen = new Uint8Array(gw * gh), comps = [];
      for (let i = 0; i < grid.length; i++) {
        if (!grid[i] || seen[i]) continue;
        const st = [i]; seen[i] = 1; let a0 = 1e9, b0 = 1e9, a1 = -1, b1 = -1;
        while (st.length) {
          const c = st.pop(), cx = c % gw, cy = (c / gw) | 0;
          a0 = Math.min(a0, cx); a1 = Math.max(a1, cx); b0 = Math.min(b0, cy); b1 = Math.max(b1, cy);
          for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
            const k = ny * gw + nx; if (grid[k] && !seen[k]) { seen[k] = 1; st.push(k); }
          }
        }
        comps.push({ x0: a0 * CELL, y0: b0 * CELL + top, x1: (a1 + 1) * CELL, y1: (b1 + 1) * CELL + top });
      }
      return comps;
    }
    const near = (a, b, gap) => !(a.x1 + gap < b.x0 || b.x1 + gap < a.x0 || a.y1 + gap < b.y0 || b.y1 + gap < a.y0);
    function findFigure(pg, bnd) {
      const W = pg.W, items = pg.items.filter(i => i.y + i.h > bnd.y0 && i.y < bnd.y1);
      const { lines, groups } = lineGroups(items);
      // заголовки таблиць варіантів / бланків: рядок із ≥4 окремими літерами А–Д
      const heads = new Set();
      lines.forEach(l => { if (l.parts.filter(p => CYR1(p.s)).length >= 4) l.parts.forEach(p => { if (CYR1(p.s)) heads.add(p); }); });
      items.forEach(p => { if (isGridHead(p.s)) heads.add(p); });
      const longs = items.filter(i => i.s.trim().length > 10).map(i => i.x);
      const colx = longs.length ? Math.min(...longs) : -999;   // лівий край тексту умови
      const info = groups.map(g => {
        const s = g.map(p => p.s).join('').trim();
        const hard = Math.abs(g[0].x - colx) < 4 || (CYR1(g[0].s) && g.length > 1) || g.some(p => heads.has(p));
        return { g, hard, prose: hard || s.length > 12,
          bx: { x0: g[0].x, x1: Math.max(...g.map(p => p.x + p.w)), y0: Math.min(...g.map(p => p.y)), y1: Math.max(...g.map(p => p.y + p.h)) } };
      });
      const top = Math.max(0, Math.round(bnd.y0)), h = Math.max(1, Math.min(pg.H, Math.round(bnd.y1)) - top);
      const img = pg.ctx.getImageData(0, top, W, h);
      const mask = []; info.forEach(f => { if (f.prose) mask.push(...f.g); });
      const hd = [...heads];
      let comps = components(img, W, top, h, mask).filter(c => {
        const w = c.x1 - c.x0, hh = c.y1 - c.y0;
        if (w < 20 || hh < 20) return false;
        if (w > W * 0.85) return false;                                       // лінійки, колонтитули
        if (hd.some(p => p.x >= c.x0 - 5 && p.x <= c.x1 && p.y >= c.y0 - 40 && p.y <= c.y1)) return false; // таблиця варіантів, бланк
        return true;
      });
      if (!comps.length) return null;
      comps.sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
      const box = { x0: comps[0].x0, y0: comps[0].y0, x1: comps[0].x1, y1: comps[0].y1 }, taken = new Set([0]), used = new Set();
      const grow = r => { box.x0 = Math.min(box.x0, r.x0); box.y0 = Math.min(box.y0, r.y0); box.x1 = Math.max(box.x1, r.x1); box.y1 = Math.max(box.y1, r.y1); };
      let changed = true, guard = 0;
      while (changed && guard++ < 40) {
        changed = false;
        comps.forEach((c, i) => { if (!taken.has(i) && near(box, c, 60)) { taken.add(i); grow(c); changed = true; } });
        info.forEach((f, k) => {
          if (used.has(k) || f.hard) return;
          const r = f.bx;
          if (f.prose && !(r.x0 >= box.x0 - 10 && r.x1 <= box.x1 + 10)) return;  // довгий напис — лише якщо під/над малюнком
          if (r.x0 >= box.x0 && r.x1 <= box.x1 && r.y0 >= box.y0 && r.y1 <= box.y1) { used.add(k); return; }
          if (near(box, r, 20)) { used.add(k); grow(r); changed = true; }
        });
      }
      return box;
    }
    function cropBlob(pg, box, pad) {
      const x0 = Math.max(0, Math.floor(box.x0 - pad)), y0 = Math.max(0, Math.floor(box.y0 - pad));
      const x1 = Math.min(pg.W, Math.ceil(box.x1 + pad)), y1 = Math.min(pg.H, Math.ceil(box.y1 + pad));
      const cv = document.createElement('canvas'); cv.width = Math.max(1, x1 - x0); cv.height = Math.max(1, y1 - y0);
      const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      c.drawImage(pg.cv, x0, y0, cv.width, cv.height, 0, 0, cv.width, cv.height);
      return new Promise(res => cv.toBlob(b => res({ blob: b, url: URL.createObjectURL(b) }), 'image/jpeg', 0.92));
    }
    async function crop(pdf, pn, n) {
      const pg = await renderPage(pdf, pn), bnd = band(pg, n);
      if (!bnd) return { ok: false, reason: 'не знайдено позначку «' + n + '.» на сторінці ' + pn };
      const box = findFigure(pg, bnd);
      if (!box) {
        const r = await cropBlob(pg, { x0: pg.W * 0.08, x1: pg.W * 0.92, y0: bnd.y0, y1: bnd.y1 }, 4);
        return Object.assign({ ok: true, auto: false, reason: 'малюнок не знайдено — вирізано все завдання, за потреби замініть' }, r);
      }
      return Object.assign({ ok: true, auto: true }, await cropBlob(pg, box, 10));
    }
    return { open, crop };
  })();

  /* =====================================================================
     2. Розбір і перевірка JSON
     ===================================================================== */
  const LET_CYR = 'АБВГДЕЄЖЗИ', LET_LAT = 'ABCDEFGHIJ';
  function fixLatex(s) {   // JSON міг «з'їсти» \t \f \b \r \n у командах LaTeX; також прибираємо markdown-зірочки
    s = s.replace(/\*\*(?=\S)([^*\n]+?)(?<=\S)\*\*/g, '$1').replace(/\*(?=\S)([^*\n]+?)(?<=\S)\*/g, '$1');
    return s.replace(/\t/g, '\\t').replace(/\f/g, '\\f').replace(/\x08/g, '\\b').replace(/\r/g, '\\r')
      .replace(/\n(?=(eq|abla|ot|ewline|less|geq|mid|parallel|subset|ni|u|i|e)(?![a-z]))/g, '\\n');
  }
  function deepFix(v) {
    if (typeof v === 'string') return fixLatex(v);
    if (Array.isArray(v)) return v.map(deepFix);
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = deepFix(v[k]); }); return o; }
    return v;
  }
  function extractJson(text) {
    let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b < a) throw new Error('У тексті не знайдено JSON (має починатися з «{»).');
    return JSON.parse(t.slice(a, b + 1));
  }
  const letIdx = (v, n) => {
    if (typeof v === 'number' && Number.isInteger(v)) return v;
    const s = String(v ?? '').trim().toUpperCase();
    let i = LET_CYR.indexOf(s); if (i < 0) i = LET_LAT.indexOf(s);
    if (s.length === 1 && i >= 0) return i;
    if (/^\d+$/.test(s)) return Number(s) - 1;      // «2» у текстовому вигляді = другий варіант
    return -2;
  };
  function numVariants(list) {
    const out = new Set();
    [].concat(list).forEach(x => {
      const s = String(x).trim(); if (!s) return;
      out.add(s); out.add(s.replace('.', ',')); out.add(s.replace(',', '.'));
    });
    return [...out];
  }
  /* повертає {q (готове для save_question), errors[], warns[]} */
  function normalize(raw, idx) {
    const errors = [], warns = [];
    const type = String(raw.type || '').toLowerCase().trim();
    const q = { n: raw.number != null ? Number(raw.number) : idx + 1, page: raw.page != null ? Number(raw.page) : null,
      type, prompt: String(raw.prompt || '').trim(), options: null, correct: null,
      points: Number(raw.points) > 0 ? Number(raw.points) : 1, explanation: String(raw.explanation || '').trim(),
      figure: !!raw.figure, check: !!raw.needs_check };
    if (!['single', 'multiple', 'truefalse', 'matching', 'short', 'long'].includes(type)) errors.push('невідомий тип «' + raw.type + '»');
    if (!q.prompt) errors.push('порожній текст завдання');
    if (type === 'single' || type === 'multiple') {
      const o = Array.isArray(raw.options) ? raw.options.map(x => String(x)) : [];
      if (o.length < 2) errors.push('потрібно щонайменше 2 варіанти');
      q.options = o;
      if (type === 'single') {
        const i = letIdx(raw.correct, o.length);
        if (i < 0 || i >= o.length) errors.push('правильну відповідь не розпізнано: ' + JSON.stringify(raw.correct)); else q.correct = i;
      } else {
        const arr = [].concat(raw.correct ?? []).map(v => letIdx(v, o.length));
        if (!arr.length || arr.some(i => i < 0 || i >= o.length)) errors.push('правильні відповіді не розпізнано: ' + JSON.stringify(raw.correct)); else q.correct = [...new Set(arr)].sort((a, b) => a - b);
      }
    } else if (type === 'truefalse') {
      const c = raw.correct;
      if (c === true || c === false) q.correct = c;
      else if (/^(true|так|правда)$/i.test(String(c))) q.correct = true;
      else if (/^(false|ні|неправда)$/i.test(String(c))) q.correct = false;
      else errors.push('для «правда/неправда» потрібно true або false');
    } else if (type === 'matching') {
      const L = raw.options && Array.isArray(raw.options.left) ? raw.options.left.map(String) : [];
      const R = raw.options && Array.isArray(raw.options.right) ? raw.options.right.map(String) : [];
      if (L.length < 2 || R.length < 2) errors.push('для відповідності потрібні options.left і options.right');
      q.options = { left: L, right: R };
      const arr = [].concat(raw.correct ?? []).map(v => (v === null || v === -1 || v === 'none') ? -1 : letIdx(v, R.length));
      if (arr.length !== L.length || arr.some(i => i < -1 || i >= R.length)) errors.push('correct має містити по одній відповіді на кожен рядок left: ' + JSON.stringify(raw.correct)); else q.correct = arr;
    } else if (type === 'short') {
      const arr = [].concat(raw.correct ?? []).map(String).filter(s => s.trim());
      if (!arr.length) errors.push('немає правильної відповіді'); else q.correct = numVariants(arr);
    }
    if (q.figure && !q.page) warns.push('є малюнок, але не вказано сторінку (page) — малюнок не буде вирізано автоматично');
    return { q, errors, warns };
  }

  /* =====================================================================
     3. Вікно імпорту
     ===================================================================== */
  const css = document.createElement('style');
  css.textContent = `#ms42-ov{position:fixed;inset:0;z-index:9991;background:rgba(20,15,40,.5);display:flex;align-items:center;justify-content:center;padding:12px}
  .ms42-modal{background:#fff;border-radius:16px;width:min(760px,100%);max-height:92vh;overflow:auto;padding:18px}
  .ms42-modal h3{margin:0 0 6px;display:flex;justify-content:space-between;align-items:center}
  .ms42-x{border:0;background:none;font-size:26px;cursor:pointer;line-height:1}
  .ms42-modal textarea{width:100%;min-height:150px;font-family:ui-monospace,Menlo,monospace;font-size:12px}
  .ms42-q{border:1px solid #dde6f3;border-radius:12px;padding:10px 12px;margin:10px 0}
  .ms42-q.bad{border-color:#e08a8a;background:#fff7f7}
  .ms42-q.off{opacity:.55}
  .ms42-p{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0}
  .ms42-o{font-size:14px;margin:2px 0}
  .ms42-o.ok{color:#208a58;font-weight:600}
  .ms42-img img{max-width:100%;max-height:260px;border:1px solid #cdd8ea;border-radius:8px;background:#fff}
  .ms42-note{font-size:13px;color:#a8780c;margin:4px 0}
  .ms42-err{font-size:13px;color:#c0392b;margin:4px 0}
  .ms42-drop{border:2px dashed #b8c8e4;border-radius:12px;padding:14px;text-align:center;color:#5b6b86;margin:8px 0;transition:.15s}
  .ms42-drop.on,.ms42-q.on{border-color:#3f72c8;background:#eef4fd}
  .ms42-bar{position:sticky;bottom:-18px;background:#fff;padding:10px 0 2px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}`;
  document.head.appendChild(css);

  const AI_PROMPT = "Ти допомагаєш перенести тест з PDF на сайт. Прочитай доданий PDF і поверни результат ОДНИМ ФАЙЛОМ test.json, який я зможу завантажити (створи файл, а не пиши JSON у повідомленні). У повідомленні не став нічого, крім короткого посилання на файл. Лише якщо створити файл неможливо — тоді надішли JSON одним блоком ```json.\n\nФОРМАТ\n{\n  \"title\": \"назва тесту\",\n  \"time_limit_minutes\": 150,\n  \"questions\": [ { ... }, { ... } ]\n}\n\"time_limit_minutes\" — лише якщо час вказано в документі, інакше прибери поле.\n\nКОЖНЕ ЗАВДАННЯ — об'єкт:\n{\n  \"number\": 1,                // номер завдання, як надруковано в документі\n  \"page\": 4,                  // номер сторінки в PDF-ФАЙЛІ (перша сторінка файлу = 1), а не надрукований номер\n  \"type\": \"single\",           // single | multiple | truefalse | matching | short | long\n  \"prompt\": \"текст завдання\",\n  \"options\": [...],           // див. нижче, залежить від типу\n  \"correct\": ...,             // див. нижче\n  \"points\": 1,\n  \"figure\": false,            // true, якщо до завдання належить креслення, графік, діаграма, схема, малюнок\n  \"explanation\": \"коротке пояснення розв'язання (1–3 речення)\",\n  \"needs_check\": false        // true, якщо правильну відповідь ти визначив сам, а не взяв із ключа документа\n}\n\nТИПИ\n1) single — один правильний варіант (завдання з варіантами А–Д).\n   \"options\": [\"текст А\",\"текст Б\",\"текст В\",\"текст Г\",\"текст Д\"]  — БЕЗ літер А/Б/В на початку, у тому ж порядку, що в документі.\n   \"correct\": \"В\"  — літера правильного варіанта.\n2) multiple — кілька правильних варіантів. \"options\" як вище, \"correct\": [\"А\",\"В\"].\n3) truefalse — \"correct\": true або false, \"options\" не потрібні.\n4) matching — завдання «установіть відповідність» (рядки 1–3 і варіанти А–Д).\n   \"options\": { \"left\": [\"текст рядка 1\",\"текст рядка 2\",\"текст рядка 3\"], \"right\": [\"текст А\",\"текст Б\",\"текст В\",\"текст Г\",\"текст Д\"] }\n   \"correct\": [\"В\",\"Б\",\"Д\"]  — для кожного рядка left по порядку літера з right. Якщо відповідності немає — null.\n5) short — відповідь числом або словом (завдання «Відповідь: ____»).\n   \"correct\": [\"3.5\"]  — рядки; число запиши десятковим дробом.\n6) long — розгорнута відповідь, перевіряє викладач: \"correct\" не потрібне.\n\nФОРМУЛИ\nУсі формули, дроби, корені, степені, індекси, інтеграли, логарифми запиши у LaTeX між одинарними доларами: $\\frac{x+3}{3-x}$, $\\sqrt{12-2x}$, $x^2$, $\\log_5 (4x-7)$, $\\int_0^1 \\frac13\\,dx$, $\\angle B = 140^\\circ$.\nУ JSON кожен зворотний слеш треба подвоїти: \\\\frac, \\\\sqrt, \\\\log, \\\\int, \\\\angle, \\\\circ.\nЗвичайний текст (слова, одиниці виміру) залишай поза доларами. Варіанти відповіді, що складаються лише з формули, теж записуй як $...$.\n\nЗОБРАЖЕННЯ\nНе вставляй у JSON картинки й не описуй їх словами замість умови. Якщо без малюнка завдання не розв'язати, постав \"figure\": true і вкажи правильний \"page\" — сайт сам знайде малюнок на цій сторінці й додасть його до завдання. Якщо варіанти відповіді — це самі малюнки, а не текст, постав \"figure\": true і в \"options\" напиши \"див. малюнок А\", \"див. малюнок Б\" і т. д.\nНе додавай \"figure\": true для таблиць зі варіантами відповіді (А Б В Г Д) і для бланка відповідей — це не малюнки.\n\nПРАВИЛЬНІ ВІДПОВІДІ\nЯкщо в документі є ключ — використай його. Якщо ключа немає, розв'яжи кожне завдання сам, ретельно, і постав \"needs_check\": true. Не вигадуй відповідь навмання: якщо не впевнений, постав \"needs_check\": true і напиши в \"explanation\", що саме викликає сумнів.\n\nЗАГАЛЬНІ ПРАВИЛА\n— Не використовуй markdown у текстах: жодних зірочок *курсив* чи **жирний**, #, `, списків. Виділені в документі слова (напр. «найменший») пиши звичайним текстом без зірочок.\n— Збережи всі завдання підряд, нічого не пропускай і не змінюй умови.\n— Розділи «Довідкові матеріали», інструкції та бланки відповідей пропусти.\n— Якщо документ завеликий і відповідь не вміщається, поверни першу частину (повний валідний JSON) і напиши в кінці в окремому рядку, з якого номера продовжити; наступну частину надішлю окремо.\n— Перед відповіддю перевір, що JSON валідний: лапки, коми, подвоєні зворотні слеші.";

  let st = null;   // { lid, sid, pdf, items:[{q,errors,warns,img,use,imgUse}] }
  const closeModal = () => { const o = document.getElementById('ms42-ov'); if (o) o.remove(); st = null; };
  const readFile = (f, as) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); as === 'buf' ? r.readAsArrayBuffer(f) : r.readAsText(f); });

  A.ms42open = async function (el) {
    closeModal();
    st = { lid: el.dataset.lid, sid: el.dataset.sid, pdf: null, items: [] };
    const o = document.createElement('div'); o.id = 'ms42-ov';
    o.innerHTML = `<div class="ms42-modal"><h3>Імпорт тесту з PDF + JSON <button type="button" class="ms42-x" data-act="ms42close" aria-label="Закрити">×</button></h3>`
      + `<p class="muted small">1) Дайте ШІ PDF із тестом і промт (він повертає JSON). 2) Вставте JSON сюди й, за потреби, додайте той самий PDF — сайт сам вирізатиме малюнки до завдань. Завдання додадуться в кінець цього уроку.</p>`
      + `<details style="margin:8px 0"><summary style="cursor:pointer"><b>📝 Промт для ШІ</b> <span class="muted small">(скопіюйте й надішліть ШІ разом із PDF)</span></summary>`
      + `<div class="flex" style="margin:8px 0"><button type="button" class="btn small" data-act="ms42copy">📋 Скопіювати промт</button></div>`
      + `<textarea readonly id="ms42-prompt" style="min-height:200px">${escHtml(AI_PROMPT)}</textarea></details>`
      + `<div class="ms42-drop" id="ms42-drop">⬇️ Перетягніть сюди PDF і JSON (можна обидва файли разом)</div>`
      + `<div class="flex" style="gap:10px;flex-wrap:wrap;margin:8px 0"><label class="btn secondary small" style="cursor:pointer">📄 PDF із тестом<input type="file" id="ms42-pdf" accept="application/pdf,.pdf" hidden></label>`
      + `<label class="btn secondary small" style="cursor:pointer">📋 Файл JSON<input type="file" id="ms42-jsonf" accept=".json,.txt,application/json,text/plain" hidden></label><span class="muted small" id="ms42-fn"></span></div>`
      + `<textarea id="ms42-json" placeholder="Вставте сюди JSON від ШІ…"></textarea>`
      + `<div class="flex" style="margin-top:8px"><button type="button" class="btn" data-act="ms42parse">Розібрати</button><span class="muted small" id="ms42-status"></span></div>`
      + `<div id="ms42-res"></div></div>`;
    o.addEventListener('click', e => { if (e.target === o) closeModal(); });
    document.body.appendChild(o);
    const setPdf = f => { o.querySelector('#ms42-fn').textContent = 'PDF: ' + f.name; st.pdf = null; st.pdfFile = f; };
    const setJson = async f => { o.querySelector('#ms42-json').value = await readFile(f, 'text'); };
    const take = async files => {
      let any = false;
      for (const f of files) {
        if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { setPdf(f); any = true; }
        else if (/\.(json|txt)$/i.test(f.name) || /json|text/.test(f.type)) { await setJson(f); any = true; }
      }
      if (!any && files.length) say('Підходять лише файли PDF та JSON/TXT.', true);
    };
    o.querySelector('#ms42-pdf').addEventListener('change', e => { if (e.target.files[0]) setPdf(e.target.files[0]); });
    o.querySelector('#ms42-jsonf').addEventListener('change', e => { if (e.target.files[0]) setJson(e.target.files[0]); });
    const zone = o.querySelector('#ms42-drop'), hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    // перетягування працює по всьому вікну (і не дає браузеру відкрити файл замість сайту)
    o.addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); if (!e.target.closest('.ms42-q')) zone.classList.add('on'); });
    o.addEventListener('dragleave', e => { if (e.target === o || e.target === zone) zone.classList.remove('on'); });
    o.addEventListener('drop', e => {
      if (!hasFiles(e)) return; e.preventDefault(); zone.classList.remove('on');
      if (e.target.closest('.ms42-q')) return;            // скидання на картку завдання обробляється окремо
      take([...e.dataTransfer.files]);
    });
  };
  A.ms42close = async function () { closeModal(); };
  A.ms42copy = async function () {
    try { await navigator.clipboard.writeText(AI_PROMPT); }
    catch (e) { const t = document.getElementById('ms42-prompt'); t.select(); document.execCommand('copy'); }
    say('Промт скопійовано');
  };

  const ph = (t) => { const s = document.getElementById('ms42-status'); if (s) s.textContent = t || ''; };

  A.ms42parse = async function () {
    if (!st) return;
    const box = document.getElementById('ms42-res');
    box.innerHTML = '';
    let data;
    try { data = deepFix(extractJson(document.getElementById('ms42-json').value)); }
    catch (e) { box.innerHTML = `<div class="ms42-err">Не вдалося прочитати JSON: ${escHtml(e.message)}</div>`; return; }
    const arr = Array.isArray(data.questions) ? data.questions : (Array.isArray(data) ? data : null);
    if (!arr || !arr.length) { box.innerHTML = '<div class="ms42-err">У JSON немає списку «questions».</div>'; return; }
    st.meta = { title: data.title || '', time: Number(data.time_limit_minutes) || null };
    st.items = arr.map((r, i) => Object.assign(normalize(r || {}, i), { img: null, use: true }));
    // PDF → малюнки
    const needImg = st.items.filter(it => it.q.figure && it.q.page);
    if (needImg.length) {
      if (!st.pdfFile) { st.items.forEach(it => { if (it.q.figure) it.warns.push('є малюнок, але PDF не додано — завантажте PDF і натисніть «Розібрати» ще раз (або додайте малюнок вручну нижче)'); }); }
      else {
        try {
          ph('Відкриваю PDF…');
          if (!st.pdf) st.pdf = await Figs.open(await readFile(st.pdfFile, 'buf'));
          let k = 0;
          for (const it of needImg) {
            ph(`Вирізаю малюнки: ${++k} з ${needImg.length}…`);
            try {
              const r = await Figs.crop(st.pdf, it.q.page, it.q.n);
              if (r.ok) { it.img = r; if (r.reason) it.warns.push(r.reason); } else it.warns.push('малюнок: ' + r.reason);
            } catch (e) { it.warns.push('малюнок не вирізано: ' + e.message); }
          }
        } catch (e) { box.innerHTML = `<div class="ms42-err">PDF: ${escHtml(e.message)}</div>`; }
      }
    }
    ph('');
    st.items.forEach(it => { if (it.errors.length) it.use = false; });
    renderPreview();
  };

  function optHtml(q) {
    const ok = (j) => q.type === 'single' ? q.correct === j : [].concat(q.correct || []).includes(j);
    if (q.type === 'single' || q.type === 'multiple') return q.options.map((o, j) => `<div class="ms42-o ${ok(j) ? 'ok' : ''}">${ok(j) ? '✅' : '▫️'} ${LET_CYR[j] || j + 1}. ${escHtml(o)}</div>`).join('');
    if (q.type === 'truefalse') return `<div class="ms42-o ok">✅ ${q.correct ? 'Правда' : 'Неправда'}</div>`;
    if (q.type === 'short') return `<div class="ms42-o ok">✅ ${escHtml(q.correct.join(' | '))}</div>`;
    if (q.type === 'matching') {
      const R = q.options.right, L = q.options.left;
      return `<div class="ms42-o">${R.map((r, j) => `${LET_CYR[j]}. ${escHtml(r)}`).join(' &nbsp; ')}</div>`
        + L.map((l, i) => `<div class="ms42-o ok">${i + 1}. ${escHtml(l)} → ${q.correct && q.correct[i] >= 0 ? LET_CYR[q.correct[i]] : '—'}</div>`).join('');
    }
    return '<div class="ms42-o muted">Розгорнута відповідь — перевіряє викладач вручну</div>';
  }
  const TYPES = { single: 'один варіант', multiple: 'кілька варіантів', truefalse: 'правда/неправда', matching: 'відповідність', short: 'коротка відповідь', long: 'розгорнута' };

  function renderPreview() {
    const box = document.getElementById('ms42-res'); if (!box) return;
    const okN = st.items.filter(it => it.use && !it.errors.length).length;
    box.innerHTML = (st.meta.title ? `<p><b>${escHtml(st.meta.title)}</b>${st.meta.time ? ` · ліміт ${st.meta.time} хв` : ''}</p>` : '')
      + st.items.map((it, i) => {
        const q = it.q;
        return `<div class="ms42-q ${it.errors.length ? 'bad' : ''} ${it.use ? '' : 'off'}" data-i="${i}">`
          + `<label><input type="checkbox" data-ms42use="${i}" ${it.use ? 'checked' : ''} ${it.errors.length ? 'disabled' : ''}> <b>№${q.n}</b> · ${escHtml(TYPES[q.type] || q.type)} · ${q.points} б.</label>`
          + `<div class="ms42-p">${escHtml(q.prompt)}</div>`
          + (it.errors.length ? '' : optHtml(q))
          + (q.check ? '<div class="ms42-note">⚠ Відповідь визначив ШІ (ключа в документі немає) — перевірте.</div>' : '')
          + it.errors.map(e => `<div class="ms42-err">✖ ${escHtml(e)}</div>`).join('')
          + it.warns.map(w => `<div class="ms42-note">⚠ ${escHtml(w)}</div>`).join('')
          + `<div class="ms42-img">${it.img && it.img.url ? `<img src="${it.img.url}" alt="">` : ''}`
          + `<div class="flex" style="gap:8px;margin-top:4px"><label class="btn secondary small" style="cursor:pointer">${it.img ? 'Замінити малюнок' : '🖼 Додати малюнок'}<input type="file" accept="image/*" data-ms42img="${i}" hidden></label>`
          + (it.img ? `<button type="button" class="btn secondary small" data-act="ms42rmimg" data-i="${i}">Прибрати малюнок</button>` : '') + `</div></div></div>`;
      }).join('')
      + `<div class="ms42-bar"><button type="button" class="btn" data-act="ms42go" ${okN ? '' : 'disabled'}>Додати в урок (${okN})</button><span class="muted small">Завдання з ✖ не додаються. Зніміть позначку, щоб пропустити завдання.</span></div>`;
    if (typeof window.renderMathInElement === 'function') {
      try { window.renderMathInElement(box, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) { /* ignore */ }
    }
    box.querySelectorAll('.ms42-q').forEach(card => {
      card.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); card.classList.add('on'); } });
      card.addEventListener('dragleave', () => card.classList.remove('on'));
      card.addEventListener('drop', e => {
        e.preventDefault(); e.stopPropagation(); card.classList.remove('on');
        const f = [...e.dataTransfer.files].find(x => /^image\//.test(x.type)); if (!f) { say('Сюди можна скинути лише зображення.', true); return; }
        st.items[+card.dataset.i].img = { ok: true, blob: f, url: URL.createObjectURL(f), manual: true }; renderPreview();
      });
    });
    box.querySelectorAll('[data-ms42use]').forEach(c => c.addEventListener('change', () => { st.items[+c.dataset.ms42use].use = c.checked; renderPreview(); }));
    box.querySelectorAll('[data-ms42img]').forEach(c => c.addEventListener('change', () => {
      const f = c.files[0]; if (!f) return; const it = st.items[+c.dataset.ms42img];
      it.img = { ok: true, blob: f, url: URL.createObjectURL(f), manual: true }; renderPreview();
    }));
  }
  A.ms42rmimg = async function (el) { const it = st && st.items[+el.dataset.i]; if (it) { it.img = null; renderPreview(); } };

  /* ---------- додавання в урок ---------- */
  A.ms42go = async function () {
    if (!st) return;
    const { lid, sid } = st, chosen = st.items.filter(it => it.use && !it.errors.length);
    if (!chosen.length) return;
    if (!confirm(`Додати в урок ${chosen.length} завдань?`)) return;
    document.querySelectorAll('#ms42-ov button').forEach(b => { b.disabled = true; });
    const before = await sb.from('questions').select('id').eq('lesson_id', lid);
    if (before.error) throw before.error;
    const had = new Set(before.data.map(x => x.id));
    const rollback = async () => {
      const now = await sb.from('questions').select('id').eq('lesson_id', lid);
      const fresh = (now.data || []).map(x => x.id).filter(id => !had.has(id));
      if (fresh.length) await sb.from('questions').delete().in('id', fresh);
    };
    try {
      let k = 0;
      for (const it of chosen) {
        ph(`Зберігаю завдання ${++k} з ${chosen.length}…`);
        const q = it.q;
        const { error } = await sb.rpc('save_question', {
          p_lesson: lid, p_id: null, p_type: q.type, p_prompt: q.prompt, p_options: q.options ?? null,
          p_correct: q.correct === undefined ? null : q.correct, p_points: q.points, p_explanation: q.explanation || '' });
        if (error) throw new Error(`№${q.n}: ${error.message || error}`);
      }
    } catch (e) { await rollback(); document.querySelectorAll('#ms42-ov button').forEach(b => { b.disabled = false; }); ph(''); throw e; }

    let imgWarn = 0;
    if (chosen.some(it => it.img && it.img.blob)) {
      const after = await sb.from('questions').select('id,sort_order').eq('lesson_id', lid).order('sort_order');
      const fresh = (after.data || []).filter(x => !had.has(x.id));
      for (let i = 0; i < chosen.length; i++) {
        const it = chosen[i]; if (!it.img || !it.img.blob || !fresh[i]) continue;
        ph(`Завантажую малюнок №${it.q.n}…`);
        let dst = null;
        try {
          dst = `${sid}/${lid}/q-${Date.now()}-${i}.jpg`;
          const up = await sb.storage.from('lessons').upload(dst, it.img.blob, { contentType: it.img.blob.type || 'image/jpeg', upsert: false });
          if (up.error) throw up.error;
          const r = await sb.rpc('set_question_image', { p_question: fresh[i].id, p_path: dst });
          if (r.error) throw r.error;
        } catch (e) { imgWarn++; if (dst) { try { await sb.storage.from('lessons').remove([dst]); } catch (x) { /* ignore */ } } }
      }
    }
    let limitSet = false;
    if (st.meta && st.meta.time) {
      const les = await sb.from('lessons').select('time_limit_minutes').eq('id', lid).single();
      if (!(les.data && les.data.time_limit_minutes)) { const u = await sb.from('lessons').update({ time_limit_minutes: st.meta.time }).eq('id', lid); limitSet = !u.error; }
    }
    const n = chosen.length;
    closeModal();
    say(`Додано завдань: ${n}${limitSet ? ', встановлено ліміт часу' : ''}${imgWarn ? `. Малюнків не завантажено: ${imgWarn}` : ''}`, !!imgWarn);
    renderApp();
  };

  /* ---------- кнопка на сторінці уроку ---------- */
  const prevStaff = window.staffLesson;
  window.staffLesson = async function () {
    const page = await prevStaff.apply(this, arguments);
    if (typeof page !== 'string') return page;
    return page.replace(/<button[^>]*data-act="ms34lib"[^>]*>[^<]*<\/button>/g, m => {
      const lid = (/data-lid="([^"]*)"/.exec(m) || [])[1], sid = (/data-sid="([^"]*)"/.exec(m) || [])[1];
      if (!lid || !sid) return m;
      const small = /class="btn secondary small"/.test(m);
      return m + `<button type="button" class="btn secondary${small ? ' small' : ''}" data-act="ms42open" data-lid="${lid}" data-sid="${sid}">🤖 Імпорт тесту з PDF/JSON</button>`;
    });
  };
})();
