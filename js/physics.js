/* Shared physics model for the whole site.
   Model: ideal projectile launched from ground level, no air drag, massless pouch.
   Launcher stores elastic energy (1/2)kx^2 that becomes balloon kinetic energy (1/2)mv^2. */
(function () {
  'use strict';

  const DEG = Math.PI / 180;

  const PLANETS = {
    earth:   { name: 'Earth',   g: 9.81,  note: 'Standard lab conditions' },
    moon:    { name: 'Moon',    g: 1.62,  note: 'About one sixth of Earth gravity' },
    mars:    { name: 'Mars',    g: 3.71,  note: 'About 38% of Earth gravity' },
    jupiter: { name: 'Jupiter', g: 24.79, note: 'Cloud-top gravity, 2.5x Earth' }
  };

  // Calibrated from our five lab launches: v0^2 / x^2 averaged 236 s^-2.
  const LAUNCHER = {
    k: 59,      // N/m, effective spring constant of the band pair
    m: 0.25,    // kg, assumed filled water balloon
    get km() { return this.k / this.m; }
  };

  // Hand-held vs. guided error sizes (one standard deviation).
  const ERROR_MODELS = {
    unguided: { label: 'Unguided (by hand)',   sigmaAngle: 5.0, sigmaPull: 0.07 },
    guided:   { label: 'Guided (angle guide + pullback stop)', sigmaAngle: 0.8, sigmaPull: 0.01 }
  };

  function v0(x) { return x * Math.sqrt(LAUNCHER.km); }

  function range(x, deg, g) {
    const v = v0(x);
    return (v * v * Math.sin(2 * deg * DEG)) / g;
  }

  function flight(x, deg, g) {
    const v = v0(x);
    const vx = v * Math.cos(deg * DEG);
    const vy = v * Math.sin(deg * DEG);
    const T = (2 * vy) / g;
    return {
      v, vx, vy, T, g,
      R: vx * T,
      H: (vy * vy) / (2 * g),
      pos(t) { return { x: vx * t, y: vy * t - 0.5 * g * t * t }; },
      vel(t) { return { x: vx, y: vy - g * t }; },
      yAt(px) { const t = px / vx; return vy * t - 0.5 * g * t * t; }
    };
  }

  // Pullback needed to land at distance D for a given angle.
  function pullbackFor(D, deg, g) {
    const s = Math.sin(2 * deg * DEG);
    if (s <= 0) return NaN;
    return Math.sqrt((D * g) / (LAUNCHER.km * s));
  }

  // First-order error budget. dTheta in degrees, dx in meters.
  function errorBudget(x, deg, g, dTheta, dx) {
    const R = range(x, deg, g);
    const dRdx = (2 * R) / x;
    const dRdTheta = (2 * LAUNCHER.km * x * x * Math.cos(2 * deg * DEG)) / g; // per radian
    const fromPull = Math.abs(dRdx * dx);
    const fromAngle = Math.abs(dRdTheta * dTheta * DEG);
    return {
      R, dRdx, dRdTheta,
      fromPull, fromAngle,
      rss: Math.hypot(fromPull, fromAngle),
      worst: fromPull + fromAngle
    };
  }

  // Box-Muller normal sample
  function gauss(sigma) {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // Apply a random launch error for a given mode.
  function perturb(x, deg, mode) {
    const em = ERROR_MODELS[mode];
    const dA = gauss(em.sigmaAngle);
    const dX = gauss(em.sigmaPull);
    return {
      angle: Math.min(85, Math.max(5, deg + dA)),
      pull: Math.max(0.3, x + dX),
      dA, dX
    };
  }

  // Split the landing miss into the part caused by angle and the part caused by pullback.
  function attribute(setX, setDeg, actX, actDeg, g) {
    const ideal = range(setX, setDeg, g);
    const actual = range(actX, actDeg, g);
    const angleOnly = range(setX, actDeg, g) - ideal;
    const pullOnly = range(actX, setDeg, g) - ideal;
    return { ideal, actual, angleOnly, pullOnly, total: actual - ideal };
  }

  function stats(arr) {
    const n = arr.length;
    if (!n) return { n: 0, mean: NaN, sd: NaN, min: NaN, max: NaN };
    const mean = arr.reduce((a, b) => a + b, 0) / n;
    const sd = n > 1 ? Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
    return { n, mean, sd, min: Math.min(...arr), max: Math.max(...arr) };
  }

  // Numerical flight with quadratic drag (used only in the assumptions section).
  function flightWithDrag(x, deg, g, opts) {
    const m = LAUNCHER.m + (opts.pouch || 0) * 0; // drag case uses balloon mass only
    const rho = opts.rho ?? 1.2;
    const Cd = opts.Cd ?? 0.47;
    const d = opts.diameter ?? 0.08;
    const A = Math.PI * (d / 2) ** 2;
    const c = 0.5 * rho * Cd * A;
    const v = v0(x);
    let vx = v * Math.cos(deg * DEG), vy = v * Math.sin(deg * DEG);
    let px = 0, py = 0, t = 0;
    const dt = 0.002;
    const pts = [{ x: 0, y: 0 }];
    let H = 0;
    while (t < 60) {
      const sp = Math.hypot(vx, vy);
      const ax = -(c / m) * sp * vx;
      const ay = -g - (c / m) * sp * vy;
      vx += ax * dt; vy += ay * dt;
      const nx = px + vx * dt, ny = py + vy * dt;
      t += dt;
      if (ny < 0) {
        const f = py / (py - ny);
        px = px + (nx - px) * f; py = 0;
        pts.push({ x: px, y: 0 });
        break;
      }
      px = nx; py = ny; H = Math.max(H, py);
      if (pts.length < 4000 && Math.round(t / dt) % 10 === 0) pts.push({ x: px, y: py });
    }
    return { R: px, H, T: t, pts, dragAtLaunch: c * v * v, weight: m * g };
  }

  window.WB = {
    DEG, PLANETS, LAUNCHER, ERROR_MODELS,
    v0, range, flight, pullbackFor, errorBudget, gauss, perturb, attribute, stats, flightWithDrag,
    fmt(n, d = 1) { return Number.isFinite(n) ? n.toFixed(d) : '–'; },
    // Lab data from our Water Balloon Lab sheet (feet converted to meters)
    LAB: {
      practice: [
        { id: 'Practice 1', recAngle: 40.57, pull: 1.67, ft: 153.6, t: 2.60 },
        { id: 'Practice 2', recAngle: 40.57, pull: 1.67, ft: 157.4, t: 2.00 },
        { id: 'Practice 3', recAngle: 40.57, pull: 1.67, ft: 104.7, t: 1.47 }
      ],
      real: [
        { id: 'Real launch 1', recAngle: 38, pull: 1.58, ft: 157.3, t: 2.03 },
        { id: 'Real launch 2', recAngle: 37, pull: 1.60, ft: 201.3, t: 2.38 }
      ]
    },
    labRow(r, g = 9.81) {
      const d = r.ft * 0.3048;
      const vx = d / r.t;
      const vy = (g * r.t) / 2;
      const v = Math.hypot(vx, vy);
      return {
        ...r, d, vx, vy, v,
        angle: Math.atan2(vy, vx) / DEG,
        H: (vy * vy) / (2 * g),
        km: (v * v) / (r.pull * r.pull)
      };
    }
  };
})();
