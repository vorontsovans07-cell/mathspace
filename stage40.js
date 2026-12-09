/* MathSpace Stage 40 — winter interface: icy colour theme, snowfall, snowflake decorations.
   No SQL. Load LAST (after stage38.js).
   A round ❄️ button (bottom right) switches: 1) theme + snow, 2) theme without snow, 3) off. The choice is remembered. */
(function () {
  'use strict';
  if (window.__ms40) return;
  window.__ms40 = true;

  const KEY = 'ms40_mode';                 // full | calm | off
  const DEFAULT_MODE = 'full';
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set: v => { try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } }
  };

  const css = document.createElement('style');
  css.id = 'ms40-style';
  css.textContent = `
  html.ms40{--bg:#e9f2fb;--card:#fff;--ink:#1b2a41;--muted:#62788f;--line:#d6e4f2;--brand:#3f72c8;--brand-d:#2c58a6;--soft:#e3eefb;--blue:#dfeeff}
  html.ms40 body{background:linear-gradient(180deg,#dcebf8 0,#eaf3fb 260px,#f3f8fd 100%) fixed}
  html.ms40 .card{box-shadow:0 6px 24px rgba(30,70,130,.07)}
  html.ms40 .hero{background:linear-gradient(120deg,#dbeafd,#eaf5ff 60%,#f4fbff);position:relative;overflow:hidden}
  html.ms40 .hero::after{content:'❄  ❅  ❆';position:absolute;right:18px;top:8px;font-size:26px;letter-spacing:10px;color:rgba(70,120,195,.28);pointer-events:none}
  html.ms40 .eyebrow{color:#5f84b3}
  html.ms40 .pill{color:#2c58a6}
  html.ms40 .notice{background:#e8f1fc;color:#2c58a6}
  html.ms40 .notice.bad{background:#fff0f0;color:#a33f4e}
  html.ms40 .notice.warn{background:var(--amber);color:#8c630d}
  html.ms40 .nav{color:#5d7189}
  html.ms40 .nav:hover{background:#eef5fc}
  html.ms40 .nav.active{background:var(--soft);color:var(--brand-d)}
  html.ms40 .side{background:linear-gradient(180deg,#fff,#f1f7fd)}
  html.ms40 input,html.ms40 select{border-color:#cfe0f0}
  html.ms40 input:focus,html.ms40 select:focus{outline:2px solid #a9c7ee;border-color:var(--brand)}
  html.ms40 .field label{color:#5b7088}
  html.ms40 .row{border-bottom-color:#e6eff8}
  html.ms40 .empty{background:#f3f8fd}
  html.ms40 .av{background-color:#d7e7fa;color:var(--brand-d)}
  html.ms40 .auth{background:radial-gradient(circle at 20% 10%,#d8e9fa,transparent 45%),radial-gradient(circle at 85% 90%,#e3f1ff,transparent 45%),var(--bg)}
  html.ms40 .brand::after,html.ms40 .logo::after{content:'❄️';font-size:16px;margin-left:4px}
  html.ms40 .toast{background:#223552}
  #ms40-btn{position:fixed;right:14px;bottom:14px;z-index:45;width:44px;height:44px;border-radius:50%;border:1px solid #bcd3ee;background:#fff;
    font-size:20px;line-height:1;cursor:pointer;box-shadow:0 6px 20px rgba(40,90,160,.2);display:grid;place-items:center;padding:0}
  #ms40-btn:hover{background:#f1f7fd}
  #ms40-btn[data-mode="off"]{filter:grayscale(1);opacity:.7}
  #ms40-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40}
  @media(max-width:860px){#ms40-btn{bottom:84px}}
  @media print{#ms40-snow,#ms40-btn{display:none!important}}`;
  document.head.appendChild(css);

  /* ---------- сніг ---------- */
  let canvas = null, ctx = null, flakes = [], raf = 0, W = 0, H = 0, last = 0;
  const mkFlake = init => ({
    x: Math.random() * W, y: init ? Math.random() * H : -10,
    r: 1 + Math.random() * 2.6, vy: 0.35 + Math.random() * 0.9, vx: (Math.random() - 0.5) * 0.35,
    ph: Math.random() * 6.28, sw: 0.4 + Math.random() * 0.8
  });
  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, Math.max(28, W * H / 22000)));
    flakes = Array.from({ length: n }, () => mkFlake(true));
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(40, t - last || 16) / 16;
    last = t;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.strokeStyle = 'rgba(110,150,210,.55)';
    ctx.lineWidth = 0.8;
    for (const f of flakes) {
      f.ph += 0.012 * f.sw * dt;
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(f.ph) * 0.35) * dt;
      if (f.y > H + 6 || f.x < -10 || f.x > W + 10) { Object.assign(f, mkFlake(false)); }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
  }
  function startSnow() {
    if (reduced || raf) return;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'ms40-snow';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      window.addEventListener('resize', resize);
    }
    resize(); last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stopSnow() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (canvas) { canvas.remove(); canvas = null; ctx = null; window.removeEventListener('resize', resize); }
  }

  /* ---------- режими ---------- */
  const LABEL = { full: 'Зимова тема і сніг (натисніть, щоб вимкнути сніг)', calm: 'Зимова тема без снігу (натисніть, щоб вимкнути тему)', off: 'Зимова тема вимкнена (натисніть, щоб увімкнути)' };
  const NEXT = { full: 'calm', calm: 'off', off: 'full' };
  let mode = store.get();
  if (!LABEL[mode]) mode = DEFAULT_MODE;
  let btn = null;

  function apply() {
    document.documentElement.classList.toggle('ms40', mode !== 'off');
    if (mode === 'full') startSnow(); else stopSnow();
    if (btn) { btn.dataset.mode = mode; btn.title = LABEL[mode]; btn.setAttribute('aria-label', LABEL[mode]); }
  }
  function mountBtn() {
    if (btn && btn.isConnected) return;
    btn = document.createElement('button');
    btn.id = 'ms40-btn'; btn.type = 'button'; btn.textContent = '❄️';
    btn.addEventListener('click', () => { mode = NEXT[mode]; store.set(mode); apply(); });
    document.body.appendChild(btn);
    apply();
  }
  document.addEventListener('visibilitychange', () => { last = 0; });
  mountBtn();
  apply();
})();
