/* SmallDrive project page: interactions. No dependencies (KaTeX optional). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => reduceMQ.matches;
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  /* ================= Theme ================= */
  const themeBtn = $('#themeBtn');
  const themeMeta = $('meta[name="theme-color"]');
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (themeMeta) themeMeta.content = t === 'dark' ? '#070a14' : '#f7f8fc';
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark');
  themeBtn.addEventListener('click', () => {
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    store.set('sd-theme', t);
    applyTheme(t);
  });

  /* ================= Nav, progress, active section ================= */
  const nav = $('#nav'), menuBtn = $('#menuBtn'), menu = $('#mobileMenu');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  window.matchMedia('(min-width: 880px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  const progress = $('.progress span');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      nav.classList.toggle('scrolled', y > 8);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${h > 0 ? Math.min(1, y / h) : 0})`;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.nav-links a');
  const secObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['top', 'overview', 'method', 'results', 'examples', 'takeaways', 'publications'].forEach((id) => { const s = document.getElementById(id); if (s) secObs.observe(s); });

  /* ================= Reveal on scroll ================= */
  const revObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('[data-reveal]').forEach((el) => revObs.observe(el));

  /* ================= Count-up stats ================= */
  function countUp(el) {
    const end = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
    if (reduced()) { el.textContent = end.toFixed(dec); return; }
    const dur = 1400, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (end * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { countUp(en.target); countObs.unobserve(en.target); } });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => {
    if (!reduced()) el.textContent = (0).toFixed(+el.dataset.dec || 0);
    countObs.observe(el);
  });

  /* ================= Hero: flow-matching demo ================= */
  (function initFlow() {
    const cv = $('#flowCanvas'); if (!cv) return;
    const ctx = cv.getContext('2d');
    const stage = cv.parentElement;
    const playBtn = $('#flowPlay'), range = $('#flowRange'), noiseBtn = $('#flowNoise'), read = $('#demoRead');
    let W = 0, H = 0, dpr = 1, C = {};

    // Ego-lane path: straight north, right turn into the eastbound lane.
    const path = [];
    for (let y = 0.82; y > 0.52; y -= 0.01) path.push([0.565, y]);
    const qa = [0.565, 0.52], qc = [0.565, 0.345], qb = [0.74, 0.345];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      path.push([u * u * qa[0] + 2 * u * t * qc[0] + t * t * qb[0], u * u * qa[1] + 2 * u * t * qc[1] + t * t * qb[1]]);
    }
    for (let x = 0.75; x <= 1.1; x += 0.01) path.push([x, 0.345]);
    const cum = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    function pointAt(d) {
      let i = 1; while (i < path.length - 1 && cum[i] < d) i++;
      const f = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
      return [path[i - 1][0] + f * (path[i][0] - path[i - 1][0]), path[i - 1][1] + f * (path[i][1] - path[i - 1][1])];
    }
    const DIST = [0.08, 0.17, 0.27, 0.38, 0.50, 0.63]; // 6 waypoints (3 s @ 2 Hz)
    const target = DIST.map(pointAt);
    const START = [0.565, 0.82];

    const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let noise = [];
    function resample() { noise = target.map(() => [clamp(0.58 + gauss() * 0.17, 0.06, 0.94), clamp(0.56 + gauss() * 0.17, 0.06, 0.94)]); }
    resample();

    let tau = 1, step = 10, playing = !reduced(), visible = false, phase = 'hold', phaseT = 0, last = 0, raf = 0;
    if (playing) { tau = 0; step = 0; phase = 'noise'; }

    function readColors() {
      const dark = document.documentElement.getAttribute('data-theme') !== 'light';
      C = {
        ground: cssVar('--bg-alt'), dot: dark ? 'rgba(148,163,209,.10)' : 'rgba(15,23,42,.07)',
        road: dark ? '#141a31' : '#dde2ee', edge: dark ? 'rgba(148,163,209,.35)' : 'rgba(15,23,42,.25)',
        mark: dark ? 'rgba(232,235,245,.45)' : 'rgba(15,23,42,.35)', zebra: dark ? 'rgba(232,235,245,.16)' : 'rgba(255,255,255,.95)',
        car: dark ? '#2b3557' : '#9aa6c0', glass: dark ? 'rgba(148,163,209,.45)' : 'rgba(255,255,255,.7)',
        obj: '#facc15', objText: dark ? '#fde68a' : '#854d0e',
        noise: dark ? 'rgba(176,184,205,.55)' : 'rgba(63,75,96,.5)', guide: dark ? 'rgba(176,184,205,.22)' : 'rgba(63,75,96,.2)',
        traj: dark ? '#22d3ee' : '#0891b2', traj2: dark ? '#a78bfa' : '#7c3aed', pt: dark ? '#e8ebf5' : '#ffffff',
        ped: dark ? '#f472b6' : '#db2777',
      };
    }
    readColors();
    document.addEventListener('themechange', () => { readColors(); draw(); });

    function resize() {
      const r = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      draw();
    }
    new ResizeObserver(resize).observe(stage);

    const X = (x) => x * W, Y = (y) => y * H;
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    }
    function line(pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke(); }

    function vehicle(cx, cy, ang, score, ego) {
      const pw = 0.058 * W, ph = 0.105 * H;
      ctx.save(); ctx.translate(X(cx), Y(cy)); ctx.rotate(ang);
      if (ego) {
        const g = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
        g.addColorStop(0, '#22d3ee'); g.addColorStop(1, '#7c3aed');
        ctx.shadowColor = 'rgba(124,58,237,.55)'; ctx.shadowBlur = 18;
        ctx.fillStyle = g;
      } else ctx.fillStyle = C.car;
      rr(-pw / 2, -ph / 2, pw, ph, pw * 0.3); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = ego ? 'rgba(255,255,255,.55)' : C.glass;
      rr(-pw / 2 + pw * 0.16, -ph / 2 + ph * 0.18, pw * 0.68, ph * 0.17, 3); ctx.fill();
      ctx.restore();
      if (score) {
        const c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang));
        const bw = (c * pw + s * ph) / 2 + 6, bh = (s * pw + c * ph) / 2 + 6;
        const x0 = X(cx) - bw, y0 = Y(cy) - bh, x1 = X(cx) + bw, y1 = Y(cy) + bh, k = Math.min(10, bw * 0.5);
        ctx.strokeStyle = C.obj; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + k); ctx.lineTo(x0, y0); ctx.lineTo(x0 + k, y0);
        ctx.moveTo(x1 - k, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + k);
        ctx.moveTo(x1, y1 - k); ctx.lineTo(x1, y1); ctx.lineTo(x1 - k, y1);
        ctx.moveTo(x0 + k, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - k);
        ctx.stroke();
        ctx.fillStyle = C.objText; ctx.font = `600 ${Math.max(9, W * 0.022)}px "JetBrains Mono", monospace`;
        ctx.textBaseline = 'bottom'; ctx.fillText(score, x0, y0 - 3);
      }
    }

    function draw() {
      if (!W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = C.ground; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.dot;
      const gs = Math.max(18, W / 22);
      for (let gx = gs / 2; gx < W; gx += gs) for (let gy = gs / 2; gy < H; gy += gs) ctx.fillRect(gx, gy, 1.5, 1.5);

      // roads
      ctx.fillStyle = C.road;
      ctx.fillRect(X(0.37), 0, X(0.26), H);
      ctx.fillRect(X(0.37), Y(0.15), W - X(0.37), Y(0.26));
      ctx.strokeStyle = C.edge; ctx.lineWidth = 2;
      line([[0.37, 0], [0.37, 1]]);
      line([[0.63, 0], [0.63, 0.15], [1, 0.15]]);
      line([[0.63, 1], [0.63, 0.41], [1, 0.41]]);
      ctx.setLineDash([W * 0.022, W * 0.022]); ctx.strokeStyle = C.mark;
      line([[0.5, 1], [0.5, 0.48]]); line([[0.5, 0.12], [0.5, 0]]); line([[0.67, 0.28], [1, 0.28]]);
      ctx.setLineDash([]);
      // crosswalks
      ctx.fillStyle = C.zebra;
      for (let x = 0.385; x < 0.62; x += 0.032) ctx.fillRect(X(x), Y(0.43), X(0.018), Y(0.04));
      for (let y = 0.165; y < 0.40; y += 0.032) ctx.fillRect(X(0.645), Y(y), X(0.04), Y(0.018));

      // other agents (object-centric tokens)
      vehicle(0.435, 0.66, Math.PI, '0.94');
      vehicle(0.86, 0.215, -Math.PI / 2, '0.91');
      vehicle(0.435, 0.07, Math.PI, '0.88');
      ctx.fillStyle = C.ped; ctx.beginPath(); ctx.arc(X(0.71), Y(0.465), Math.max(4, W * 0.011), 0, Math.PI * 2); ctx.fill();

      // flow paths + current points
      const cur = target.map((a, i) => [tau * a[0] + (1 - tau) * noise[i][0], tau * a[1] + (1 - tau) * noise[i][1]]);
      const r = Math.max(4, W * 0.011);
      if (tau < 0.999) {
        ctx.setLineDash([3, 5]); ctx.strokeStyle = C.guide; ctx.lineWidth = 1.5;
        target.forEach((a, i) => line([noise[i], a]));
        ctx.setLineDash([]);
        ctx.strokeStyle = C.noise; ctx.lineWidth = 1.5;
        noise.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(X(x), Y(y), r * 0.8, 0, Math.PI * 2); ctx.stroke(); });
      }
      // trajectory polyline
      const pts = [START, ...cur];
      const g = ctx.createLinearGradient(X(START[0]), Y(START[1]), X(target[5][0]), Y(target[5][1]));
      g.addColorStop(0, C.traj2); g.addColorStop(1, C.traj);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * tau;
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(2, W * (0.004 + 0.006 * tau)); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (tau > 0.98) { ctx.shadowColor = C.traj; ctx.shadowBlur = 16; }
      line(pts);
      ctx.restore();
      cur.forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(X(x), Y(y), r, 0, Math.PI * 2);
        ctx.fillStyle = C.pt; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = C.traj; ctx.stroke();
      });

      vehicle(0.565, 0.88, 0, null, true);
    }

    function setReadout() {
      read.textContent = `τ = ${tau.toFixed(2)} · step ${step}/10`;
      if (+range.value !== step) range.value = step;
    }

    function frame(t) {
      raf = 0;
      const dt = last ? Math.min(64, t - last) : 16; last = t;
      if (playing) {
        phaseT += dt;
        if (phase === 'noise' && phaseT > 800) { phase = 'flow'; phaseT = 0; }
        else if (phase === 'flow' && phaseT > 300) { phaseT = 0; step = Math.min(10, step + 1); if (step === 10) phase = 'hold'; }
        else if (phase === 'hold' && phaseT > 2200) { phase = 'noise'; phaseT = 0; step = 0; tau = 0; resample(); }
      }
      const goal = step / 10;
      tau += (goal - tau) * Math.min(1, dt / 110);
      if (Math.abs(goal - tau) < 0.0015) tau = goal;
      draw(); setReadout();
      if (visible && !document.hidden && (playing || tau !== goal)) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    function kick() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

    function setPlaying(p) {
      playing = p;
      playBtn.classList.toggle('paused', !p);
      playBtn.setAttribute('aria-label', p ? 'Pause animation' : 'Play animation');
      if (p) { if (step === 10) { phase = 'hold'; phaseT = 2200; } else { phase = 'flow'; phaseT = 0; } kick(); }
    }
    playBtn.addEventListener('click', () => setPlaying(!playing));
    range.addEventListener('input', () => { setPlaying(false); step = +range.value; kick(); });
    noiseBtn.addEventListener('click', () => {
      resample();
      if (playing) { step = 0; tau = 0; phase = 'noise'; phaseT = 0; }
      kick(); draw();
    });

    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }, { threshold: 0.05 }).observe(stage);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    setPlaying(playing);
    setReadout();
  })();

  /* ================= Speed vs accuracy chart (Fig. 1) ================= */
  (function initChart() {
    const host = $('#tradeoffChart'); if (!host) return;
    // L2 from Table 2 of the paper; inference times as plotted in Fig. 1 (≈ = read from the figure).
    const D = [
      { n: 'SmallDrive (ours)', t: 0.399, l2: 0.31, ours: true, ts: '0.399 s', lx: 10, ly: 26, a: 'start' },
      { n: 'UniAD', t: 0.56, l2: 0.69, ts: '≈ 0.56 s', lx: 14, ly: 5, a: 'start' },
      { n: 'ORION', t: 1.25, l2: 0.34, ts: '≈ 1.25 s', lx: -2, ly: -15, a: 'middle' },
      { n: 'OpenDriveVLA', t: 1.35, l2: 0.33, ts: '≈ 1.35 s', lx: 14, ly: 6, a: 'start' },
      { n: 'RAG-Driver', t: 4.0, l2: 0.40, ts: '≈ 4.0 s', lx: -14, ly: 5, a: 'end' },
      { n: 'OmniDrive', full: 'OmniDrive (NVIDIA, CVPR 2025)', t: 4.08, l2: 0.33, ts: '4.08 s', lx: -14, ly: 18, a: 'end' },
    ];
    let VW = 600, VH = 360, built = 0, pinned = null, tip = null, svg = null;
    const m = { l: 50, r: 18, t: 14, b: 48 };
    const x = (v) => m.l + (v / 4.5) * (VW - m.l - m.r);
    const y = (v) => m.t + ((0.75 - v) / 0.55) * (VH - m.t - m.b);

    function show(g) {
      const d = D[+g.dataset.i];
      $$('.ptg', host).forEach((n) => n.classList.toggle('on', n === g));
      tip.innerHTML = `<b>${d.full || d.n}</b><span class="mono">${d.ts} · L2 ${d.l2.toFixed(2)} m</span>`;
      const k = svg.getBoundingClientRect().width / VW;
      const half = tip.offsetWidth / 2 + 4;
      const left = Math.max(half, Math.min(host.clientWidth - half, x(d.t) * k));
      tip.style.left = left + 'px';
      tip.style.top = y(d.l2) * k + 'px';
      tip.classList.add('show');
    }
    function hide() {
      if (!tip) return;
      tip.classList.remove('show');
      $$('.ptg', host).forEach((n) => n.classList.remove('on'));
      pinned = null;
    }

    // Rebuilt at the real container width so text stays 11-13px on phones.
    function build() {
      const w = Math.round(host.clientWidth);
      if (!w || Math.abs(w - built) < 24) return;
      built = w;
      VW = Math.max(320, Math.min(640, w));
      VH = Math.round(VW < 480 ? VW * 0.82 : VW * 0.6);
      let s = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Scatter plot of inference time versus L2 error. SmallDrive is lowest and fastest: 0.399 seconds, 0.31 metres. OmniDrive: 4.08 seconds, 0.33 metres.">`;
      s += '<g class="grid">';
      [0.2, 0.3, 0.4, 0.5, 0.6, 0.7].forEach((v) => { s += `<line x1="${m.l}" x2="${VW - m.r}" y1="${y(v)}" y2="${y(v)}"/>`; });
      s += '</g><g class="axis">';
      [0.2, 0.3, 0.4, 0.5, 0.6, 0.7].forEach((v) => { s += `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v.toFixed(1)}</text>`; });
      [0, 1, 2, 3, 4].forEach((v) => { s += `<text x="${x(v)}" y="${VH - m.b + 18}" text-anchor="middle">${v}</text>`; });
      s += `</g><text class="axis-title" x="${(m.l + VW - m.r) / 2}" y="${VH - 6}" text-anchor="middle">Inference time (s) →</text>`;
      s += `<text class="axis-title" transform="translate(13 ${(m.t + VH - m.b) / 2}) rotate(-90)" text-anchor="middle">L2 error (m)</text>`;
      // Speed-up arrow only; the takeaway is stated in the chart header.
      const ay = y(0.215), x0 = x(0.399) + 12;
      s += `<path class="anno" d="M${x(4.08)} ${ay} H${x0}"/><path class="anno" style="stroke-dasharray:none" d="M${x0 + 7} ${ay - 5} L${x0} ${ay} L${x0 + 7} ${ay + 5}"/>`;
      D.forEach((d, i) => {
        const cx = x(d.t), cy = y(d.l2);
        s += `<g class="ptg" data-i="${i}" tabindex="0" role="button" aria-label="${d.n}: ${d.ts}, L2 ${d.l2.toFixed(2)} m">`;
        if (d.ours) s += `<circle class="pulse" cx="${cx}" cy="${cy}" r="8"/>`;
        s += `<circle class="hit" cx="${cx}" cy="${cy}" r="18"/>`;
        s += `<circle class="pt${d.ours ? ' ours' : ''}" cx="${cx}" cy="${cy}" r="${d.ours ? 8 : 6}"/>`;
        s += `<text class="pt-name${d.ours ? ' ours' : ''}" x="${cx + d.lx}" y="${cy + (d.ours ? (VW < 480 ? 20 : 24) : d.ly)}" text-anchor="${d.a}">${d.n}</text>`;
        s += '</g>';
      });
      s += '</svg><div class="tip" role="status" aria-live="polite"></div>';
      host.innerHTML = s;
      tip = $('.tip', host);
      svg = $('svg', host);
      pinned = null;
      $$('.ptg', host).forEach((g) => {
        g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(g); });
        g.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && pinned !== g) hide(); });
        g.addEventListener('focus', () => show(g));
        g.addEventListener('blur', hide);
        g.addEventListener('click', (e) => { e.stopPropagation(); if (pinned === g) hide(); else { show(g); pinned = g; } });
        g.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hide(); g.blur(); } });
      });
    }
    document.addEventListener('click', (e) => { if (pinned && !host.contains(e.target)) hide(); });
    new ResizeObserver(build).observe(host);
    build();
  })();

  /* ================= Architecture diagram ================= */
  (function initArch() {
    const host = $('#archDiagram'); if (!host) return;
    const A = (x1, y1, x2, y2) => `<line class="a" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#ah)"/>`;
    const T = (x, y, c) => `<rect class="tok" x="${x}" y="${y}" width="26" height="26" rx="5" fill="${c}"/>`;
    const L = (x, y, lines, o = {}) => {
      const fs = (o.s || 18) * (o.k || 1.15), lh = (o.lh || 1.2) * fs;
      return `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${fs}" font-weight="${o.w || 600}" class="${o.c || 't'}">${lines.map((t, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${t}</tspan>`).join('')}</text>`;
    };
    const C = { img: '#3b82f6', obj: '#facc15', lane: '#8b5cf6', scene: '#f472b6', hist: '#ef4444', text: '#fb923c', nav: '#22c55e' };

    const vision = [
      L(107, 30, ['Multi-view images'], { s: 19, w: 700 }),
      '<rect class="frame" x="10" y="40" width="195" height="140" rx="14"/>',
      '<image href="assets/img/cams.webp" x="12" y="42" width="191" height="136" preserveAspectRatio="xMidYMid meet" clip-path="url(#camclip)"/>',
      A(208, 110, 236, 110),
      '<polygon class="n-vis" points="240,52 340,80 340,140 240,168" stroke-linejoin="round"/>',
      L(287, 104, ['Vision', 'Encoder'], { s: 18, w: 800, c: 'tv' }),
      L(290, 194, ['EVA-02-B'], { s: 16, c: 't2' }),
      A(342, 110, 376, 110),
      T(380, 68, C.img), T(380, 98, C.img), T(380, 128, C.img),
      L(416, 104, ['Image', 'features'], { a: 'start', s: 17, c: 't2' }),
      A(393, 158, 393, 241),
      '<rect class="n-vis" x="230" y="245" width="320" height="78" rx="14"/>',
      L(390, 278, ['Q-Former 3D'], { s: 24, w: 800, c: 'tv' }),
      L(390, 304, ['(StreamPETR)'], { s: 17, c: 'tv' }),
      A(228, 284, 204, 284),
      '<polygon class="n-box" points="200,262 200,306 40,322 40,246" stroke-linejoin="round"/>',
      L(120, 279, ['3D BBox / Lane', 'prediction'], { s: 16, w: 700, c: 'tb', lh: 1.25, k: 1.0 }),
      '<rect class="tray" x="249" y="366" width="68" height="38" rx="9"/>', T(255, 372, C.obj), T(285, 372, C.lane),
      '<rect class="tray" x="356" y="366" width="68" height="38" rx="9"/>', T(362, 372, C.scene), T(392, 372, C.scene),
      '<rect class="tray" x="469" y="366" width="68" height="38" rx="9"/>', T(475, 372, C.hist), T(505, 372, C.hist),
      A(283, 364, 283, 327), A(390, 364, 390, 327), A(503, 364, 503, 327),
      L(276, 428, ['Object / Lane', 'queries'], { s: 15, c: 't2', k: 1.0 }),
      L(392, 428, ['Global scene', 'queries'], { s: 15, c: 't2', k: 1.0 }),
      L(506, 428, ['Historical', 'features'], { s: 15, c: 't2', k: 1.0 }),
      A(552, 284, 582, 284),
      T(585, 225, C.obj), T(585, 255, C.lane), T(585, 285, C.scene), T(585, 315, C.scene),
      L(598, 190, ['Vision query', 'embedding'], { s: 17, c: 't2' }),
      A(598, 344, 598, 466),
    ].join('');
    const text = [
      L(760, 40, ['User text input'], { s: 18, w: 700 }),
      A(760, 50, 760, 78),
      '<polygon class="n-txt" points="712,80 808,80 830,136 690,136" stroke-linejoin="round"/>',
      L(760, 114, ['Tokenizer'], { s: 18, w: 800, c: 'tt' }),
      A(760, 138, 760, 164),
      T(718, 167, C.text), T(748, 167, C.text), T(778, 167, C.text),
      L(760, 218, ['Text embedding'], { s: 17, c: 't2' }),
      A(760, 228, 760, 466),
    ].join('');
    const navS = [
      L(922, 24, ['Navigation', 'command +', 'ego status'], { s: 16, w: 700, lh: 1.15 }),
      A(922, 88, 922, 114),
      '<rect class="n-nav" x="872" y="117" width="100" height="48" rx="10"/>',
      L(922, 148, ['MLP'], { s: 20, w: 800, c: 'tn' }),
      A(922, 167, 922, 194),
      T(909, 197, C.nav),
      L(922, 246, ['Embedding'], { s: 17, c: 't2' }),
      A(922, 256, 922, 466),
    ].join('');
    const llm = [
      '<rect x="20" y="470" width="960" height="86" rx="18" fill="url(#llmg)"/>',
      L(60, 522, ['LLM · TinyLlama 1.1B'], { a: 'start', s: 30, w: 800, c: 'tw' }),
      '<rect class="pillw" x="790" y="491" width="166" height="44" rx="22"/>',
      L(873, 520, ['LoRA · trainable'], { s: 17, w: 800, c: 'tp' }),
      '<rect class="dec" x="20" y="564" width="960" height="40" rx="10"/>',
      L(500, 590, ['Last decoder layer'], { s: 18, w: 700, c: 'tw' }),
    ].join('');
    const out = [
      A(230, 606, 230, 642),
      '<rect class="n-exp" x="40" y="646" width="380" height="84" rx="14"/>',
      L(230, 682, ['Trajectory Expert'], { s: 24, w: 800, c: 'te' }),
      L(230, 710, ['Flow Matching'], { s: 17, c: 'te' }),
      A(422, 688, 452, 688),
      '<rect class="ego" x="458" y="677" width="36" height="22" rx="7"/><circle class="ego" cx="467" cy="701" r="4"/><circle class="ego" cx="485" cy="701" r="4"/>',
      '<path class="traj" d="M498,688 C520,688 535,668 560,660" marker-end="url(#ahc)"/>',
      '<path class="traj" d="M498,688 L562,688" marker-end="url(#ahc)"/>',
      '<path class="traj" d="M498,688 C520,688 535,708 560,716" marker-end="url(#ahc)"/>',
      L(512, 748, ['Trajectory', 'prediction'], { s: 16, c: 't2' }),
      A(795, 606, 795, 642),
      '<path class="n-out" d="M628,646 H962 a18,18 0 0 1 18,18 V738 a18,18 0 0 1 -18,18 H690 L664,780 L668,756 H628 a18,18 0 0 1 -18,-18 V664 a18,18 0 0 1 18,-18 z"/>',
      L(795, 674, ['Action explanation', 'Scene analysis', 'Counterfactual reasoning', '…'], { s: 17, c: 't', lh: 1.15 }),
      L(800, 808, ['Autoregressive text output'], { s: 16, w: 700, c: 't2' }),
    ].join('');

    const grp = (id, label, body) => `<g data-g="${id}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
    host.innerHTML = `<svg viewBox="0 0 1000 818" role="img" aria-label="SmallDrive architecture: vision, language and navigation streams feed TinyLlama 1.1B; its last decoder layer conditions a flow-matching trajectory expert and optional text output.">
      <defs>
        <marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="ah" d="M0,0 L10,5 L0,10 z"/></marker>
        <marker id="ahc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path class="ahc" d="M0,0 L10,5 L0,10 z"/></marker>
        <linearGradient id="llmg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#6d28d9"/><stop offset="1" stop-color="#0e7490"/></linearGradient>
        <clipPath id="camclip"><rect x="12" y="42" width="191" height="136" rx="12"/></clipPath>
      </defs>
      ${grp('vision', 'Vision and objects stream', vision)}
      ${grp('text', 'Language stream', text)}
      ${grp('nav', 'Navigation stream', navS)}
      ${grp('llm', 'LLM core', llm)}
      ${grp('out', 'Outputs', out)}
    </svg>`;

    const INFO = {
      all: { t: 'SmallDrive at a glance', c: 'linear-gradient(90deg,#7c3aed,#22d3ee)', p: 'Three input streams (vision, language, navigation) become tokens that TinyLlama 1.1B reads in one prefill pass. The last decoder layer feeds two outputs: a fast flow-matching trajectory expert and optional autoregressive text. Tap any part of the diagram to learn more.' },
      vision: { t: 'Vision & objects', c: '#6366f1', p: 'Multi-view camera images are encoded by EVA-02-B and compressed by a 3D Q-Former (StreamPETR) that uses object/lane queries, global scene queries and historical features. An auxiliary head predicts 3D boxes and lanes. The top-50 object queries, with their boxes and scores, become object-centric tokens.' },
      text: { t: 'Language', c: '#fb923c', p: "The user's question or instruction is tokenized and embedded next to the visual tokens, so the same model can answer questions about the scene." },
      nav: { t: 'Navigation & ego status', c: '#22c55e', p: 'A small MLP embeds the high-level navigation command and the ego vehicle state into a single token.' },
      llm: { t: 'LLM core', c: '#8b5cf6', p: 'TinyLlama 1.1B, fine-tuned with trainable LoRA adapters, processes all tokens in a single prefill pass (36 ms). The hidden states of its last decoder layer condition the trajectory expert.' },
      out: { t: 'Outputs', c: '#ea580c', p: 'The flow-matching trajectory expert produces a continuous trajectory in 10 Euler steps (101 ms). Text such as action explanations, scene analysis or counterfactual reasoning is decoded autoregressively, and only when requested.' },
    };
    const info = $('#archInfo'), chips = $$('.chip[data-stream]');
    let cur = 'all';
    function select(s) {
      cur = s;
      chips.forEach((c) => { const on = c.dataset.stream === s; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      host.classList.toggle('focus', s !== 'all');
      $$('g[data-g]', host).forEach((g) => g.classList.toggle('on', g.dataset.g === s));
      const sel = $(`g[data-g="${s}"]`, host), sc = host.parentElement;
      if (sel && sc.scrollWidth > sc.clientWidth + 4) {
        const gb = sel.getBoundingClientRect(), sb = sc.getBoundingClientRect();
        sc.scrollTo({ left: sc.scrollLeft + (gb.left + gb.width / 2) - (sb.left + sb.width / 2), behavior: reduced() ? 'auto' : 'smooth' });
      }
      const d = INFO[s];
      info.innerHTML = `<h4><i style="--c:${d.c}"></i>${d.t}</h4><p>${d.p}</p>`;
    }
    chips.forEach((c) => c.addEventListener('click', () => select(c.dataset.stream)));
    host.addEventListener('click', (e) => { const g = e.target.closest('g[data-g]'); if (g) select(g.dataset.g === cur ? 'all' : g.dataset.g); });
    host.addEventListener('keydown', (e) => {
      const g = e.target.closest('g[data-g]');
      if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.g === cur ? 'all' : g.dataset.g); }
    });
    select('all');
  })();

  /* ================= Inference race ================= */
  (function initRace() {
    const card = $('#race'); if (!card) return;
    const NAMES = ['Vision encoder', 'Q-Former', 'LLM prefill', 'Trajectory generation'];
    const R = {
      omni: { total: 4078.03, seg: [466.95, 101.25, 96.04, 3482.71], bar: $('#barOmni'), time: $('#timeOmni') },
      small: { total: 399.49, seg: [138.07, 102.46, 36.39, 101.04], bar: $('#barSmall'), time: $('#timeSmall') },
    };
    const SCALE = 4200;
    Object.entries(R).forEach(([k, r]) => {
      r.bar.style.width = `calc(${(r.total / SCALE) * 100}% - 6px)`;
      r.bar.innerHTML = r.seg.map((v, i) => `<span class="seg${k === 'omni' && i === 3 ? ' striped' : ''}" style="flex:${v};background:var(--s${i + 1})" title="${NAMES[i]}: ${v.toFixed(2)} ms"></span>`).join('');
    });
    const axis = $('.race-axis', card);
    axis.style.position = 'relative'; axis.style.height = '16px'; axis.style.display = 'block';
    axis.innerHTML = [0, 1, 2, 3, 4].map((s) => `<span style="position:absolute;left:${(s * 1000 / SCALE) * 100}%;transform:translateX(${s ? '-50%' : '0'})">${s} s</span>`).join('');
    $('#raceLegend').innerHTML = NAMES.map((n, i) => `<li><i style="background:var(--s${i + 1})"></i>${n}</li>`).join('') +
      '<li><i style="background:repeating-linear-gradient(90deg,var(--s4) 0 4px,rgba(0,0,0,.35) 4px 6px)"></i>token-by-token decoding</li>';
    const done = $('#doneSmall'), verdict = $('#raceVerdict'), btn = $('#raceBtn');
    let raf = 0, t0 = 0;
    function paint(e) {
      Object.values(R).forEach((r) => {
        const p = Math.min(1, e / r.total);
        r.bar.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0 round 7px)`;
        r.time.textContent = `${Math.round(Math.min(e, r.total)).toLocaleString('en-US')} ms`;
      });
      done.classList.toggle('show', e >= R.small.total);
      verdict.classList.toggle('show', e >= R.omni.total);
    }
    function run() {
      cancelAnimationFrame(raf);
      if (reduced()) { paint(R.omni.total); return; }
      t0 = performance.now();
      const tick = (t) => { const e = t - t0; paint(e); if (e < R.omni.total) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }
    paint(0);
    btn.addEventListener('click', run);
    const obs = new IntersectionObserver(([en]) => { if (en.isIntersecting) { run(); obs.disconnect(); } }, { threshold: 0.5 });
    obs.observe(card);
  })();

  /* ================= Token bar ================= */
  (function initTokens() {
    const info = $('#tokInfo'); if (!info) return;
    const TXT = {
      scene: '<b>256 global scene tokens.</b> Produced by the Q-Former. They summarise the whole scene but encode geometry only implicitly.',
      obj: '<b>+50 object-centric tokens (new).</b> The top-k object queries from the detection head, each with its 3D box and confidence score, projected into the LLM by a dedicated MLP. They add explicit per-agent geometry at negligible extra latency.',
      lane: '<b>256 lane tokens.</b> Lane-query outputs of the Q-Former that carry road structure. Together with the scene tokens, these are OmniDrive\'s original 512 visual tokens.',
    };
    const toks = $$('.tok');
    function sel(k) {
      toks.forEach((t) => { const on = t.dataset.tok === k; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', String(on)); });
      info.innerHTML = TXT[k];
    }
    toks.forEach((t) => t.addEventListener('click', () => sel(t.dataset.tok)));
    sel('obj');
  })();

  /* ================= Result tables ================= */
  (function initTables() {
    const HS = ['1s', '2s', '3s', 'Avg.'];
    const headL2 = (first, extra) => `<thead><tr><th rowspan="2" class="m">${first}</th><th colspan="4" class="sep">L2 (m) ↓</th><th colspan="4" class="sep">Collision (%) ↓</th>${extra ? `<th rowspan="2" class="sep">${extra}</th>` : ''}</tr><tr>${HS.map((h, i) => `<th${i ? '' : ' class="sep"'}>${h}</th>`).join('')}${HS.map((h, i) => `<th${i ? '' : ' class="sep"'}>${h}</th>`).join('')}</tr></thead>`;
    const row = (m, s, ours = false, seps = [0, 4, 8]) => `<tr${ours ? ' class="ours"' : ''}><td class="m">${m}</td>${s.trim().split(/\s+/).map((x, i) => {
      const b = x.startsWith('*'), cls = [b ? 'best' : '', seps.includes(i) ? 'sep' : ''].filter(Boolean).join(' ');
      return `<td${cls ? ` class="${cls}"` : ''}>${b ? x.slice(1) : x}</td>`;
    }).join('')}</tr>`;
    const grp = (label, n) => `<tr class="grp-row"><td colspan="${n}">${label}</td></tr>`;
    const T = {
      nusc: `<table>${headL2('Method')}<tbody>
        ${grp('Non-VLM methods', 9)}
        ${row('ST-P3', '1.33 2.11 2.90 2.11 0.23 0.62 1.27 0.71')}
        ${row('VAD', '0.17 0.34 0.60 0.37 0.07 0.10 0.24 0.14')}
        ${row('Ego-MLP', '0.15 0.32 0.59 0.35 *0.00 0.27 0.85 0.37')}
        ${row('UniAD', '0.44 0.67 0.96 0.69 0.04 0.08 0.23 0.12')}
        ${row('BEV-Planner', '0.16 0.32 0.57 0.35 *0.00 0.29 0.73 0.34')}
        ${grp('VLM-based methods', 9)}
        ${row('DriveVLM', '0.18 0.34 0.68 0.40 0.10 0.22 0.45 0.27')}
        ${row('GPT-Driver', '0.20 0.40 0.70 0.44 0.04 0.12 0.36 0.17')}
        ${row('RAG-Driver', '0.34 0.37 0.69 0.40 0.01 *0.05 0.26 *0.10')}
        ${row('EMMA', '*0.14 0.29 0.54 0.32 – – – –')}
        ${row('OmniDrive', '*0.14 0.29 0.55 0.33 *0.00 0.13 0.78 0.30')}
        ${row('Senna', '0.37 0.54 0.86 0.59 0.09 0.12 0.33 0.18')}
        ${row('ORION', '0.17 0.31 0.55 0.34 0.05 0.25 0.80 0.37')}
        ${row('OpenDriveVLA', '*0.14 0.30 0.55 0.33 0.02 0.07 *0.22 *0.10')}
        ${row('SmallDrive (ours)', '*0.14 *0.28 *0.50 *0.31 0.02 0.11 0.39 0.17', true)}
      </tbody></table>`,
      turn: `<table>${headL2('Method')}<tbody>
        ${row('UniAD', '0.52 0.88 1.64 1.01 0.16 0.51 1.41 0.69')}
        ${row('VAD', '0.48 0.80 1.55 0.94 0.07 0.41 1.20 0.56')}
        ${row('SparseDrive', '0.35 0.77 1.46 0.86 0.04 0.17 0.98 0.40')}
        ${row('MomAD', '0.33 0.70 1.24 0.76 0.03 0.13 0.79 0.32')}
        ${row('ImagiDrive', '0.34 0.69 *1.23 0.75 *0.00 0.12 0.53 0.22')}
        ${row('OmniDrive', '0.21 0.73 1.82 0.92 *0.00 0.17 1.03 0.40')}
        ${row('SmallDrive (ours)', '*0.20 *0.59 1.37 *0.72 *0.00 *0.00 *0.34 *0.11', true)}
      </tbody></table>`,
      lat: `<table><thead><tr><th class="m">Method</th><th class="sep">Vision enc.<br>(ms)</th><th>Q-Former<br>(ms)</th><th>LLM prefill<br>(ms)</th><th>Traj. gen.<br>(ms)</th><th class="sep">Total<br>(ms)</th></tr></thead><tbody>
        ${row('OmniDrive', '466.95 *101.25 96.04 3482.71 4078.03', false, [0, 4])}
        ${row('SmallDrive (ours)', '*138.07 102.46 *36.39 *101.04 *399.49', true, [0, 4])}
        <tr class="delta"><td class="m">Δ</td><td class="sep down">−328.88</td><td class="up">+1.21</td><td class="down">−59.65</td><td class="down">−3381.67</td><td class="sep down">−3678.54</td></tr>
      </tbody></table>`,
      lang: `<table><thead><tr><th class="m">Method</th><th class="sep">BLEU ↑</th><th>ROUGE-L ↑</th><th>CIDEr ↑</th></tr></thead><tbody>
        ${row('OmniDrive', '*0.4213 0.2902 0.0951', false, [0])}
        ${row('SmallDrive (ours)', '0.4106 *0.3296 *0.2857', true, [0])}
      </tbody></table>`,
      ar: `<table>${headL2('Variant', 'Latency (s) ↓')}<tbody>
        ${grp('Turning-nuScenes (UniAD metrics)', 10)}
        ${row('Autoregressive', '0.21 0.67 1.60 0.83 *0.00 *0.00 1.00 0.33 3.33')}
        ${row('Flow matching', '*0.20 *0.59 *1.37 *0.72 *0.00 *0.00 *0.34 *0.11 *0.39', true)}
        ${grp('nuScenes val (ST-P3 metrics)', 10)}
        ${row('Autoregressive', '0.15 0.29 0.53 0.32 0.03 0.10 0.55 0.23 3.33')}
        ${row('Flow matching', '*0.14 *0.28 *0.50 *0.31 *0.02 0.11 *0.39 *0.17 *0.39', true)}
      </tbody></table>`,
      heads: `<table>${headL2('Head')}<tbody>
        ${row('Flow matching', '*0.20 *0.59 *1.38 *0.72 *0.00 *0.00 *0.34 *0.11', true)}
        ${row('MLP', '0.25 0.72 1.62 0.86 *0.00 0.17 1.38 0.52')}
        ${row('GRU', '0.26 0.87 2.09 1.07 *0.00 0.52 2.08 0.87')}
      </tbody></table>`,
    };
    $$('[data-table]').forEach((el) => { el.innerHTML = T[el.dataset.table] || ''; });
  })();

  /* ================= Tabs (results + qualitative) ================= */
  function initTabs(list) {
    const tabs = $$('[role="tab"]', list);
    function activate(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) {
          p.hidden = !on;
          if (on) $$('[data-reveal]', p).forEach((el) => el.classList.add('in'));
        }
      });
      if (focus) tab.focus();
      if (tab.scrollIntoView && list.scrollWidth > list.clientWidth) tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(t));
      t.addEventListener('keydown', (e) => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); activate(tabs[j], true); }
      });
    });
  }
  $$('[role="tablist"]').forEach(initTabs);

  /* ================= Lightbox ================= */
  (function initLightbox() {
    const dlg = $('#lightbox'), img = $('#lbImg');
    if (!dlg || typeof dlg.showModal !== 'function') {
      $$('.qual-img').forEach((b) => b.addEventListener('click', () => window.open(b.dataset.full, '_blank', 'noopener')));
      return;
    }
    $$('.qual-img').forEach((b) => b.addEventListener('click', () => {
      img.src = b.dataset.full;
      img.alt = $('img', b).alt;
      dlg.showModal();
      document.body.style.overflow = 'hidden';
    }));
    $('#lbClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.classList.contains('lb-scroll')) dlg.close(); });
    dlg.addEventListener('close', () => { document.body.style.overflow = ''; });
  })();

  /* ================= Copy BibTeX ================= */
  (function initCopy() {
    const btn = $('#copyBib'); if (!btn) return;
    const label = $('span', btn);
    btn.addEventListener('click', async () => {
      const text = $('#bibtex').innerText;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
        const r = document.createRange(); r.selectNodeContents($('#bibtex'));
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        s.removeAllRanges();
      }
      btn.classList.toggle('copied', ok);
      label.textContent = ok ? 'Copied' : 'Press Ctrl+C';
      setTimeout(() => { btn.classList.remove('copied'); label.textContent = 'Copy'; }, 2000);
    });
  })();

  /* ================= KaTeX ================= */
  function renderMath() {
    if (typeof window.renderMathInElement !== 'function') return false;
    try {
      $$('.eq').forEach((el) => window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }], throwOnError: false }));
    } catch (e) { /* leave TeX source visible */ }
    return true;
  }
  if (!renderMath()) window.addEventListener('load', renderMath, { once: true });
})();
