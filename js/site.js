/* Page interactions: lab table, angle fan, test data sheet, flight moments,
   blueprint highlighting, lofi model, error budget, assumptions, hero animation. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmt = WB.fmt;
  const DEG = WB.DEG;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Canvas sized to its CSS box at device pixel ratio. Returns ctx with a logical coordinate width/height.
  function fitCanvas(canvas, logicalW) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || canvas.width;
    const h = rect.height || canvas.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    const scale = (w * dpr) / logicalW;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    return { ctx, W: logicalW, H: (h / w) * logicalW };
  }
  WB.fitCanvas = fitCanvas;

  function arrow(ctx, x1, y1, x2, y2, color, width = 2.5, head = 10) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.6, y2 - Math.sin(a) * head * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
    ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
    ctx.closePath(); ctx.fill();
  }
  WB.arrow = arrow;

  /* ---------------- Lab table + angle fan ---------------- */
  function initLab() {
    const tb = $('#lab-table tbody');
    const rows = [...WB.LAB.practice, ...WB.LAB.real].map((r) => WB.labRow(r));
    tb.innerHTML = rows.map((r) => {
      const off = Math.abs(r.angle - r.recAngle);
      return `<tr><td>${r.id}</td><td>${fmt(r.recAngle, 1)}°</td><td>${fmt(r.pull * 100, 0)} cm</td>` +
        `<td>${fmt(r.d, 1)} m <span style="color:var(--ink-3)">(${r.ft} ft)</span></td><td>${fmt(r.t, 2)} s</td>` +
        `<td>${fmt(r.vx, 1)} m/s</td><td>${fmt(r.vy, 1)} m/s</td><td class="${off > 5 ? 'hot' : ''}">${fmt(r.angle, 1)}°</td></tr>`;
    }).join('');

    const svg = $('#angle-fan');
    const O = { x: 40, y: 262 }, L = 340;
    el('line', { x1: 20, y1: O.y, x2: 410, y2: O.y, stroke: 'oklch(0.36 0.02 190)', 'stroke-width': 2 }, svg);
    for (let a = 10; a <= 50; a += 10) {
      const r = L + 18;
      const t = el('text', { x: O.x + Math.cos(a * DEG) * r, y: O.y - Math.sin(a * DEG) * r, 'font-family': 'Archivo, Arial', 'font-size': 11, fill: 'oklch(0.50 0.018 190)', 'text-anchor': 'middle' }, svg);
      t.textContent = a + '°';
      el('line', { x1: O.x + Math.cos(a * DEG) * (L - 4), y1: O.y - Math.sin(a * DEG) * (L - 4), x2: O.x + Math.cos(a * DEG) * L, y2: O.y - Math.sin(a * DEG) * L, stroke: 'oklch(0.78 0.015 185)' }, svg);
    }
    el('path', { d: `M${O.x + L} ${O.y} A${L} ${L} 0 0 0 ${O.x + Math.cos(55 * DEG) * L} ${O.y - Math.sin(55 * DEG) * L}`, fill: 'none', stroke: 'oklch(0.89 0.01 185)' }, svg);
    const rec = 40.57;
    el('line', { x1: O.x, y1: O.y, x2: O.x + Math.cos(rec * DEG) * L, y2: O.y - Math.sin(rec * DEG) * L, stroke: 'oklch(0.29 0.056 185)', 'stroke-width': 2.5, 'stroke-dasharray': '8 6' }, svg);
    const rt = el('text', { x: O.x + Math.cos(rec * DEG) * (L * 0.62) - 6, y: O.y - Math.sin(rec * DEG) * (L * 0.62) - 10, 'font-family': 'Archivo, Arial', 'font-size': 12.5, 'font-weight': 700, fill: 'oklch(0.29 0.056 185)', 'text-anchor': 'end' }, svg);
    rt.textContent = 'recorded 40.6°';
    rows.slice(0, 3).forEach((r, i) => {
      const len = L * (0.8 - i * 0.06);
      const line = el('line', { x1: O.x, y1: O.y, x2: O.x + Math.cos(r.angle * DEG) * len, y2: O.y - Math.sin(r.angle * DEG) * len, stroke: 'oklch(0.58 0.21 27)', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      if (!reduceMotion) { line.style.strokeDasharray = len; line.style.strokeDashoffset = len; line.dataset.len = len; line.classList.add('fan-ray'); }
      const t = el('text', { x: O.x + Math.cos(r.angle * DEG) * len + 6, y: O.y - Math.sin(r.angle * DEG) * len + 4, 'font-family': 'Archivo, Arial', 'font-size': 12, 'font-weight': 700, fill: 'oklch(0.50 0.19 27)' }, svg);
      t.textContent = `P${i + 1}: ${fmt(r.angle, 1)}°`;
    });
    el('circle', { cx: O.x, cy: O.y, r: 5, fill: 'oklch(0.19 0.02 190)' }, svg);
    if (!reduceMotion) {
      const io = new IntersectionObserver((ents) => {
        ents.forEach((e) => {
          if (!e.isIntersecting) return;
          $$('.fan-ray', svg).forEach((l, i) => {
            l.style.transition = `stroke-dashoffset 0.9s cubic-bezier(0.22,1,0.36,1) ${0.15 + i * 0.18}s`;
            l.style.strokeDashoffset = 0;
          });
          io.disconnect();
        });
      }, { threshold: 0.3 });
      io.observe(svg);
      setTimeout(() => $$('.fan-ray', svg).forEach((l) => { l.style.strokeDashoffset = 0; }), 4000);
    }
  }

  /* ---------------- Test data sheet ---------------- */
  function initTestSheet() {
    const KEY = 'dial-it-in-tests-v1';
    const N = 10;
    const tb = $('#test-table tbody');
    const defaults = () => {
      const d = Array.from({ length: N }, () => ({ ud: '', ut: '', gd: '', gt: '' }));
      WB.LAB.practice.forEach((r, i) => { d[i].ud = (r.ft * 0.3048).toFixed(2); d[i].ut = r.t.toFixed(2); });
      return d;
    };
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY)) || defaults(); } catch (e) { data = defaults(); }
    if (!Array.isArray(data) || data.length !== N) data = defaults();

    const angleOf = (d, t) => {
      d = parseFloat(d); t = parseFloat(t);
      if (!(d > 0) || !(t > 0)) return NaN;
      return Math.atan2((9.81 * t) / 2, d / t) / DEG;
    };
    const input = (i, k, label) => `<input inputmode="decimal" data-i="${i}" data-k="${k}" value="${data[i][k]}" aria-label="${label} shot ${i + 1}">`;
    tb.innerHTML = data.map((r, i) => `<tr><td>${i + 1}</td>` +
      `<td>${input(i, 'ud', 'Unguided distance in meters,')}</td><td>${input(i, 'ut', 'Unguided time in seconds,')}</td><td data-a="u${i}">–</td>` +
      `<td>${input(i, 'gd', 'Guided distance in meters,')}</td><td>${input(i, 'gt', 'Guided time in seconds,')}</td><td data-a="g${i}">–</td></tr>`).join('');

    function update() {
      const u = [], g = [], ua = [], ga = [];
      data.forEach((r, i) => {
        const a1 = angleOf(r.ud, r.ut), a2 = angleOf(r.gd, r.gt);
        $(`[data-a="u${i}"]`, tb).textContent = Number.isFinite(a1) ? fmt(a1, 1) + '°' : '–';
        $(`[data-a="g${i}"]`, tb).textContent = Number.isFinite(a2) ? fmt(a2, 1) + '°' : '–';
        if (parseFloat(r.ud) > 0) u.push(parseFloat(r.ud));
        if (parseFloat(r.gd) > 0) g.push(parseFloat(r.gd));
        if (Number.isFinite(a1)) ua.push(a1);
        if (Number.isFinite(a2)) ga.push(a2);
      });
      const su = WB.stats(u), sg = WB.stats(g), sua = WB.stats(ua), sga = WB.stats(ga);
      const card = (label, val, sub) => `<div class="stat"><div class="label">${label}</div><div class="value">${val}</div><div class="sub">${sub}</div></div>`;
      $('#test-results').innerHTML =
        card('Unguided spread (SD)', su.n > 1 ? fmt(su.sd, 2) + ' m' : '–', su.n ? `${su.n} shots · mean ${fmt(su.mean, 1)} m · angle SD ${sua.n > 1 ? fmt(sua.sd, 1) + '°' : '–'}` : 'No shots yet') +
        card('Guided spread (SD)', sg.n > 1 ? fmt(sg.sd, 2) + ' m' : '–', sg.n ? `${sg.n} shots · mean ${fmt(sg.mean, 1)} m · angle SD ${sga.n > 1 ? fmt(sga.sd, 1) + '°' : '–'}` : 'No shots yet') +
        card('Improvement', su.n > 1 && sg.n > 1 ? fmt((1 - sg.sd / su.sd) * 100, 0) + '%' : '–', 'Percent drop in landing spread');
      const v = $('#test-verdict');
      if (sg.n < 3) {
        v.className = 'verdict wait';
        v.textContent = 'Enter at least 3 guided shots to see whether the modification meets its goal.';
        return;
      }
      const passSD = sg.sd < 3;
      const passHalf = su.n > 1 ? sg.sd <= su.sd * 0.5 : true;
      const passAngle = sga.n ? ga.every((a) => Math.abs(a - 38) <= 3) : false;
      const ok = passSD && passHalf;
      v.className = 'verdict ' + (ok ? 'pass' : 'fail');
      v.textContent = (ok ? 'Goal met. ' : 'Goal not met yet. ') +
        `Guided SD ${fmt(sg.sd, 2)} m (${passSD ? 'under' : 'over'} 3 m)` +
        (su.n > 1 ? `, ${fmt((sg.sd / su.sd) * 100, 0)}% of the unguided spread` : '') +
        `. Guided angles ${passAngle ? 'all within' : 'not all within'} ±3° of 38°.`;
    }
    tb.addEventListener('input', (e) => {
      const t = e.target;
      if (!t.dataset.k) return;
      const v = t.value.trim();
      const bad = v !== '' && !(parseFloat(v) > 0 && /^\d*\.?\d*$/.test(v));
      t.setAttribute('aria-invalid', bad ? 'true' : 'false');
      data[+t.dataset.i][t.dataset.k] = bad ? '' : v;
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (err) { /* storage unavailable */ }
      update();
    });
    $('#test-reset').addEventListener('click', () => {
      data = defaults();
      try { localStorage.removeItem(KEY); } catch (err) { /* ignore */ }
      $$('input', tb).forEach((inp) => { inp.value = data[+inp.dataset.i][inp.dataset.k]; inp.setAttribute('aria-invalid', 'false'); });
      update();
    });
    update();
  }

  /* ---------------- Flight moments ---------------- */
  function initMoments() {
    const canvas = $('#moment-canvas');
    const slider = $('#moment-t');
    const out = $('#moment-t-out');
    const g = 9.81, X = 1.6, TH = 38;
    const F = WB.flight(X, TH, g);
    const m = WB.LAUNCHER.m, k = WB.LAUNCHER.k;
    const Etot = 0.5 * k * X * X;
    const RELEASE = -0.15;
    const stops = [RELEASE, 0.012, 0.5, 1];
    let view;

    const colors = { eg: css('--eg'), ek: css('--ek'), eel: css('--eel') };

    function state(s) {
      if (s < 0) {
        const f = (s - RELEASE) / -RELEASE; // 0 at full draw, 1 at band rest
        const stretch = X * (1 - f);
        const Eel = 0.5 * k * stretch * stretch;
        return { phase: 'launch', stretch, Eel, Ek: Etot - Eel, Eg: 0, t: 0, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 } };
      }
      const t = s * F.T;
      const pos = F.pos(t), vel = F.vel(t);
      const Eg = m * g * Math.max(0, pos.y);
      return { phase: s >= 0.999 ? 'ground' : 'flight', Eel: 0, Ek: Etot - Eg, Eg, t, pos, vel };
    }

    function drawCanvas(st, s) {
      view = view || fitCanvas(canvas, 960);
      const { ctx, W, H } = view;
      ctx.clearRect(0, 0, W, H);
      const gx = 70, gy = H - 70;
      const sc = (W - 140) / F.R;
      // sky + ground
      ctx.fillStyle = 'oklch(0.975 0.006 185)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'oklch(0.89 0.04 182)'; ctx.fillRect(0, gy, W, H - gy);
      ctx.strokeStyle = 'oklch(0.36 0.02 190)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      // path
      ctx.setLineDash([6, 7]); ctx.strokeStyle = 'oklch(0.55 0.095 180)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const p = F.pos((i / 80) * F.T); const x = gx + p.x * sc, y = gy - p.y * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
      // H and R annotations
      const peak = F.pos(F.T / 2);
      ctx.strokeStyle = 'oklch(0.50 0.018 190)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx + peak.x * sc, gy); ctx.lineTo(gx + peak.x * sc, gy - peak.y * sc); ctx.stroke();
      ctx.fillStyle = 'oklch(0.36 0.02 190)'; ctx.font = '600 17px Archivo, Arial';
      ctx.fillText(`H = ${fmt(F.H, 1)} m`, gx + peak.x * sc + 8, gy - peak.y * sc * 0.5);
      ctx.fillText(`R = ${fmt(F.R, 1)} m`, gx + F.R * sc * 0.5 - 40, gy + 30);
      // launcher (simple)
      ctx.strokeStyle = 'oklch(0.29 0.056 185)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 46); ctx.stroke();
      const railL = 60;
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx, gy - 40); ctx.lineTo(gx - railL * Math.cos(TH * DEG), gy - 40 + railL * Math.sin(TH * DEG)); ctx.stroke();
      // balloon position
      let bx, by;
      if (st.phase === 'launch') {
        const back = (st.stretch / X) * railL * 0.9;
        bx = gx - back * Math.cos(TH * DEG); by = gy - 40 + back * Math.sin(TH * DEG);
        ctx.strokeStyle = 'oklch(0.72 0.09 180)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(gx, gy - 46); ctx.lineTo(bx, by); ctx.stroke();
      } else {
        bx = gx + st.pos.x * sc; by = gy - st.pos.y * sc - 40 * (1 - Math.min(1, s * 25));
      }
      ctx.fillStyle = css('--balloon');
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'white'; ctx.lineWidth = 2; ctx.stroke();
      // velocity vectors
      if (st.phase !== 'launch') {
        const vs = 3.2;
        arrow(ctx, bx, by, bx + st.vel.x * vs, by, colors.ek, 2.5);
        if (Math.abs(st.vel.y) > 0.4) arrow(ctx, bx, by, bx, by - st.vel.y * vs, colors.ek, 2.5);
        ctx.fillStyle = colors.ek; ctx.font = '600 15px Archivo, Arial';
        ctx.fillText(`vx ${fmt(st.vel.x, 1)}`, bx + st.vel.x * vs + 6, by + 5);
        if (Math.abs(st.vel.y) > 0.4) ctx.fillText(`v_y ${fmt(st.vel.y, 1)} m/s`, bx + 8, by - st.vel.y * vs + (st.vel.y > 0 ? -4 : 16));
      }
    }

    function drawEnergy(st) {
      const svg = $('#energy-svg');
      svg.innerHTML = '';
      const base = 160, top = 24, hmax = base - top;
      for (let i = 1; i <= 3; i++) el('line', { x1: 20, x2: 205, y1: base - (hmax * i) / 3, y2: base - (hmax * i) / 3, stroke: 'oklch(0.80 0.01 185)', 'stroke-dasharray': '6 5' }, svg);
      el('line', { x1: 20, x2: 205, y1: base, y2: base, stroke: 'oklch(0.50 0.018 190)', 'stroke-width': 2 }, svg);
      const bars = [['E', 'g', st.Eg, colors.eg], ['E', 'k', st.Ek, colors.ek], ['E', 'el', st.Eel, colors.eel]];
      bars.forEach(([E, sub, val, col], i) => {
        const x = 32 + i * 60, h = Math.max(3, (val / Etot) * hmax);
        el('rect', { x, y: base - h, width: 40, height: h, rx: 3, fill: col }, svg);
        const t = el('text', { x: x + 20, y: base + 22, 'text-anchor': 'middle', 'font-family': 'Archivo, Arial', 'font-size': 17, 'font-weight': 700, fill: 'oklch(0.19 0.02 190)' }, svg);
        t.innerHTML = `${E}<tspan baseline-shift="sub" font-size="11">${sub}</tspan>`;
        const v = el('text', { x: x + 20, y: base - h - 6, 'text-anchor': 'middle', 'font-family': 'Archivo, Arial', 'font-size': 11, fill: 'oklch(0.36 0.02 190)' }, svg);
        v.textContent = `${fmt(val, 0)} J`;
      });
    }

    function drawFBD(st) {
      const svg = $('#fbd-svg');
      svg.innerHTML = '';
      const defs = el('defs', {}, svg);
      [['fa-r', css('--eel')], ['fa-k', css('--eg')], ['fa-t', css('--teal-600')]].forEach(([id, c]) => {
        const mk = el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
        el('path', { d: 'M0 0L10 5L0 10z', fill: c }, mk);
      });
      const c = { x: 100, y: 95 };
      const txt = (x, y, html, col, anchor = 'start') => { const t = el('text', { x, y, 'font-family': 'Archivo, Arial', 'font-size': 14, 'font-weight': 700, fill: col, 'text-anchor': anchor }, svg); t.innerHTML = html; };
      if (st.phase === 'launch') {
        const L = 75;
        el('line', { x1: c.x, y1: c.y, x2: c.x + Math.cos(TH * DEG) * L, y2: c.y - Math.sin(TH * DEG) * L, stroke: css('--eel'), 'stroke-width': 3, 'marker-end': 'url(#fa-r)' }, svg);
        txt(c.x + Math.cos(TH * DEG) * L - 4, c.y - Math.sin(TH * DEG) * L - 8, `F<tspan baseline-shift="sub" font-size="10">el</tspan> = kx = ${fmt(k * st.stretch, 0)} N`, css('--eel'), 'middle');
        el('line', { x1: c.x, y1: c.y, x2: c.x, y2: c.y + 22, stroke: css('--eg'), 'stroke-width': 3, 'marker-end': 'url(#fa-k)' }, svg);
        txt(c.x + 8, c.y + 32, `F<tspan baseline-shift="sub" font-size="10">g</tspan> = ${fmt(m * g, 1)} N`, css('--eg'));
        txt(10, 190, 'Rail normal force not shown', 'oklch(0.50 0.018 190)');
        svg.lastChild.setAttribute('font-size', 10); svg.lastChild.setAttribute('font-weight', 500);
      } else {
        const L = 60;
        el('line', { x1: c.x, y1: c.y, x2: c.x, y2: c.y + L, stroke: css('--eg'), 'stroke-width': 3, 'marker-end': 'url(#fa-k)' }, svg);
        txt(c.x + 10, c.y + L - 6, `F<tspan baseline-shift="sub" font-size="10">g</tspan> = mg = ${fmt(m * g, 2)} N`, css('--eg'));
        if (st.phase === 'ground') {
          el('line', { x1: c.x, y1: c.y, x2: c.x, y2: c.y - 70, stroke: css('--teal-600'), 'stroke-width': 3, 'stroke-dasharray': '6 4', 'marker-end': 'url(#fa-t)' }, svg);
          txt(c.x + 10, c.y - 56, 'F<tspan baseline-shift="sub" font-size="10">N</tspan> (during impact)', css('--teal-600'));
        }
      }
      el('circle', { cx: c.x, cy: c.y, r: 11, fill: css('--balloon') }, svg);
    }

    function describe(st, s) {
      const pct = (v) => fmt((v / Etot) * 100, 0) + '%';
      if (st.phase === 'launch' && s <= RELEASE + 0.001) return `<p><strong>At release.</strong> The bands are stretched x = 1.60 m, so all ${fmt(Etot, 0)} J is elastic: E<sub>el</sub> = ½kx². The band force kx = ${fmt(k * X, 0)} N is about ${fmt((k * X) / (m * g), 0)} times the balloon's weight, which is why the launch is nearly straight along the rail.</p>`;
      if (st.phase === 'launch') return `<p><strong>Bands returning.</strong> E<sub>el</sub> ${pct(st.Eel)}, E<sub>k</sub> ${pct(st.Ek)}. The band impulse is building the balloon's momentum toward p = mv0 = ${fmt(m * F.v, 1)} kg·m/s.</p>`;
      if (st.phase === 'ground') return `<p><strong>Reaches the ground</strong> after ${fmt(F.T, 2)} s at ${fmt(F.R, 1)} m. Height is back to zero, so E<sub>g</sub> is zero and E<sub>k</sub> is back to the full ${fmt(Etot, 0)} J (no drag). During impact the ground pushes up with a normal force much larger than F<sub>g</sub> and stops the balloon.</p>`;
      if (Math.abs(s - 0.5) < 0.012) return `<p><strong>Highest point,</strong> H = ${fmt(F.H, 1)} m at t = ${fmt(F.T / 2, 2)} s. v<sub>y</sub> = 0, but v<sub>x</sub> is still ${fmt(F.vx, 1)} m/s, so E<sub>k</sub> = ½mv<sub>x</sub>² = ${fmt(st.Ek, 0)} J (${pct(st.Ek)}) is <em>not</em> zero. Our lab sheet drew E<sub>k</sub> near zero here; this is the corrected graph. E<sub>g</sub> = mgH = ${fmt(st.Eg, 0)} J.</p>`;
      return `<p><strong>In flight,</strong> t = ${fmt(st.t, 2)} s. Only gravity acts, so v<sub>x</sub> stays ${fmt(F.vx, 1)} m/s while v<sub>y</sub> = ${fmt(st.vel.y, 1)} m/s changes at −9.81 m/s². E<sub>g</sub> ${pct(st.Eg)}, E<sub>k</sub> ${pct(st.Ek)}, and the total stays ${fmt(Etot, 0)} J.</p>`;
    }

    function render() {
      const s = parseFloat(slider.value);
      const st = state(s);
      drawCanvas(st, s);
      drawEnergy(st);
      drawFBD(st);
      $('#moment-text').innerHTML = describe(st, s);
      out.textContent = s < 0 ? (s <= RELEASE + 0.001 ? 'release' : 'in launcher') : `${fmt(s * F.T, 2)} s`;
      $$('[data-moment]').forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(stops[+b.dataset.moment] - s) < 0.006)));
    }
    slider.addEventListener('input', render);
    $$('[data-moment]').forEach((b) => b.addEventListener('click', () => {
      const target = stops[+b.dataset.moment];
      const start = parseFloat(slider.value);
      if (reduceMotion) { slider.value = target; render(); return; }
      const t0 = performance.now(), dur = 650;
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - p, 4);
        slider.value = start + (target - start) * e;
        render();
        if (p < 1) requestAnimationFrame(step); else { slider.value = target; render(); }
      };
      requestAnimationFrame(step);
    }));
    window.addEventListener('resize', () => { view = null; render(); });
    render();
  }

  /* ---------------- Blueprint highlighting ---------------- */
  function initBlueprint() {
    const sheet = $('#bp-sheet');
    const legend = $('#bp-legend');
    let active = null;
    function setActive(n) {
      active = active === n ? null : n;
      sheet.classList.toggle('bp-sheet-dim', !!active);
      $$('.bp-part, .bp-callout', sheet).forEach((p) => p.classList.toggle('on', p.dataset.part === active));
      $$('button', legend).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === active)));
    }
    legend.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setActive(b.dataset.part); });
    sheet.addEventListener('click', (e) => {
      const c = e.target.closest('.bp-callout');
      if (c) {
        setActive(c.dataset.part);
        const b = $(`button[data-part="${c.dataset.part}"]`, legend);
        if (b && active) b.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  }

  /* ---------------- Lofi model ---------------- */
  function initLofi() {
    const svg = $('#lofi-svg');
    const aIn = $('#lofi-angle-in'), pIn = $('#lofi-pin-in'), pinOn = $('#lofi-pin-on');
    const P = { x: 610, y: 160 };   // rail pivot
    const BASE = 430;
    const RAIL = 340;                // px
    const PXCM = 1.5;                // px per cm along rail
    const col = { line: 'oklch(0.93 0.02 185)', dim: 'oklch(0.85 0.04 185 / 0.5)', hv: 'oklch(0.87 0.17 95)', band: 'oklch(0.72 0.09 180)', bal: 'oklch(0.62 0.21 27)' };
    let theta = 38, pull = 160, pin = 160, phi = 0, omega = 0, lastTheta = 38;
    let anim = null;

    // static layer
    const bg = el('g', {}, svg);
    el('rect', { x: 0, y: 0, width: 800, height: 460, fill: 'oklch(0.20 0.04 188)' }, bg);
    el('line', { x1: 30, y1: BASE, x2: 770, y2: BASE, stroke: col.line, 'stroke-width': 3 }, bg);
    el('rect', { x: 120, y: BASE, width: 560, height: 14, fill: 'oklch(0.93 0.02 185 / 0.12)', stroke: col.line, 'stroke-width': 1.5 }, bg);
    const lbl = (x, y, t, c = col.dim, size = 12) => { const e = el('text', { x, y, fill: c, 'font-family': 'Archivo, Arial', 'font-size': size }, bg); e.textContent = t; return e; };
    lbl(126, BASE + 32, 'foam board base');
    el('rect', { x: P.x - 6, y: 60, width: 12, height: BASE - 60, fill: 'oklch(0.93 0.02 185 / 0.12)', stroke: col.line, 'stroke-width': 1.5 }, bg);
    lbl(P.x + 14, 76, 'pencil pole');

    const dyn = el('g', {}, svg);
    function draw() {
      dyn.innerHTML = '';
      const c = Math.cos(theta * DEG), s = Math.sin(theta * DEG);
      const d = { x: -c, y: s };               // along rail, back-down
      const n = { x: s, y: c };                // perpendicular, down-forward
      const back = { x: P.x + d.x * RAIL, y: P.y + d.y * RAIL };
      // back leg
      el('line', { x1: back.x, y1: back.y, x2: back.x, y2: BASE, stroke: col.dim, 'stroke-width': 3, 'stroke-dasharray': '5 5' }, dyn);
      // rail
      el('line', { x1: P.x, y1: P.y, x2: back.x, y2: back.y, stroke: col.line, 'stroke-width': 10, 'stroke-linecap': 'round' }, dyn);
      el('line', { x1: P.x, y1: P.y, x2: back.x, y2: back.y, stroke: 'oklch(0.20 0.04 188)', 'stroke-width': 6, 'stroke-linecap': 'round' }, dyn);
      // scale ticks + holes
      for (let cm = 0; cm <= 220; cm += 10) {
        const p = { x: P.x + d.x * cm * PXCM, y: P.y + d.y * cm * PXCM };
        const len = cm % 50 === 0 ? 12 : 6;
        el('line', { x1: p.x - n.x * 6, y1: p.y - n.y * 6, x2: p.x - n.x * (6 + len), y2: p.y - n.y * (6 + len), stroke: col.dim, 'stroke-width': 1 }, dyn);
      }
      for (let cm = 150; cm <= 200; cm += 5) {
        const p = { x: P.x + d.x * cm * PXCM, y: P.y + d.y * cm * PXCM };
        el('circle', { cx: p.x, cy: p.y, r: 2.2, fill: col.dim }, dyn);
      }
      // stop pin
      if (pinOn.checked) {
        const p = { x: P.x + d.x * pin * PXCM, y: P.y + d.y * pin * PXCM };
        const pinG = el('g', {}, dyn);
        el('line', { x1: p.x + n.x * 10, y1: p.y + n.y * 10, x2: p.x - n.x * 22, y2: p.y - n.y * 22, stroke: col.hv, 'stroke-width': 4, 'stroke-linecap': 'round' }, pinG);
        el('circle', { cx: p.x - n.x * 24, cy: p.y - n.y * 24, r: 5, fill: col.hv }, pinG);
        const t = el('text', { x: p.x - n.x * 40, y: p.y - n.y * 40, fill: col.hv, 'font-family': 'Archivo, Arial', 'font-size': 12, 'font-weight': 700, 'text-anchor': 'middle' }, dyn);
        t.textContent = `pin ${pin}`;
      }
      // quadrant
      const R = 78;
      let dpath = `M${P.x} ${P.y}`;
      for (let a = 0; a <= 90; a += 3) {
        const v = { x: n.x * Math.cos(a * DEG) + d.x * Math.sin(a * DEG), y: n.y * Math.cos(a * DEG) + d.y * Math.sin(a * DEG) };
        dpath += ` L${P.x + v.x * R} ${P.y + v.y * R}`;
      }
      el('path', { d: dpath + 'Z', fill: 'oklch(0.87 0.17 95 / 0.15)', stroke: col.hv, 'stroke-width': 1.5 }, dyn);
      for (let a = 0; a <= 90; a += 5) {
        const v = { x: n.x * Math.cos(a * DEG) + d.x * Math.sin(a * DEG), y: n.y * Math.cos(a * DEG) + d.y * Math.sin(a * DEG) };
        const L = a % 10 === 0 ? 12 : 6;
        el('line', { x1: P.x + v.x * (R - L), y1: P.y + v.y * (R - L), x2: P.x + v.x * R, y2: P.y + v.y * R, stroke: col.hv, 'stroke-width': 1 }, dyn);
        if (a % 20 === 0 && a > 0 && a < 90) {
          const t = el('text', { x: P.x + v.x * (R - 22), y: P.y + v.y * (R - 22) + 4, fill: col.hv, 'font-family': 'Archivo, Arial', 'font-size': 10.5, 'text-anchor': 'middle' }, dyn);
          t.textContent = a;
        }
      }
      // plumb bob (angle phi from vertical)
      const bl = R + 14;
      const bob = { x: P.x + Math.sin(phi * DEG) * bl, y: P.y + Math.cos(phi * DEG) * bl };
      el('line', { x1: P.x, y1: P.y, x2: bob.x, y2: bob.y, stroke: col.line, 'stroke-width': 1.5 }, dyn);
      el('circle', { cx: bob.x, cy: bob.y + 6, r: 7, fill: 'oklch(0.93 0.02 185 / 0.2)', stroke: col.line, 'stroke-width': 1.5 }, dyn);
      el('circle', { cx: P.x, cy: P.y, r: 5, fill: col.hv }, dyn);
      // bands + carriage
      const cp = { x: P.x + d.x * pull * PXCM, y: P.y + d.y * pull * PXCM };
      el('path', { d: `M${P.x} 64 Q ${(P.x + cp.x) / 2 + 20} ${(64 + cp.y) / 2 - 30} ${cp.x} ${cp.y - 12}`, fill: 'none', stroke: col.band, 'stroke-width': 4, 'stroke-linecap': 'round' }, dyn);
      el('rect', { x: cp.x - 16, y: cp.y - 9, width: 32, height: 12, rx: 2, fill: 'oklch(0.93 0.02 185 / 0.25)', stroke: col.line, 'stroke-width': 1.5, transform: `rotate(${-theta} ${cp.x} ${cp.y})` }, dyn);
      const ball = el('circle', { cx: cp.x - n.x * 22, cy: cp.y - n.y * 22, r: 15, fill: col.bal, stroke: col.line, 'stroke-width': 1.5, style: 'cursor:grab', 'data-drag': 'pouch' }, dyn);
      ball.setAttribute('tabindex', '-1');
      // back handle
      el('circle', { cx: back.x, cy: back.y, r: 14, fill: 'oklch(0.87 0.17 95 / 0.25)', stroke: col.hv, 'stroke-width': 2, style: 'cursor:ns-resize', 'data-drag': 'rail' }, dyn);
      const ht = el('text', { x: back.x, y: back.y + 34, fill: col.hv, 'font-family': 'Archivo, Arial', 'font-size': 11.5, 'font-weight': 700, 'text-anchor': 'middle' }, dyn);
      ht.textContent = 'drag to tilt';
      // readouts
      const reading = theta + phi;
      $('#lofi-angle').textContent = `${fmt(reading, Math.abs(phi) > 0.3 ? 1 : 0)}°${Math.abs(phi) > 0.3 ? ' (settling)' : ''}`;
      $('#lofi-pull').textContent = `${fmt(pull, 0)} cm${pinOn.checked && Math.abs(pull - pin) < 0.5 ? ' · pinned' : ''}`;
      $('#lofi-range').textContent = `${fmt(WB.range(pull / 100, theta, 9.81), 1)} m`;
      $('#lofi-angle-o').textContent = `${theta}°`;
      $('#lofi-pin-o').textContent = `${pin} cm`;
    }

    function swing() {
      if (anim || reduceMotion) { if (reduceMotion) { phi = 0; draw(); } return; }
      let last = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.033, (now - last) / 1000); last = now;
        // damped pendulum: phi'' = -(g/L) sin(phi) - b phi'
        const alpha = -(9.81 / 0.25) * Math.sin(phi * DEG) / DEG - 2.2 * omega;
        omega += alpha * dt; phi += omega * dt;
        draw();
        if (Math.abs(phi) < 0.05 && Math.abs(omega) < 0.3) { phi = 0; omega = 0; anim = null; draw(); return; }
        anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    }
    function setTheta(t) {
      t = Math.round(Math.min(60, Math.max(20, t)));
      if (t === theta) return;
      phi += (t - theta) * 0.7; // pivot friction drags the bob, then gravity pulls it back
      lastTheta = theta; theta = t; aIn.value = t;
      draw(); swing();
    }
    function setPull(v) {
      const max = pinOn.checked ? pin : 215;
      const wasBelow = pull < max - 0.5;
      pull = Math.min(max, Math.max(0, v));
      if (pinOn.checked && wasBelow && pull >= max - 0.5) {
        const pinEl = dyn.querySelector('text');
        if (pinEl) { pinEl.classList.remove('snap-flash'); void pinEl.getBBox(); pinEl.classList.add('snap-flash'); }
      }
      draw();
    }

    aIn.addEventListener('input', () => setTheta(+aIn.value));
    pIn.addEventListener('input', () => { pin = +pIn.value; if (pinOn.checked) pull = pin; draw(); });
    pinOn.addEventListener('change', () => { if (pinOn.checked) pull = Math.min(pull, pin); pIn.disabled = !pinOn.checked; draw(); });

    let drag = null;
    const toSvg = (e) => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    };
    svg.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('[data-drag]');
      if (!t) return;
      drag = t.dataset.drag; svg.setPointerCapture(e.pointerId); e.preventDefault();
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = toSvg(e);
      if (drag === 'rail') {
        const ang = Math.atan2(p.y - P.y, P.x - p.x) / DEG;
        setTheta(ang);
      } else {
        const c = Math.cos(theta * DEG), s = Math.sin(theta * DEG);
        const along = (p.x - P.x) * -c + (p.y - P.y) * s;
        setPull(along / PXCM);
      }
    });
    const end = () => { drag = null; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    draw();
  }

  /* ---------------- Error budget ---------------- */
  function initBudget() {
    const ids = ['angle', 'pull', 'dtheta', 'dx'];
    const inp = Object.fromEntries(ids.map((i) => [i, $('#b-' + i)]));
    const planet = $('#b-planet');
    const canvas = $('#budget-chart');
    let view;
    const presets = { hand: { dtheta: 5, dx: 7 }, guided: { dtheta: 0.8, dx: 1 } };
    function applyPreset(p) {
      inp.dtheta.value = presets[p].dtheta; inp.dx.value = presets[p].dx;
      $('#b-preset-hand').setAttribute('aria-pressed', String(p === 'hand'));
      $('#b-preset-guided').setAttribute('aria-pressed', String(p === 'guided'));
      update();
    }
    $('#b-preset-hand').addEventListener('click', () => applyPreset('hand'));
    $('#b-preset-guided').addEventListener('click', () => applyPreset('guided'));

    function chart(x, th, g, dth, dx) {
      view = view || fitCanvas(canvas, 900);
      const { ctx, W, H } = view;
      ctx.clearRect(0, 0, W, H);
      const pad = { l: 64, r: 20, t: 20, b: 46 };
      const fA = (a) => WB.errorBudget(x, a, g, dth, dx);
      let ymax = 0;
      for (let a = 10; a <= 80; a += 1) { const e = fA(a); ymax = Math.max(ymax, e.fromAngle, e.fromPull, e.rss); }
      ymax = ymax > 0 ? ymax * 1.1 : 1;
      const X = (a) => pad.l + ((a - 10) / 70) * (W - pad.l - pad.r);
      const Y = (v) => H - pad.b - (v / ymax) * (H - pad.t - pad.b);
      ctx.font = '500 15px Archivo, Arial'; ctx.fillStyle = 'oklch(0.36 0.02 190)'; ctx.strokeStyle = 'oklch(0.89 0.01 185)'; ctx.lineWidth = 1;
      const step = niceStep(ymax / 4);
      for (let v = 0; v <= ymax; v += step) {
        ctx.beginPath(); ctx.moveTo(pad.l, Y(v)); ctx.lineTo(W - pad.r, Y(v)); ctx.stroke();
        ctx.textAlign = 'right'; ctx.fillText(fmt(v, step < 1 ? 1 : 0) + ' m', pad.l - 8, Y(v) + 5);
      }
      ctx.textAlign = 'center';
      for (let a = 10; a <= 80; a += 10) ctx.fillText(a + '°', X(a), H - pad.b + 22);
      ctx.fillText('launch angle θ', X(45), H - 4);
      // 45 marker
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'oklch(0.78 0.015 185)';
      ctx.beginPath(); ctx.moveTo(X(45), pad.t); ctx.lineTo(X(45), H - pad.b); ctx.stroke(); ctx.setLineDash([]);
      const line = (fn, color, dash) => {
        ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.setLineDash(dash || []);
        ctx.beginPath();
        for (let a = 10; a <= 80; a += 0.5) { const y = Y(fn(fA(a))); a === 10 ? ctx.moveTo(X(a), y) : ctx.lineTo(X(a), y); }
        ctx.stroke(); ctx.setLineDash([]);
      };
      line((e) => e.rss, 'oklch(0.29 0.056 185)', [7, 6]);
      line((e) => e.fromAngle, css('--ek'));
      line((e) => e.fromPull, css('--eel'));
      // current marker
      const cur = fA(th);
      ctx.strokeStyle = 'oklch(0.19 0.02 190)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(X(th), pad.t); ctx.lineTo(X(th), H - pad.b); ctx.stroke();
      [[cur.fromAngle, css('--ek')], [cur.fromPull, css('--eel')], [cur.rss, 'oklch(0.29 0.056 185)']].forEach(([v, c]) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(th), Y(v), 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'white'; ctx.lineWidth = 2; ctx.stroke();
      });
      // labels
      ctx.font = '700 15px Archivo, Arial'; ctx.textAlign = 'left';
      const lab = (a, fn, text, c) => { const v = fn(fA(a)); ctx.fillStyle = c; ctx.fillText(text, X(a) + 6, Y(v) - 8); };
      lab(14, (e) => e.fromAngle, 'from angle', css('--ek'));
      lab(66, (e) => e.fromPull, 'from pullback', css('--eel'));
      lab(70, (e) => e.rss, 'combined', 'oklch(0.29 0.056 185)');
    }
    function niceStep(v) { const p = Math.pow(10, Math.floor(Math.log10(v || 1))); const n = v / p; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p; }

    function update() {
      const th = +inp.angle.value, x = +inp.pull.value, dth = +inp.dtheta.value, dx = +inp.dx.value / 100;
      const g = WB.PLANETS[planet.value].g;
      $('#b-angle-o').textContent = `${th}°`;
      $('#b-pull-o').textContent = `${fmt(x, 2)} m`;
      $('#b-dtheta-o').textContent = `±${fmt(dth, 1)}°`;
      $('#b-dx-o').textContent = `±${fmt(dx * 100, 1)} cm`;
      const e = WB.errorBudget(x, th, g, dth, dx);
      $('#b-R').textContent = `${fmt(e.R, 1)} m`;
      $('#b-rss').textContent = `±${fmt(e.rss, 2)} m`;
      $('#b-rss-pct').textContent = `${fmt((e.rss / e.R) * 100, 1)}% of range`;
      $('#b-worst').textContent = `±${fmt(e.worst, 2)} m`;
      const tot = e.fromAngle + e.fromPull;
      $('#b-winner').textContent = tot === 0 ? 'None' : e.fromPull >= e.fromAngle ? `Pullback (${fmt((e.fromPull / tot) * 100, 0)}%)` : `Angle (${fmt((e.fromAngle / tot) * 100, 0)}%)`;
      const mx = Math.max(e.worst, 1e-9);
      $('#b-bar-a').style.transform = `scaleX(${e.fromAngle / mx})`;
      $('#b-bar-x').style.transform = `scaleX(${e.fromPull / mx})`;
      $('#b-bar-t').style.transform = `scaleX(${e.rss / mx})`;
      $('#b-a').textContent = `±${fmt(e.fromAngle, 2)} m`;
      $('#b-x').textContent = `±${fmt(e.fromPull, 2)} m`;
      $('#b-t').textContent = `±${fmt(e.rss, 2)} m`;
      // crossover angles where angle error equals pullback error: |cot 2θ|·δθ = δx/x
      const ratio = (dx / x) / (dth * DEG);
      let insight;
      if (dth === 0 || dx === 0) insight = 'Set both errors above zero to compare them.';
      else {
        const twoTheta = Math.atan(1 / ratio) / DEG; // cot(2θ)=ratio
        const lo = twoTheta / 2, hi = 90 - twoTheta / 2;
        insight = `With these error sizes, pullback error matters more between ${fmt(lo, 0)}° and ${fmt(hi, 0)}°, and angle error matters more outside that window. Near 45° the angle curve drops to zero because sin 2θ is at its peak, so a small tilt barely changes the range. That is why pullback had the biggest effect in our lab (analysis question 1).`;
      }
      $('#budget-insight').textContent = insight;
      chart(x, th, g, dth, dx);
    }
    [...Object.values(inp), planet].forEach((i) => i.addEventListener('input', () => {
      if (i === inp.dtheta || i === inp.dx) { $('#b-preset-hand').setAttribute('aria-pressed', 'false'); $('#b-preset-guided').setAttribute('aria-pressed', 'false'); }
      update();
    }));
    window.addEventListener('resize', () => { view = null; update(); });
    update();
  }

  /* ---------------- Assumptions ---------------- */
  function initAssumptions() {
    const diam = $('#d-diam'), ang = $('#d-ang'), canvas = $('#drag-canvas');
    let view;
    function drag() {
      const d = +diam.value / 100, a = +ang.value, x = 1.6, g = 9.81;
      $('#d-diam-o').textContent = `${diam.value} cm`;
      $('#d-ang-o').textContent = `${a}°`;
      const ideal = WB.flight(x, a, g);
      const real = WB.flightWithDrag(x, a, g, { diameter: d });
      $('#d-nodrag').textContent = `${fmt(ideal.R, 1)} m`;
      $('#d-drag').textContent = `${fmt(real.R, 1)} m`;
      $('#d-ratio').textContent = `${fmt(real.dragAtLaunch, 2)} N : ${fmt(real.weight, 2)} N`;
      $('#d-note').textContent = `Drag shortens the throw by ${fmt((1 - real.R / ideal.R) * 100, 0)}%. Our real launches came up short of the no-drag prediction too, which fits. A same-size balloon gets about the same drag every shot, so this mostly shifts all landings rather than spreading them out.`;
      view = view || fitCanvas(canvas, 800);
      const { ctx, W, H } = view;
      ctx.clearRect(0, 0, W, H);
      const pad = 30, gy = H - 34;
      const sc = Math.min((W - 2 * pad) / ideal.R, (gy - 30) / ideal.H);
      ctx.strokeStyle = 'oklch(0.36 0.02 190)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      ctx.setLineDash([7, 6]); ctx.strokeStyle = css('--teal-600'); ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const p = ideal.pos((i / 80) * ideal.T); const X = pad + p.x * sc, Y = gy - p.y * sc; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = css('--balloon'); ctx.lineWidth = 3; ctx.beginPath();
      real.pts.forEach((p, i) => { const X = pad + p.x * sc, Y = gy - p.y * sc; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.stroke();
      ctx.font = '600 14px Archivo, Arial';
      ctx.fillStyle = css('--teal-800'); ctx.fillText('no drag', pad + ideal.R * sc - 60, gy - 10);
      ctx.fillStyle = css('--balloon-deep'); ctx.fillText('with drag', pad + real.R * sc - 76, gy + 22);
    }
    [diam, ang].forEach((i) => i.addEventListener('input', drag));
    window.addEventListener('resize', () => { view = null; drag(); });
    drag();

    const pm = $('#p-mass');
    function pouch() {
      const mp = +pm.value / 1000, m = WB.LAUNCHER.m, k = WB.LAUNCHER.k, x = 1.6;
      $('#p-mass-o').textContent = `${pm.value} g`;
      const v0 = x * Math.sqrt(k / m), v1 = x * Math.sqrt(k / (m + mp));
      $('#p-v0').textContent = `${fmt(v0, 1)} m/s`;
      $('#p-v1').textContent = `${fmt(v1, 1)} m/s`;
      $('#p-dr').textContent = `−${fmt((1 - (v1 * v1) / (v0 * v0)) * 100, 1)}%`;
    }
    pm.addEventListener('input', pouch);
    pouch();
  }

  /* ---------------- Hero animation ---------------- */
  function initHero() {
    const canvas = $('#hero-canvas');
    let view;
    const shots = [];
    const landed = [];
    const traces = [];
    let lastLaunch = 0, n = 0;
    const g = 9.81, setX = 1.52, setA = 55;
    for (let i = 0; i < 24; i++) {
      const mode = i % 2 ? 'guided' : 'unguided';
      const p = WB.perturb(setX, setA, mode);
      const f = WB.flight(p.pull, p.angle, g);
      landed.push({ mode, R: f.R });
      if (i >= 6) traces.push({ mode, f });
    }
    function resize() { view = fitCanvas(canvas, 800); }
    function frame(now) {
      if (!view) resize();
      const { ctx, W, H } = view;
      const gy = H - 70, ox = 40;
      const sc = (W - 90) / 66;
      ctx.clearRect(0, 0, W, H);
      // ground
      ctx.strokeStyle = 'oklch(0.86 0.03 185 / 0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      ctx.fillStyle = 'oklch(0.86 0.03 185 / 0.55)'; ctx.font = '500 12px Archivo, Arial'; ctx.textAlign = 'center';
      for (let m = 0; m <= 60; m += 10) {
        ctx.fillRect(ox + m * sc - 0.5, gy, 1, 7);
        if (m) ctx.fillText(m + ' m', ox + m * sc, gy + 22);
      }
      // target zone
      const ideal = WB.range(setX, setA, g);
      ctx.fillStyle = 'oklch(0.62 0.21 27 / 0.22)';
      ctx.fillRect(ox + (ideal - 3) * sc, gy - 4, 6 * sc, 8);
      // launcher
      ctx.strokeStyle = 'oklch(0.86 0.03 185)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox, gy - 26); ctx.stroke();
      // launch new
      if (!reduceMotion && now - lastLaunch > 520) {
        lastLaunch = now;
        const mode = n % 2 ? 'guided' : 'unguided'; n++;
        const p = WB.perturb(setX, setA, mode);
        shots.push({ mode, f: WB.flight(p.pull, p.angle, g), t0: now });
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        const dur = 1500;
        const prog = Math.min(1, (now - s.t0) / dur);
        const col = s.mode === 'guided' ? 'oklch(0.87 0.17 95' : 'oklch(0.86 0.03 185';
        ctx.strokeStyle = col + (s.mode === 'guided' ? ' / 0.8)' : ' / 0.38)');
        ctx.lineWidth = s.mode === 'guided' ? 2 : 1.4;
        ctx.beginPath();
        const N = 50;
        for (let k = 0; k <= N * prog; k++) {
          const p = s.f.pos((k / N) * s.f.T);
          const X = ox + p.x * sc, Y = gy - p.y * sc;
          k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        }
        ctx.stroke();
        const p = s.f.pos(prog * s.f.T);
        if (prog < 1) {
          ctx.fillStyle = 'oklch(0.62 0.21 27)';
          ctx.beginPath(); ctx.arc(ox + p.x * sc, gy - p.y * sc, 5, 0, Math.PI * 2); ctx.fill();
        } else {
          landed.push({ mode: s.mode, R: s.f.R });
          if (landed.length > 60) landed.shift();
          traces.push(s); if (traces.length > 18) traces.shift();
          shots.splice(i, 1);
        }
      }
      // faint traces of recent completed arcs
      ctx.lineWidth = 1;
      traces.forEach((tr) => {
        ctx.strokeStyle = tr.mode === 'guided' ? 'oklch(0.87 0.17 95 / 0.22)' : 'oklch(0.86 0.03 185 / 0.14)';
        ctx.beginPath();
        for (let k = 0; k <= 40; k++) { const p = tr.f.pos((k / 40) * tr.f.T); const X = ox + p.x * sc, Y = gy - p.y * sc; k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
        ctx.stroke();
      });
      // landing strip
      landed.forEach((l, i) => {
        const guided = l.mode === 'guided';
        ctx.fillStyle = guided ? 'oklch(0.87 0.17 95)' : 'oklch(0.86 0.03 185 / 0.7)';
        const yy = gy + (guided ? 38 : 50) + ((i * 7) % 5) - 2;
        ctx.beginPath(); ctx.arc(ox + l.R * sc, yy, 3.2, 0, Math.PI * 2); ctx.fill();
      });
      if (!reduceMotion) requestAnimationFrame(frame);
    }
    if (reduceMotion) {
      // static: draw a batch of finished trajectories
      frame(0);
    } else requestAnimationFrame(frame);
    window.addEventListener('resize', () => { resize(); if (reduceMotion) frame(0); });
  }

  /* ---------------- Reveal + nav ---------------- */
  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) { items.forEach((i) => i.classList.add('in')); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach((i) => io.observe(i));
    // Safety: never leave content hidden if observers don't fire (print, headless, hidden tabs)
    setTimeout(() => items.forEach((i) => i.classList.add('in')), 2500);
    window.addEventListener('beforeprint', () => items.forEach((i) => i.classList.add('in')));
  }
  function initNav() {
    const links = $$('.topnav a');
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((ents) => ents.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((a) => a.removeAttribute('aria-current'));
        const a = map.get(e.target.id);
        if (a) {
          a.setAttribute('aria-current', 'true');
          const nav = a.parentElement;
          if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: 'auto' });
        }
      }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  function boot() {
    const run = (f) => { try { f(); } catch (err) { console.error(f.name, err); } };
    [initReveal, initNav, initLab, initTestSheet, initMoments, initBlueprint, initLofi, initBudget, initAssumptions, initHero].forEach(run);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else window.addEventListener('DOMContentLoaded', boot);
})();
