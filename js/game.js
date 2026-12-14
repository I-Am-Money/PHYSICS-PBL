/* The accuracy game. Flight path from energy (v0 = x*sqrt(k/m)) and kinematics.
   Every launch gets a random angle and pullback error sized by the launcher mode. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmt = WB.fmt;
  const DEG = WB.DEG;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Earth distances (m). Other planets scale by (9.81/g)^0.7 so each world needs different settings.
  const LEVELS = [
    { name: 'Open field',     D: 40, w: 6,   wall: null,               preview: true,  n: 5, need: 2, tip: 'Splash the target 2 times. You get 5 balloons. Drag the balloon back and let go, or set the two sliders and press Launch.' },
    { name: 'Longer throw',   D: 56, w: 5,   wall: null,               preview: true,  n: 5, need: 2, tip: 'The target is farther away. Pull back more: a bigger stretch stores more energy, so the balloon flies farther.' },
    { name: 'Over the fence', D: 46, w: 5,   wall: { x: 22, h: 12 },   preview: true,  n: 5, need: 2, tip: 'A fence is in the way. Aim steeper so the balloon goes over it, then adjust the pull-back to land on target.' },
    { name: 'Tight target',   D: 50, w: 3,   wall: null,               preview: false, n: 5, need: 3, tip: 'From here on, the predicted path is hidden. Use the Calculate button, which does the physics for you. You need 3 splashes.' },
    { name: 'Fence and far',  D: 64, w: 3.5, wall: { x: 34, h: 14 },   preview: false, n: 5, need: 2, tip: 'Taller fence, farther target. Go steep enough to clear the fence, then pull back far enough to reach the flag.' },
    { name: 'Bullseye',       D: 68, w: 2.5, wall: { x: 48, h: 9 },    preview: false, n: 6, need: 3, tip: 'A tiny target. Hand-held, hitting it is mostly luck. With our guide, it comes down to good settings.' }
  ];

  const SCENES = {
    earth: {
      sky: ['oklch(0.80 0.08 230)', 'oklch(0.93 0.04 210)'], ground: 'oklch(0.62 0.13 140)', groundDark: 'oklch(0.50 0.11 140)',
      far: 'oklch(0.72 0.07 160)', text: 'oklch(0.20 0.03 190)', wall: 'oklch(0.55 0.06 60)', wallName: 'fence'
    },
    moon: {
      sky: ['oklch(0.10 0.01 260)', 'oklch(0.18 0.02 260)'], ground: 'oklch(0.70 0.005 260)', groundDark: 'oklch(0.55 0.005 260)',
      far: 'oklch(0.40 0.005 260)', text: 'oklch(0.95 0 0)', wall: 'oklch(0.58 0.005 260)', wallName: 'crater rim'
    },
    mars: {
      sky: ['oklch(0.72 0.08 60)', 'oklch(0.86 0.06 70)'], ground: 'oklch(0.55 0.14 40)', groundDark: 'oklch(0.45 0.12 38)',
      far: 'oklch(0.62 0.10 45)', text: 'oklch(0.20 0.03 40)', wall: 'oklch(0.42 0.10 35)', wallName: 'rock ridge'
    },
    jupiter: {
      sky: ['oklch(0.78 0.07 70)', 'oklch(0.88 0.04 80)'], ground: 'oklch(0.45 0.03 280)', groundDark: 'oklch(0.36 0.03 280)',
      far: 'oklch(0.66 0.09 50)', text: 'oklch(0.18 0.03 50)', wall: 'oklch(0.55 0.04 280)', wallName: 'antenna mast'
    }
  };

  const canvas = $('#game-canvas');
  const stage = $('#game-stage');
  const banner = $('#game-banner');
  const ui = {
    angle: $('#g-angle'), pull: $('#g-pull'), angleO: $('#g-angle-o'), pullO: $('#g-pull-o'),
    launch: $('#g-launch'), solve: $('#g-solve'), preview: $('#g-preview'), previewLabel: $('#g-preview-label'),
    level: $('#g-level'), hits: $('#g-hits'), need: $('#g-need'), balloons: $('#g-balloons'), levels: $('#g-levels'),
    feedback: $('#g-feedback'), modeNote: $('#mode-note'), log: $('#shot-log tbody'), spread: $('#spread-table tbody')
  };

  const S = {
    planet: 'earth', mode: 'guided', level: 0, angle: 40, pull: 1.5,
    used: 0, hits: 0, phase: 'banner', shots: [], trails: [], everShot: false, flight: null, splash: null, stars: null, done: false
  };

  let view;
  const PB0 = 24, PBM = 40; // pouch drawing: px at rest, px per meter of pull-back
  function resize() { view = WB.fitCanvas(canvas, 1280); stars(); sceneKey = ''; }
  function stars() {
    S.stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.7, r: Math.random() * 1.4 + 0.3 }));
  }

  const g = () => WB.PLANETS[S.planet].g;
  const scaleF = () => Math.pow(9.81 / g(), 0.7);
  function lvl() {
    const L = LEVELS[S.level], f = scaleF();
    return { ...L, D: L.D * f, w: L.w * f, wall: L.wall ? { x: L.wall.x * f, h: L.wall.h * f } : null };
  }

  /* ---------- geometry ---------- */
  function cam() {
    const { W, H } = view;
    const L = lvl();
    const gy = H - 110;
    const ox = 140;
    const worldW = Math.max(L.D + L.w, L.D * 1.32);
    const sc = (W - ox - 50) / worldW;
    return { W, H, gy, ox, sc, LH: 64, worldW };
  }
  // world -> screen, with launch-height offset blended out over the flight (launcher drawn above ground)
  function toScreen(c, x, y, frac) {
    return { x: c.ox + x * c.sc, y: c.gy - y * c.sc - c.LH * (1 - frac) };
  }

  /* ---------- drawing ---------- */
  function drawScene(c) {
    const { ctx } = view;
    const sc = SCENES[S.planet];
    const grd = ctx.createLinearGradient(0, 0, 0, c.gy);
    grd.addColorStop(0, sc.sky[0]); grd.addColorStop(1, sc.sky[1]);
    ctx.fillStyle = grd; ctx.fillRect(0, 0, c.W, c.gy);

    if (S.planet === 'earth') {
      ctx.fillStyle = 'oklch(0.97 0.06 95)'; ctx.beginPath(); ctx.arc(c.W - 420, 100, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'oklch(0.98 0.01 230 / 0.85)';
      [[260, 120, 1], [620, 80, 0.8], [900, 170, 1.1]].forEach(([x, y, s]) => {
        ctx.beginPath(); ctx.ellipse(x, y, 70 * s, 20 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 40 * s, y - 14 * s, 44 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = sc.far;
      ctx.beginPath(); ctx.moveTo(0, c.gy);
      for (let x = 0; x <= c.W; x += 40) ctx.lineTo(x, c.gy - 60 - Math.sin(x / 170) * 28 - Math.sin(x / 63) * 8);
      ctx.lineTo(c.W, c.gy); ctx.fill();
    } else if (S.planet === 'moon') {
      ctx.fillStyle = 'oklch(0.95 0 0)';
      S.stars.forEach((s) => { ctx.globalAlpha = 0.5 + s.r / 3; ctx.beginPath(); ctx.arc(s.x * c.W, s.y * c.gy, s.r, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'oklch(0.60 0.12 240)'; ctx.beginPath(); ctx.arc(c.W - 440, 110, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'oklch(0.65 0.12 150)'; ctx.beginPath(); ctx.ellipse(c.W - 448, 102, 14, 10, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'oklch(0.10 0.01 260 / 0.5)'; ctx.beginPath(); ctx.arc(c.W - 426, 118, 34, -0.6, 2.2); ctx.fill();
      ctx.fillStyle = sc.far;
      ctx.beginPath(); ctx.moveTo(0, c.gy);
      for (let x = 0; x <= c.W; x += 30) ctx.lineTo(x, c.gy - 30 - Math.abs(Math.sin(x / 210)) * 40);
      ctx.lineTo(c.W, c.gy); ctx.fill();
    } else if (S.planet === 'mars') {
      ctx.fillStyle = 'oklch(0.95 0.03 90)'; ctx.beginPath(); ctx.arc(c.W - 420, 110, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sc.far;
      ctx.beginPath(); ctx.moveTo(0, c.gy);
      ctx.lineTo(0, c.gy - 50); ctx.lineTo(180, c.gy - 50); ctx.lineTo(220, c.gy - 110); ctx.lineTo(420, c.gy - 110); ctx.lineTo(470, c.gy - 40);
      ctx.lineTo(780, c.gy - 40); ctx.lineTo(820, c.gy - 90); ctx.lineTo(1000, c.gy - 90); ctx.lineTo(1040, c.gy - 30); ctx.lineTo(c.W, c.gy - 30); ctx.lineTo(c.W, c.gy); ctx.fill();
    } else {
      const bands = ['oklch(0.84 0.05 75)', 'oklch(0.70 0.09 55)', 'oklch(0.88 0.03 85)', 'oklch(0.64 0.10 45)', 'oklch(0.82 0.06 70)', 'oklch(0.74 0.08 60)'];
      const bh = c.gy / bands.length;
      bands.forEach((b, i) => {
        ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(0, i * bh);
        for (let x = 0; x <= c.W; x += 40) ctx.lineTo(x, i * bh + Math.sin(x / 120 + i) * 6);
        ctx.lineTo(c.W, (i + 1) * bh + 6); ctx.lineTo(0, (i + 1) * bh + 6); ctx.fill();
      });
      ctx.fillStyle = 'oklch(0.58 0.15 35)'; ctx.beginPath(); ctx.ellipse(c.W - 300, c.gy * 0.58, 70, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'oklch(0.66 0.13 40)'; ctx.beginPath(); ctx.ellipse(c.W - 300, c.gy * 0.58, 46, 18, 0, 0, Math.PI * 2); ctx.fill();
    }

    // ground
    ctx.fillStyle = sc.ground; ctx.fillRect(0, c.gy, c.W, c.H - c.gy);
    ctx.fillStyle = sc.groundDark; ctx.fillRect(0, c.gy, c.W, 5);
    if (S.planet === 'moon') {
      ctx.fillStyle = sc.groundDark;
      [[300, 40, 50], [700, 70, 36], [1050, 30, 60], [500, 85, 22]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x, c.gy + y, r, r * 0.25, 0, 0, Math.PI * 2); ctx.fill(); });
    }
    if (S.planet === 'jupiter') {
      ctx.strokeStyle = 'oklch(0.55 0.03 280)'; ctx.lineWidth = 2;
      for (let x = 0; x < c.W; x += 60) { ctx.beginPath(); ctx.moveTo(x, c.gy + 5); ctx.lineTo(x, c.H); ctx.stroke(); }
    }
    // distance ticks
    ctx.fillStyle = sc.text; ctx.font = '600 15px Archivo, Arial'; ctx.textAlign = 'center';
    const step = niceStep(c.worldW / 6);
    for (let m = step; m < c.worldW; m += step) {
      const x = c.ox + m * c.sc;
      ctx.fillRect(x - 1, c.gy + 5, 2, 9);
      ctx.globalAlpha = 0.85; ctx.fillText(`${fmt(m, 0)} m`, x, c.gy + 32); ctx.globalAlpha = 1;
    }
  }
  function niceStep(v) { const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p; }

  function drawTarget(c, L) {
    const { ctx } = view;
    const x0 = c.ox + (L.D - L.w / 2) * c.sc, x1 = c.ox + (L.D + L.w / 2) * c.sc;
    ctx.fillStyle = 'oklch(0.62 0.21 27 / 0.85)'; ctx.fillRect(x0, c.gy - 3, x1 - x0, 9);
    ctx.fillStyle = 'oklch(0.98 0 0)'; ctx.fillRect((x0 + x1) / 2 - Math.max(2, (x1 - x0) * 0.12), c.gy - 3, Math.max(4, (x1 - x0) * 0.24), 9);
    const fx = c.ox + L.D * c.sc;
    ctx.strokeStyle = 'oklch(0.25 0.02 190)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, c.gy - 3); ctx.lineTo(fx, c.gy - 70); ctx.stroke();
    ctx.fillStyle = 'oklch(0.87 0.17 95)';
    ctx.beginPath(); ctx.moveTo(fx, c.gy - 70); ctx.lineTo(fx + 34, c.gy - 60); ctx.lineTo(fx, c.gy - 50); ctx.fill();
    ctx.fillStyle = SCENES[S.planet].text; ctx.font = '700 16px Archivo, Arial'; ctx.textAlign = 'center';
    ctx.fillText(`Target: ${fmt(L.D, 0)} m`, fx, c.gy - 80);
  }

  function drawWall(c, L) {
    if (!L.wall) return;
    const { ctx } = view;
    const x = c.ox + L.wall.x * c.sc, h = L.wall.h * c.sc;
    const sc = SCENES[S.planet];
    ctx.fillStyle = sc.wall;
    if (S.planet === 'earth') {
      for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 7 - 2, c.gy - h, 4, h);
      ctx.fillRect(x - 18, c.gy - h * 0.85, 36, 4); ctx.fillRect(x - 18, c.gy - h * 0.4, 36, 4);
    } else if (S.planet === 'jupiter') {
      ctx.fillRect(x - 3, c.gy - h, 6, h);
      ctx.beginPath(); ctx.arc(x, c.gy - h, 7, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(x - 40, c.gy); ctx.quadraticCurveTo(x - 12, c.gy - h * 1.05, x, c.gy - h); ctx.quadraticCurveTo(x + 12, c.gy - h * 1.05, x + 40, c.gy); ctx.fill();
    }
    ctx.fillStyle = sc.text; ctx.font = '600 14px Archivo, Arial'; ctx.textAlign = 'center';
    ctx.fillText(`${sc.wallName} ${fmt(L.wall.h, 1)} m`, x, c.gy - h - 10);
  }

  function drawLauncher(c) {
    const { ctx } = view;
    const ax = c.ox, ay = c.gy - c.LH;
    const a = S.flight ? S.flight.setAngle : S.angle;
    const maxBack = (c.LH - 6) / Math.max(0.2, Math.sin((S.flight ? S.flight.setAngle : S.angle) * DEG));
    const pullPx = S.flight ? 0 : Math.min(maxBack, PB0 + S.pull * PBM);
    const guided = S.mode === 'guided';
    // poles
    ctx.strokeStyle = 'oklch(0.30 0.04 60)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, c.gy); ctx.lineTo(ax, ay - 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax - 4, ay - 36); ctx.lineTo(ax - 12, ay - 48); ctx.moveTo(ax + 4, ay - 36); ctx.lineTo(ax + 12, ay - 48); ctx.stroke();
    // rail (guided only)
    const railLen = Math.min(maxBack + 8, PB0 + 2.0 * PBM + 14);
    if (guided) {
      ctx.strokeStyle = 'oklch(0.40 0.05 60)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - railLen * Math.cos(a * DEG), ay + railLen * Math.sin(a * DEG)); ctx.stroke();
      // quadrant
      ctx.fillStyle = 'oklch(0.87 0.17 95 / 0.55)'; ctx.strokeStyle = 'oklch(0.55 0.12 85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ax, ay);
      const n = { x: Math.sin(a * DEG), y: Math.cos(a * DEG) }, d = { x: -Math.cos(a * DEG), y: Math.sin(a * DEG) };
      for (let t = 0; t <= 90; t += 6) ctx.lineTo(ax + (n.x * Math.cos(t * DEG) + d.x * Math.sin(t * DEG)) * 34, ay + (n.y * Math.cos(t * DEG) + d.y * Math.sin(t * DEG)) * 34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'oklch(0.20 0.02 190)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + 30); ctx.stroke();
      ctx.fillStyle = 'oklch(0.20 0.02 190)'; ctx.beginPath(); ctx.arc(ax, ay + 32, 3, 0, Math.PI * 2); ctx.fill();
      // stop pin
      if (!S.flight) {
        const pp = pullPx + 9;
        ctx.fillStyle = 'oklch(0.87 0.17 95)';
        ctx.beginPath(); ctx.arc(ax - pp * Math.cos(a * DEG), ay + pp * Math.sin(a * DEG), 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // band + pouch
    const px = ax - pullPx * Math.cos(a * DEG), py = ay + pullPx * Math.sin(a * DEG);
    ctx.strokeStyle = 'oklch(0.55 0.10 180)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(ax - 12, ay - 48); ctx.lineTo(px, py); ctx.lineTo(ax + 12, ay - 48); ctx.stroke();
    if (!S.flight) drawBalloon(px, py, 0);
    // first-time hint: show people where to grab
    if (!S.flight && S.phase === 'ready' && !S.everShot) {
      ctx.setLineDash([6, 6]); ctx.strokeStyle = 'oklch(0.98 0 0 / 0.95)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px, py, 30, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'oklch(0.20 0.04 188 / 0.88)'; roundRect(ctx, px + 38, py - 70, 236, 54, 10); ctx.fill();
      ctx.fillStyle = 'oklch(0.97 0.01 185)'; ctx.font = '800 17px Archivo, Arial'; ctx.textAlign = 'left';
      ctx.fillText('Drag the balloon back', px + 52, py - 47);
      ctx.font = '500 14px Archivo, Arial'; ctx.fillStyle = 'oklch(0.86 0.03 185)';
      ctx.fillText('then let go to launch', px + 52, py - 27);
    }
    // aim arrow
    if (!S.flight && S.phase === 'ready') {
      const L = 54 + S.pull * 18;
      ctx.setLineDash([5, 5]);
      WB.arrow(ctx, ax + 6, ay - 4, ax + 6 + L * Math.cos(a * DEG), ay - 4 - L * Math.sin(a * DEG), 'oklch(0.98 0 0 / 0.9)', 2, 10);
      ctx.setLineDash([]);
    }
    S.pouchScreen = { x: px, y: py, ax, ay };
  }

  function drawBalloon(x, y, rot) {
    const { ctx } = view;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1.3, 1.3);
    ctx.fillStyle = 'oklch(0.62 0.21 27)';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'oklch(0.50 0.19 27)'; ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(3, 12); ctx.lineTo(0, 17); ctx.fill();
    ctx.fillStyle = 'oklch(0.95 0.03 27 / 0.7)'; ctx.beginPath(); ctx.ellipse(-4, -5, 3, 4.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPreview(c) {
    if (!ui.preview.checked || S.flight || S.phase !== 'ready') return;
    const { ctx } = view;
    const F = WB.flight(S.pull, S.angle, g());
    ctx.setLineDash([3, 9]); ctx.lineCap = 'round';
    ctx.strokeStyle = 'oklch(0.98 0 0 / 0.75)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * F.T; const p = F.pos(t);
      const s = toScreen(c, p.x, p.y, t / F.T);
      i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y);
    }
    ctx.stroke(); ctx.setLineDash([]);
  }

  function drawHUD(c) {
    const { ctx } = view;
    const m = WB.LAUNCHER.m, k = WB.LAUNCHER.k, gg = g();
    let Eel = 0.5 * k * S.pull * S.pull, Ek = 0, Eg = 0, Etot = Eel, label = '';
    if (S.flight) {
      const f = S.flight;
      Etot = 0.5 * k * f.actPull * f.actPull;
      const p = f.F.pos(f.t);
      Eg = m * gg * Math.max(0, p.y); Ek = Etot - Eg; Eel = 0; label = `${fmt(f.t, 1)} s`;
    }
    const x0 = c.W - 286, y0 = 22, w = 264, h = 130;
    ctx.fillStyle = 'oklch(0.20 0.04 188 / 0.82)';
    roundRect(ctx, x0, y0, w, h, 10); ctx.fill();
    ctx.fillStyle = 'oklch(0.97 0.01 185)'; ctx.font = '700 14px Archivo, Arial'; ctx.textAlign = 'left';
    ctx.fillText('Where the energy is', x0 + 14, y0 + 24);
    ctx.font = '500 13px Archivo, Arial'; ctx.fillStyle = 'oklch(0.86 0.03 185)'; ctx.textAlign = 'right';
    ctx.fillText(label, x0 + w - 14, y0 + 24);
    const bars = [['Stretch', Eel, 'oklch(0.66 0.20 27)'], ['Motion', Ek, 'oklch(0.70 0.14 250)'], ['Height', Eg, 'oklch(0.92 0 0)']];
    bars.forEach(([n, v, col], i) => {
      const by = y0 + 44 + i * 26;
      ctx.fillStyle = 'oklch(0.86 0.03 185)'; ctx.textAlign = 'left'; ctx.font = '600 13px Archivo, Arial';
      ctx.fillText(n, x0 + 14, by + 11);
      ctx.fillStyle = 'oklch(1 0 0 / 0.1)'; ctx.fillRect(x0 + 76, by, 120, 14);
      ctx.fillStyle = col; ctx.fillRect(x0 + 76, by, 120 * Math.max(0, Math.min(1, v / (Etot || 1))), 14);
      ctx.fillStyle = 'oklch(0.97 0.01 185)'; ctx.textAlign = 'right'; ctx.fillText(`${fmt(v, 0)} J`, x0 + w - 14, by + 11);
    });
    // level / planet tag
    const t1 = `Level ${S.level + 1} · ${LEVELS[S.level].name}`;
    const t2 = `Goal: ${LEVELS[S.level].need} splashes · ${WB.PLANETS[S.planet].name} gravity ${gg} m/s² · ${S.mode === 'guided' ? 'with our guide' : 'hand-held'}`;
    ctx.font = '800 17px Archivo, Arial'; const w1 = ctx.measureText(t1).width;
    ctx.font = '500 13.5px Archivo, Arial'; const w2 = ctx.measureText(t2).width;
    ctx.fillStyle = 'oklch(0.20 0.04 188 / 0.82)'; roundRect(ctx, 22, 22, Math.max(w1, w2) + 30, 52, 10); ctx.fill();
    ctx.fillStyle = 'oklch(0.97 0.01 185)'; ctx.textAlign = 'left'; ctx.font = '800 17px Archivo, Arial';
    ctx.fillText(t1, 36, 44);
    ctx.font = '500 13.5px Archivo, Arial'; ctx.fillStyle = 'oklch(0.86 0.03 185)';
    ctx.fillText(t2, 36, 64);
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawFlight(c) {
    const f = S.flight;
    if (!f) return;
    const { ctx } = view;
    // trail
    ctx.strokeStyle = 'oklch(0.98 0 0 / 0.85)'; ctx.lineWidth = 2.5; ctx.beginPath();
    const N = 50;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * f.t; const p = f.F.pos(t);
      const s = toScreen(c, p.x, p.y, Math.min(1, t / f.F.T));
      i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y);
    }
    ctx.stroke();
    const p = f.F.pos(f.t);
    const s = toScreen(c, p.x, p.y, Math.min(1, f.t / f.F.T));
    if (s.y < 12) {
      ctx.fillStyle = 'oklch(0.98 0 0)'; ctx.font = '700 15px Archivo, Arial'; ctx.textAlign = 'center';
      ctx.fillText(`▲ ${fmt(p.y, 1)} m`, s.x, 30);
    } else if (s.x > c.W - 10) {
      ctx.fillStyle = 'oklch(0.98 0 0)'; ctx.font = '700 15px Archivo, Arial'; ctx.textAlign = 'right';
      ctx.fillText(`${fmt(p.x, 1)} m ▶`, c.W - 14, Math.max(30, Math.min(c.gy - 20, s.y)));
    } else {
      const v = f.F.vel(f.t);
      drawBalloon(s.x, s.y, Math.atan2(-v.y, v.x) + Math.PI / 2);
    }
    // peak marker
    if (f.t > f.F.T / 2) {
      const pk = f.F.pos(f.F.T / 2); const ps = toScreen(c, pk.x, pk.y, 0.5);
      if (ps.y > 12) {
        ctx.fillStyle = 'oklch(0.98 0 0 / 0.9)'; ctx.font = '600 13px Archivo, Arial'; ctx.textAlign = 'center';
        ctx.fillText(`H = ${fmt(f.F.H, 1)} m`, ps.x, ps.y - 12);
      }
    }
  }

  function drawSplash(c) {
    const sp = S.splash;
    if (!sp) return;
    const { ctx } = view;
    const age = (performance.now() - sp.t0) / 1000;
    if (age > 1.4) { S.splash = null; return; }
    const sx = sp.wall ? c.ox + sp.x * c.sc : c.ox + sp.x * c.sc;
    const sy = sp.wall ? c.gy - sp.y * c.sc : c.gy - 2;
    ctx.fillStyle = `oklch(0.80 0.10 230 / ${Math.max(0, 0.9 - age * 0.6)})`;
    sp.drops.forEach((d) => {
      const x = sx + d.vx * age * 60, y = sy - (d.vy * age - 4.9 * age * age) * 60;
      if (y <= c.gy) { ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI * 2); ctx.fill(); }
    });
    ctx.fillStyle = `oklch(0.62 0.21 27 / ${Math.max(0, 0.8 - age)})`;
    ctx.beginPath(); ctx.ellipse(sx, c.gy + 2, 14 + age * 30, 4 + age * 3, 0, 0, Math.PI * 2); ctx.fill();
    // landing marker
    ctx.fillStyle = sp.hit ? 'oklch(0.87 0.17 95)' : 'oklch(0.98 0 0)';
    ctx.font = '800 18px Archivo, Arial'; ctx.textAlign = 'center';
    ctx.fillText(sp.label, sx, sy - 24 - age * 10);
  }

  function drawMarks(c) {
    const { ctx } = view;
    S.shots.filter((s) => s.level === S.level && s.planet === S.planet && s.levelRun === S.levelRun).forEach((s) => {
      const x = c.ox + (s.blocked ? s.wallX : s.landing) * c.sc;
      ctx.fillStyle = s.mode === 'guided' ? 'oklch(0.87 0.17 95)' : 'oklch(0.98 0 0 / 0.85)';
      ctx.strokeStyle = 'oklch(0.20 0.02 190)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, c.gy + 50, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    const mine = S.shots.filter((s) => s.level === S.level && s.planet === S.planet && s.levelRun === S.levelRun);
    const last = mine[mine.length - 1];
    if (last && !S.flight) {
      const x = c.ox + (last.blocked ? last.wallX : last.landing) * c.sc;
      const txt = last.blocked ? 'hit the fence' : last.hit ? 'splash!' : `${fmt(Math.abs(last.miss), 1)} m ${last.miss > 0 ? 'too far' : 'short'}`;
      ctx.font = '700 14px Archivo, Arial'; ctx.textAlign = 'center';
      ctx.fillStyle = 'oklch(0.98 0 0)'; ctx.fillText(txt, Math.min(c.W - 60, Math.max(60, x)), c.gy + 76);
    }
  }

  // Static scenery is drawn once per planet/level/size into an offscreen canvas, then copied each frame.
  let sceneCache = null, sceneKey = '';
  function drawStatic(c, L) {
    const key = [S.planet, S.level, canvas.width, canvas.height].join('|');
    if (key !== sceneKey) {
      const off = sceneCache || document.createElement('canvas');
      off.width = canvas.width; off.height = canvas.height;
      const octx = off.getContext('2d');
      octx.setTransform(view.ctx.getTransform());
      const real = view.ctx;
      view.ctx = octx;
      drawScene(c); drawWall(c, L); drawTarget(c, L);
      view.ctx = real;
      sceneCache = off; sceneKey = key;
    }
    const ctx = view.ctx;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sceneCache, 0, 0); ctx.restore();
  }
  function drawTrails(c) {
    const { ctx } = view;
    S.trails.filter((t) => t.run === S.levelRun).forEach((t, i, arr) => {
      const age = arr.length - i; // 1 = newest
      ctx.strokeStyle = t.mode === 'guided' ? `oklch(0.87 0.17 95 / ${0.55 / age})` : `oklch(0.98 0 0 / ${0.5 / age})`;
      ctx.lineWidth = 2; ctx.setLineDash([2, 6]);
      ctx.beginPath();
      for (let k = 0; k <= 40; k++) {
        const tt = (k / 40) * t.end; const p = t.F.pos(tt);
        const sp = toScreen(c, p.x, p.y, Math.min(1, tt / t.F.T));
        k ? ctx.lineTo(sp.x, sp.y) : ctx.moveTo(sp.x, sp.y);
      }
      ctx.stroke(); ctx.setLineDash([]);
    });
  }
  function render() {
    if (!view) resize();
    const c = cam();
    const L = lvl();
    drawStatic(c, L);
    drawTrails(c);
    drawMarks(c);
    drawPreview(c);
    drawLauncher(c);
    drawFlight(c);
    drawSplash(c);
    drawHUD(c);
  }

  /* ---------- game flow ---------- */
  let raf = null;
  function loop(now) {
    const f = S.flight;
    if (f) {
      const dt = Math.min(0.05, (now - (f.last || now)) / 1000); f.last = now;
      f.t = Math.min(f.end, f.t + dt * f.speed);
      if (f.t >= f.end) { finishShot(); }
    }
    render();
    if (S.flight || S.splash) raf = requestAnimationFrame(loop); else raf = null;
  }
  function kick() { if (!raf) { raf = requestAnimationFrame(loop); } }

  function launch() {
    if (S.phase !== 'ready' || S.flight) return;
    const p = WB.perturb(S.pull, S.angle, S.mode);
    const F = WB.flight(p.pull, p.angle, g());
    const L = lvl();
    // fence check
    let end = F.T, blocked = false;
    if (L.wall && F.vx > 0) {
      const tw = L.wall.x / F.vx;
      if (tw < F.T && F.pos(tw).y < L.wall.h) { end = tw; blocked = true; }
    }
    const disp = Math.min(3.2, Math.max(1.1, 0.9 + F.T * 0.28));
    S.flight = { F, t: 0, end, blocked, speed: reduceMotion ? 1e6 : F.T / disp, setAngle: S.angle, setPull: S.pull, actAngle: p.angle, actPull: p.pull };
    S.phase = 'flying';
    S.everShot = true;
    ui.launch.disabled = true;
    kick();
  }

  function finishShot() {
    const f = S.flight;
    const L = lvl();
    const gg = g();
    const a = WB.attribute(f.setPull, f.setAngle, f.actPull, f.actAngle, gg);
    const landing = f.F.R;
    const hit = !f.blocked && Math.abs(landing - L.D) <= L.w / 2;
    S.used++; if (hit) S.hits++;
    const shot = {
      n: S.shots.length + 1, mode: S.mode, planet: S.planet, level: S.level, levelRun: S.levelRun,
      setAngle: f.setAngle, setPull: f.setPull, actAngle: f.actAngle, actPull: f.actPull,
      landing, ideal: a.ideal, miss: landing - L.D, hit, blocked: f.blocked, wallX: L.wall ? L.wall.x : 0,
      angleOnly: a.angleOnly, pullOnly: a.pullOnly, errPct: ((landing - a.ideal) / a.ideal) * 100
    };
    S.shots.push(shot);
    const wp = f.blocked ? f.F.pos(f.end) : null;
    S.splash = {
      t0: performance.now(), x: f.blocked ? L.wall.x : landing, y: wp ? wp.y : 0, wall: f.blocked, hit,
      label: f.blocked ? 'Blocked!' : hit ? 'Hit!' : `${shot.miss > 0 ? '+' : '−'}${fmt(Math.abs(shot.miss), 1)} m`,
      drops: Array.from({ length: 16 }, () => ({ vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, r: 2 + Math.random() * 2.5 }))
    };
    S.trails.push({ F: f.F, end: f.end, run: S.levelRun, mode: S.mode });
    if (S.trails.length > 4) S.trails.shift();
    S.flight = null;
    S.phase = 'ready';
    ui.launch.disabled = false;
    feedback(shot);
    logShot(shot);
    spreadTable();
    hud();
    checkLevelEnd();
  }

  // Plain-language coaching: what happened, why, and what to try next.
  function feedback(s) {
    const L = lvl();
    const gg = g();
    const sgn = (v) => (v >= 0 ? '+' : '−');
    const dA = s.actAngle - s.setAngle, dX = (s.actPull - s.setPull) * 100;
    const pullBigger = Math.abs(s.pullOnly) >= Math.abs(s.angleOnly);
    const aimMiss = s.ideal - L.D;           // where a perfect launch with these settings would land
    const aimOK = Math.abs(aimMiss) <= L.w / 2;
    const wall = SCENES[S.planet].wallName;

    let head, cls, what, why, next;
    if (s.blocked) {
      head = `Blocked by the ${wall}`; cls = 'miss';
      what = `The balloon was too low when it reached the ${wall}.`;
      why = 'A low angle keeps the path flat.';
      next = 'Make the angle steeper (move it toward 55° or 60°), then press Calculate to fix the pull-back.';
    } else {
      head = s.hit ? 'Splash! Direct hit.' : `${fmt(Math.abs(s.miss), 1)} m ${s.miss > 0 ? 'too far' : 'short'}`;
      cls = s.hit ? 'hit' : 'miss';
      what = `Landed at ${fmt(s.landing, 1)} m. The target is at ${fmt(L.D, 1)} m.`;
      if (aimOK) {
        const part = pullBigger
          ? `the pull-back came out ${fmt(Math.abs(dX), 0)} cm ${dX < 0 ? 'shorter' : 'longer'} than you set`
          : `the angle came out ${fmt(Math.abs(dA), 1)}° ${dA < 0 ? 'lower' : 'higher'} than you set`;
        why = s.hit ? `Your settings were right, and the wobble was small: ${part}.` : `Your settings were right. The launch wobbled: ${part}.`;
        next = s.hit ? 'Keep these settings for the next balloon.'
          : S.mode === 'unguided' ? 'This is the problem our guide fixes. Switch to "With our guide" and watch the wobble shrink.'
          : 'Small wobble still happens. Same settings, try again.';
      } else {
        why = `Even a perfect launch with these settings lands about ${fmt(Math.abs(aimMiss), 1)} m ${aimMiss > 0 ? 'past' : 'short of'} the target, so the settings need a change.`;
        const x = WB.pullbackFor(L.D, S.angle, gg);
        next = Number.isFinite(x) && x >= 0.8 && x <= 2
          ? `Pull back ${aimMiss < 0 ? 'more' : 'less'}: about ${fmt(x, 2)} m at this angle. Or press Calculate.`
          : 'This angle cannot reach the target. Move the angle closer to 45°, which goes farthest.';
      }
    }
    const max = Math.max(Math.abs(s.angleOnly), Math.abs(s.pullOnly), L.w / 2, 0.5);
    const bar = (v, kind) => `<div class="track"><div class="fill ${kind}" style="transform:scaleX(${v / max})"></div></div>`;
    ui.feedback.innerHTML = `
      <h4>Shot ${s.n}</h4>
      <div class="headline ${cls}">${head}</div>
      <p>${what} ${why}</p>
      <p class="next"><strong>Try next:</strong> ${next}</p>
      <details class="fb-details">
        <summary>Show the numbers</summary>
        <p>You set ${fmt(s.setAngle, 1)}° and ${fmt(s.setPull, 2)} m. The launcher actually fired ${fmt(s.actAngle, 1)}° (${sgn(dA)}${fmt(Math.abs(dA), 1)}°) and ${fmt(s.actPull, 2)} m (${sgn(dX)}${fmt(Math.abs(dX), 1)} cm).</p>
        <div class="err-bars" role="img" aria-label="Angle wobble moved the landing ${fmt(s.angleOnly, 2)} meters, pull-back wobble moved it ${fmt(s.pullOnly, 2)} meters">
          <div class="err-bar"><span>Angle</span>${bar(s.angleOnly, 'angle')}<output>${sgn(s.angleOnly)}${fmt(Math.abs(s.angleOnly), 1)} m</output></div>
          <div class="err-bar"><span>Pull-back</span>${bar(s.pullOnly, 'pull')}<output>${sgn(s.pullOnly)}${fmt(Math.abs(s.pullOnly), 1)} m</output></div>
        </div>
        <p class="fb-note">Bars show how far each wobble moved the landing. Left of the line means shorter, right means farther.</p>
      </details>`;
  }

  function logShot(s) {
    if (ui.log.querySelector('.empty-row')) ui.log.innerHTML = '';
    const tr = document.createElement('tr');
    tr.className = s.mode === 'guided' ? 'guided-row' : 'unguided-row';
    const cause = Math.abs(s.pullOnly) >= Math.abs(s.angleOnly) ? 'Pull-back' : 'Angle';
    tr.innerHTML = `<td>${s.n}</td><td>${s.mode === 'guided' ? 'Guide' : 'Hand-held'}</td>` +
      `<td>${fmt(s.setAngle, 1)}° / ${fmt(s.setPull, 2)}</td><td>${fmt(s.actAngle, 1)}° / ${fmt(s.actPull, 2)}</td>` +
      `<td>${s.blocked ? 'blocked' : fmt(s.landing, 1) + ' m'}</td>` +
      `<td class="${s.hit ? 'good' : 'hot'}">${s.hit ? 'splash' : (s.blocked ? '–' : (s.miss > 0 ? '+' : '−') + fmt(Math.abs(s.miss), 1) + ' m')}</td><td>${cause}</td>`;
    ui.log.prepend(tr);
  }

  function spreadTable() {
    const rows = ['unguided', 'guided'].map((mode) => {
      const sh = S.shots.filter((s) => s.mode === mode);
      const e = WB.stats(sh.map((s) => s.errPct));
      const worst = sh.length ? Math.max(...sh.map((s) => Math.abs(s.errPct))) : NaN;
      const hits = sh.filter((s) => s.hit).length;
      const label = mode === 'guided' ? 'With our guide' : 'Hand-held';
      if (!sh.length) return `<tr class="${mode}-row"><td>${label}</td><td>0</td><td>–</td><td>–</td><td>–</td><td>–</td></tr>`;
      return `<tr class="${mode}-row"><td>${label}</td><td>${e.n}</td><td>${e.mean >= 0 ? '+' : '−'}${fmt(Math.abs(e.mean), 1)}%</td>` +
        `<td>${e.n > 1 ? '±' + fmt(e.sd, 1) + '%' : '–'}</td><td>${fmt(worst, 1)}%</td><td>${fmt((hits / e.n) * 100, 0)}%</td></tr>`;
    });
    ui.spread.innerHTML = rows.join('');
  }

  function hud() {
    const L = LEVELS[S.level];
    ui.level.textContent = S.level + 1;
    ui.hits.textContent = S.hits;
    ui.need.textContent = L.need;
    ui.balloons.innerHTML = Array.from({ length: L.n }, (_, i) => `<i class="${i < S.used ? 'used' : ''}"></i>`).join('');
    ui.balloons.setAttribute('aria-label', `${L.n - S.used} of ${L.n} balloons left`);
    $$('button', ui.levels).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.level === S.level)));
    const forced = !L.preview;
    ui.preview.disabled = forced;
    if (forced) ui.preview.checked = false;
    ui.previewLabel.textContent = forced ? 'Predicted path hidden (level 4+)' : 'Show predicted path';
  }

  function checkLevelEnd() {
    const L = LEVELS[S.level];
    const left = L.n - S.used;
    if (S.hits >= L.need) {
      S.phase = 'banner';
      ui.launch.disabled = true;
      setTimeout(() => {
        if (S.level === LEVELS.length - 1) showBanner('You beat every level!', `All six levels done on ${WB.PLANETS[S.planet].name}. Try another planet, or replay hand-held to feel how much harder it is without our guide.`, 'Play again', () => startLevel(0));
        else showBanner(`Level ${S.level + 1} complete`, `${S.hits} splashes with ${S.used} balloons. Next up: ${LEVELS[S.level + 1].name}. ${LEVELS[S.level + 1].tip}`, 'Next level', () => startLevel(S.level + 1));
      }, reduceMotion ? 0 : 900);
    } else if (left <= 0 || S.hits + left < L.need) {
      S.phase = 'banner';
      ui.launch.disabled = true;
      setTimeout(() => showBanner('Out of balloons', `You got ${S.hits} of the ${L.need} splashes needed. ${S.mode === 'unguided' ? 'Hand-held launches wobble a lot. Try again with our guide turned on.' : 'Tip: press Calculate before each shot to get the right pull-back.'}`, 'Try again', () => startLevel(S.level)), reduceMotion ? 0 : 900);
    }
  }

  function showBanner(title, text, btn, onClick) {
    $('#banner-title').textContent = title;
    $('#banner-text').textContent = text;
    const b = $('#banner-btn');
    b.textContent = btn;
    b.onclick = () => { banner.hidden = true; onClick(); canvas.focus({ preventScroll: true }); };
    banner.hidden = false;
    render();
  }

  S.levelRun = 0;
  function startLevel(i) {
    S.level = i; S.used = 0; S.hits = 0; S.flight = null; S.splash = null; S.levelRun++;
    S.phase = 'ready';
    banner.hidden = true;
    ui.launch.disabled = false;
    hud();
    render();
  }
  function introLevel(i) {
    S.level = i; S.used = 0; S.hits = 0; S.flight = null; S.levelRun++;
    S.phase = 'banner'; ui.launch.disabled = true; hud();
    const L = LEVELS[i];
    showBanner(`Level ${i + 1} · ${L.name}`, L.tip, 'Start level', () => startLevel(i));
  }

  /* ---------- controls ---------- */
  function setAngle(v) { S.angle = Math.round(Math.min(75, Math.max(10, v)) * 2) / 2; ui.angle.value = S.angle; ui.angleO.textContent = `${fmt(S.angle, 1)}°`; if (!S.flight) render(); }
  function setPull(v) { S.pull = Math.round(Math.min(2, Math.max(0.8, v)) * 100) / 100; ui.pull.value = S.pull; ui.pullO.textContent = `${fmt(S.pull, 2)} m`; if (!S.flight) render(); }
  ui.angle.addEventListener('input', () => setAngle(+ui.angle.value));
  ui.pull.addEventListener('input', () => setPull(+ui.pull.value));
  ui.launch.addEventListener('click', launch);
  ui.preview.addEventListener('change', render);
  ui.solve.addEventListener('click', () => {
    const L = lvl();
    const x = WB.pullbackFor(L.D, S.angle, g());
    let plain, math = '';
    if (!Number.isFinite(x) || x > 2 || x < 0.8) {
      plain = `At ${fmt(S.angle, 1)}° there's no pull-back that reaches ${fmt(L.D, 0)} m (it would take ${fmt(x, 2)} m, and the slingshot only goes from 0.80 to 2.00 m). Move the angle closer to 45°, then press Calculate again.`;
    } else {
      setPull(x);
      const F = WB.flight(S.pull, S.angle, g());
      plain = `Set! At ${fmt(S.angle, 1)}°, a pull-back of <strong>${fmt(x, 2)} m</strong> lands right on the target.`;
      if (L.wall) {
        const yw = F.yAt(L.wall.x);
        plain += yw < L.wall.h
          ? ` <strong>But</strong> this path is only ${fmt(yw, 1)} m high at the ${SCENES[S.planet].wallName}, which is ${fmt(L.wall.h, 1)} m tall. Make the angle steeper and press Calculate again.`
          : ` It clears the ${SCENES[S.planet].wallName} with ${fmt(yw - L.wall.h, 1)} m to spare.`;
      }
      math = `<details class="fb-details"><summary>Show the physics</summary><p>Energy and kinematics combine into R = (k/m)·x²·sin 2θ / g. Solving for x: x = √(R·g / ((k/m)·sin 2θ)) = √(${fmt(L.D, 1)} × ${g()} / (236 × sin ${fmt(2 * S.angle, 0)}°)) = ${fmt(x, 2)} m.</p></details>`;
    }
    $('#g-solve-out').textContent = plain.replace(/<[^>]+>/g, '');
    ui.feedback.innerHTML = `<h4>Calculator</h4><p style="color:var(--on-teal)">${plain}</p><p>Each launch still wobbles a little, so even perfect settings can miss.</p>${math}`;
  });

  $$('.seg button').forEach((b) => b.addEventListener('click', () => {
    S.mode = b.dataset.mode;
    $$('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const em = WB.ERROR_MODELS[S.mode];
    ui.modeNote.textContent = S.mode === 'guided' ? 'Our guide keeps the wobble small: about ±1° of angle and ±1 cm of pull-back.' : 'Held by hand, every launch wobbles: about ±5° of angle and ±7 cm of pull-back.';
    render();
  }));
  $$('.planet-row button').forEach((b) => b.addEventListener('click', () => {
    if (S.flight) return;
    S.planet = b.dataset.planet;
    $$('.planet-row button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    introLevel(S.level);
  }));
  ui.levels.innerHTML = LEVELS.map((L, i) => `<button type="button" class="chip" data-level="${i}" aria-pressed="${i === 0}" aria-label="Level ${i + 1}, ${L.name}" style="min-height:36px;padding:0.25rem 0.75rem">${i + 1}</button>`).join('');
  ui.levels.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !S.flight) introLevel(+b.dataset.level); });

  // keyboard: canvas focus or anywhere in the game section that isn't a form control
  canvas.tabIndex = 0;
  document.addEventListener('keydown', (e) => {
    const sec = $('#game');
    const r = sec.getBoundingClientRect();
    const inView = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
    const tag = (e.target.tagName || '').toLowerCase();
    if (!inView || ['input', 'select', 'textarea', 'button'].includes(tag)) return;
    if (!sec.contains(e.target) && e.target !== document.body) return;
    const big = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft') { setAngle(S.angle - 0.5 * big); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { setAngle(S.angle + 0.5 * big); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setPull(S.pull + 0.01 * big); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { setPull(S.pull - 0.01 * big); e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter') {
      if (!banner.hidden) { $('#banner-btn').click(); e.preventDefault(); }
      else if (S.phase === 'ready') { launch(); e.preventDefault(); }
    }
  });

  // drag to aim
  let dragging = false;
  const toLogical = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * view.W, y: ((e.clientY - rect.top) / rect.height) * view.H };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (S.phase !== 'ready' || S.flight || !S.pouchScreen) return;
    const p = toLogical(e);
    const ps = S.pouchScreen;
    if (Math.hypot(p.x - ps.x, p.y - ps.y) < 110 || Math.hypot(p.x - ps.ax, p.y - ps.ay) < 140) {
      dragging = true; canvas.classList.add('dragging'); canvas.setPointerCapture(e.pointerId); aimFrom(p); e.preventDefault();
    }
  });
  function aimFrom(p) {
    const ps = S.pouchScreen;
    const dx = ps.ax - p.x, dy = p.y - ps.ay;
    if (Math.hypot(dx, dy) < 8) return;
    setAngle(Math.atan2(dy, dx) / DEG);
    setPull((Math.hypot(dx, dy) - PB0) / PBM);
  }
  canvas.addEventListener('pointermove', (e) => { if (dragging) aimFrom(toLogical(e)); });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false; canvas.classList.remove('dragging');
    if (e.type === 'pointerup') launch();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  /* ---------- 200-shot simulation ---------- */
  const strip = $('#strip-canvas');
  let stripView;
  $('#sim-run').addEventListener('click', simulate);
  function simulate() {
    const L = lvl();
    const N = 200, gg = g();
    const res = {};
    ['unguided', 'guided'].forEach((mode) => {
      res[mode] = Array.from({ length: N }, () => { const p = WB.perturb(S.pull, S.angle, mode); return WB.range(p.pull, p.angle, gg); });
    });
    stripView = WB.fitCanvas(strip, 900);
    const { ctx, W, H } = stripView;
    ctx.clearRect(0, 0, W, H);
    const all = [...res.unguided, ...res.guided, L.D - L.w, L.D + L.w];
    let lo = Math.min(...all), hi = Math.max(...all);
    const padM = (hi - lo) * 0.06; lo -= padM; hi += padM;
    const X = (v) => 30 + ((v - lo) / (hi - lo)) * (W - 60);
    // target zone
    ctx.fillStyle = 'oklch(0.62 0.21 27 / 0.28)';
    ctx.fillRect(X(L.D - L.w / 2), 16, X(L.D + L.w / 2) - X(L.D - L.w / 2), H - 70);
    const rows = [['unguided', 'Hand-held', 'oklch(0.80 0.03 185 / 0.55)', H * 0.3], ['guided', 'With our guide', 'oklch(0.87 0.17 95 / 0.7)', H * 0.62]];
    rows.forEach(([mode, label, col, cy]) => {
      ctx.fillStyle = col;
      res[mode].forEach((v) => { ctx.beginPath(); ctx.arc(X(v), cy + (Math.random() - 0.5) * 46, 3.4, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = 'oklch(0.97 0.01 185)'; ctx.font = '700 15px Archivo, Arial'; ctx.textAlign = 'left';
      ctx.fillText(label, 32, cy - 30);
    });
    ctx.strokeStyle = 'oklch(1 0 0 / 0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(30, H - 46); ctx.lineTo(W - 30, H - 46); ctx.stroke();
    ctx.fillStyle = 'oklch(0.86 0.03 185)'; ctx.font = '500 14px Archivo, Arial'; ctx.textAlign = 'center';
    const st = niceStep((hi - lo) / 6);
    for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) { ctx.fillRect(X(v), H - 46, 1, 6); ctx.fillText(`${fmt(v, st < 1 ? 1 : 0)} m`, X(v), H - 22); }
    const su = WB.stats(res.unguided), sg = WB.stats(res.guided);
    const hit = (arr) => (arr.filter((v) => Math.abs(v - L.D) <= L.w / 2).length / arr.length) * 100;
    $('#sim-summary').textContent = `Same settings (${fmt(S.angle, 1)}°, ${fmt(S.pull, 2)} m, ${WB.PLANETS[S.planet].name}), 200 balloons each. Hand-held, landings scatter about ±${fmt(su.sd, 1)} m and ${fmt(hit(res.unguided), 0)}% hit. With our guide, about ±${fmt(sg.sd, 1)} m and ${fmt(hit(res.guided), 0)}% hit. That is ${fmt((1 - sg.sd / su.sd) * 100, 0)}% less scatter.${Math.abs(WB.range(S.pull, S.angle, g()) - L.D) > L.w / 2 ? ' (Your current settings aim off target, so the hit rates are low. Press Calculate, then run this again.)' : ''}`;
  }

  window.addEventListener('resize', () => { resize(); render(); if (stripView) simulate(); });
  function boot() {
    resize();
    spreadTable();
    introLevel(0);
    setAngle(40); setPull(1.5);
    simulate();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
})();
