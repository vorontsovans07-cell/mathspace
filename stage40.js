/* MathSpace Stage 40 (v2) — winter interface: icy blue theme (ALL purple elements recoloured to blue),
   snowflakes that fall only along the sides of the page (never over the content), no SQL.
   Load LAST (after stage38.js).
   A round ❄️ button (bottom right) switches: 1) theme + snow, 2) theme without snow, 3) off. The choice is remembered. */
(function () {
  'use strict';
  if (window.__ms40) return;
  window.__ms40 = true;

  const KEY = 'ms40_mode';                 // full | calm | off
  const DEFAULT_MODE = 'full';
  const MAX_FLAKES = 60;                   // найбільше сніжинок на екрані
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
  @media print{#ms40-snow,#ms40-btn{display:none!important}}
  /* усі фіолетові елементи з інших етапів переведено в блакитну гаму */
html.ms40 .msk-btn{background:#5d9ae0!important;box-shadow:0 6px 18px rgba(57,111,173,.35)!important}
html.ms40 .msk-btn:hover{background:#4684ca!important}
html.ms40 .msk-panel{border:1px solid #e1eaf5!important;box-shadow:0 14px 44px rgba(33,75,122,.25)!important}
html.ms40 .msk-key{background:#ebf4ff!important;color:#376dab!important}
html.ms40 .msk-key:active{background:#cee5ff!important}
html.ms40 .msk-hint{color:#7f8d9e!important}
html.ms40 #pub-ov{background:#f5f8fc!important}
html.ms40 .pub-logo{color:#4a9eff!important}
html.ms40 .lib-q{border-top:1px solid #dfe6ed!important}
html.ms40 #lm-ov{background:rgba(14,27,41,.5)!important}
html.ms40 .msmatch-cols>div{background:#f4f9ff!important}
html.ms40 .hw-exercise{border-top:1px solid #e0e7ef!important}
html.ms40 .hw-sol{border-top:1px solid #e0e7ef!important}
html.ms40 .hw-sol-body{border-left:3px solid #c3defc!important;background:#f8fbff!important}
html.ms40 .hw-sol-text:empty::before{color:#6d7b8a!important}
html.ms40 .hw-file-note{color:#6d7b8a!important}
html.ms40 textarea{border:1px solid #dfe6ed!important}
html.ms40 textarea:focus{outline:2px solid #c3defc!important}
html.ms40 .ms20-picker{border:1px solid #d3e5fa!important;background:#f5faff!important}
html.ms40 .ms21-zone{border:2px dashed #b0cbe9!important;background:#f8fbff!important}
html.ms40 .ms21-zone:focus,html.ms40 .ms21-zone.ms21-over{background:#e9f3ff!important;border-color:#5d9ae0!important}
html.ms40 .ms21-zone strong{color:#345c8a!important}
html.ms40 .ms21-zone p{color:#606e7e!important}
html.ms40 .ms21-thumb{border:1px solid #dfe8f2!important}
html.ms40 .ms21-thumb button{border:1px solid #cedbe9!important;background:#f7fbff!important}
html.ms40 .ms-bell{border:1px solid #dfe7f1!important;color:#3e75b3!important}
html.ms40 .ms-notice-panel{box-shadow:0 12px 55px #1f2d3d38!important;border:1px solid #e0e7ef!important;color:#212d3b!important}
html.ms40 .ms-notice-card{border:1px solid #e5ebf2!important}
html.ms40 .ms-notice-card.unread{background:#f2f8ff!important;border-color:#c9dff8!important}
html.ms40 .ms-notice-action{color:#3e75b3!important}
html.ms40 .ms-push-control button{border:1px solid #cbdbee!important;background:#e8f3ff!important;color:#3064a0!important}
html.ms40 .ms-push-status{color:#546272!important}
html.ms40 .ms30-image{border:1px solid var(--line,#e8edf2)!important}
html.ms40 .ms30-preview{border:1px solid var(--line,#e8edf2)!important}
html.ms40 .ms30-preview-item{border-top:1px solid var(--line,#e8edf2)!important}
html.ms40 .ms31-st{color:#7f8d9e!important}
html.ms40 .ms31-toggle{color:#596879!important}
html.ms40 #ms34-ov{background:rgba(14,27,41,.5)!important}
html.ms40 .pill.blue{background:#e8f3ff!important;color:#3e75b3!important}
html.ms40 .ms36-list{border:1px solid #dfe8f2!important}
html.ms40 .ms36-opt.pick:not(.ok):not(.bad){background:#edf5ff!important}
html.ms40 .ms36-tag{color:#596879!important}
html.ms40 .ms36-none{color:#7f8d9e!important}
html.ms40 .ms37-card{border:1px solid #d2e4f8!important;box-shadow:0 14px 48px rgba(37,86,143,.22)!important;color:#212d3b!important}
html.ms40 .ms37-card b{color:#3e75b3!important}
html.ms40 .ms37-x{color:#7f8d9e!important}
html.ms40 .field label{color:#445261!important}
html.ms40 [style*="#e5e0ef"]{border-top-color:#dde4ed!important}`;
  document.head.appendChild(css);

  /* ---------- сніжинки ---------- */
  const SIZES = [5, 7, 9, 11];             // радіус сніжинки, px
  const sprites = [];                      // [тип][розмір] -> canvas
  function makeSprite(r, type) {
    const s = Math.ceil(r * 2 + 6), dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(s * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr); g.translate(s / 2, s / 2); g.lineCap = 'round';
    const branch = (b, L) => {             // гілочка-«ялинка» на промені
      g.moveTo(0, -b); g.lineTo(-L * 0.72, -b - L * 0.72);
      g.moveTo(0, -b); g.lineTo(L * 0.72, -b - L * 0.72);
    };
    const pass = (lw, color) => {
      g.strokeStyle = color; g.lineWidth = lw;
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate(i * Math.PI / 3); g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, -r);
        if (type === 0) { branch(r * 0.55, r * 0.34); }
        else if (type === 1) { branch(r * 0.38, r * 0.24); branch(r * 0.72, r * 0.26); }
        else { branch(r * 0.62, r * 0.3); g.moveTo(-r * 0.12, -r); g.lineTo(r * 0.12, -r); }
        g.stroke(); g.restore();
      }
    };
    pass(Math.max(2.2, r * 0.3), 'rgba(88,138,208,.7)');      // блакитний контур, щоб було видно на білому
    pass(Math.max(1, r * 0.13), 'rgba(255,255,255,.98)');    // біла сердцевина
    return { c, s };
  }
  function buildSprites() {
    sprites.length = 0;
    for (let t = 0; t < 3; t++) sprites.push(SIZES.map(r => makeSprite(r, t)));
  }

  let canvas = null, ctx = null, flakes = [], zones = [], sig = '', raf = 0, W = 0, H = 0, last = 0, tick = 0;

  function calcZones() {
    const out = [];
    const main = document.querySelector('.main');
    const card = main ? null : document.querySelector('.auth-card');
    const t = main || card;
    if (!t) return out;
    const r = t.getBoundingClientRect();
    let a = r.left - 10, b = r.right + 10;
    if (main) {
      const cs = getComputedStyle(main);
      a = r.left + (parseFloat(cs.paddingLeft) || 0) - 8;
      b = r.right - (parseFloat(cs.paddingRight) || 0) + 8;
    }
    if (a >= 36) out.push([0, a]);
    if (W - b >= 36) out.push([b, W]);
    return out;
  }
  const pickFlake = init => {
    const total = zones.reduce((s, z) => s + (z[1] - z[0]), 0);
    let p = Math.random() * total, z = zones[0];
    for (const zz of zones) { p -= zz[1] - zz[0]; if (p <= 0) { z = zz; break; } }
    const si = Math.floor(Math.random() * SIZES.length), ti = Math.floor(Math.random() * 3);
    return {
      z, x: z[0] + Math.random() * (z[1] - z[0]), y: init ? Math.random() * H : -20,
      sp: sprites[ti][si], vy: 0.3 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.3,
      ph: Math.random() * 6.28, sw: 0.4 + Math.random() * 0.7, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02
    };
  };
  function rebuild() {
    const area = zones.reduce((s, z) => s + (z[1] - z[0]), 0) * H;
    const n = Math.min(MAX_FLAKES, Math.round(area / 15000));
    flakes = zones.length ? Array.from({ length: n }, () => pickFlake(true)) : [];
  }
  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sig = ''; refresh();
  }
  function refresh() {
    if (!canvas) return;
    zones = calcZones();
    const s = zones.map(z => Math.round(z[0]) + '-' + Math.round(z[1])).join('|') + '@' + H;
    if (s !== sig) { sig = s; rebuild(); }
    if (flakes.length && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!flakes.length) { if (raf) { cancelAnimationFrame(raf); raf = 0; } ctx.clearRect(0, 0, W, H); }
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(40, t - last || 16) / 16;
    last = t;
    if (++tick % 90 === 0) refresh();                      // вікно могло змінитися (інша сторінка, меню)
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.ph += 0.012 * f.sw * dt;
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(f.ph) * 0.3) * dt;
      f.rot += f.vr * dt;
      const [a, b] = f.z;
      if (f.x < a) f.x = b; else if (f.x > b) f.x = a;
      if (f.y > H + 20) { const n = pickFlake(false); Object.assign(f, n); }
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.drawImage(f.sp.c, -f.sp.s / 2, -f.sp.s / 2, f.sp.s, f.sp.s);
      ctx.restore();
    }
  }
  function startSnow() {
    if (reduced || canvas) return;
    if (!sprites.length) buildSprites();
    canvas = document.createElement('canvas');
    canvas.id = 'ms40-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    window.addEventListener('resize', resize);
    document.addEventListener('ms:rendered', delayedRefresh);
    resize();
  }
  function stopSnow() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (canvas) {
      canvas.remove(); canvas = null; ctx = null; flakes = []; sig = '';
      window.removeEventListener('resize', resize);
      document.removeEventListener('ms:rendered', delayedRefresh);
    }
  }
  function delayedRefresh() { setTimeout(refresh, 80); }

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
