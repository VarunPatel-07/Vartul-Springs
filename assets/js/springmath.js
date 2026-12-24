// Spring formulas for the browser. They match layouts/_partials/calc/*.html, which
// run the same sums at build time; tools/check-calcs.mjs checks the build against a
// separate hand calculation.

/** Minimum tensile strength, MPa. Returns { sut, inRange }. */
export function sut(mat, d) {
  let r = mat.strength[0];
  for (const s of mat.strength) if (d >= s.from) r = s;
  const first = mat.strength[0], last = mat.strength[mat.strength.length - 1];
  return { sut: r.A / d ** r.m, inRange: d >= first.from && d <= last.to };
}

export const wahl = (C) => (4 * C - 1) / (4 * C - 4) + 0.615 / C;

const ENDS = {
  sg: { active: (n) => n - 2, solid: (n, d) => d * n },
  s: { active: (n) => n - 2, solid: (n, d) => d * (n + 1) },
  pg: { active: (n) => n - 1, solid: (n, d) => d * n },
  p: { active: (n) => n, solid: (n, d) => d * (n + 1) },
};

/** Full compression spring check. All lengths mm, forces N, stresses MPa. */
export function compression({ mat, d, od, L0, Nt, ends = "sg", L1, alpha = 0.5 }) {
  const D = od - d, C = D / d;
  const Na = ENDS[ends].active(Nt), Ls = ENDS[ends].solid(Nt, d);
  const k = (mat.G * d ** 4) / (8 * D ** 3 * Na);
  const Kw = wahl(C);
  const tauPerN = (8 * D * Kw) / (Math.PI * d ** 3);
  const s = sut(mat, d);
  const tauA = s.sut * mat.torsion_static;
  const x = L0 - L1, xs = L0 - Ls;
  const F = k * x, Fs = k * xs;
  const E = mat.E, G = mat.G;
  const lam = (alpha * L0) / D;
  const C1 = E / (2 * (E - G)), C2 = (2 * Math.PI ** 2 * (E - G)) / (2 * G + E);
  const q = C2 / lam ** 2;
  const ycr = q < 1 ? L0 * C1 * (1 - Math.sqrt(1 - q)) : Infinity;
  return {
    D, C, Na, Ls, k, Kw, sut: s.sut, inRange: s.inRange, tauA,
    x, xs, F, Fs, tau: F * tauPerN, taus: Fs * tauPerN, tauPerN,
    Fsafe: tauA / tauPerN, ycr, stableAlways: L0 < (2.63 * D) / alpha,
  };
}

/** Nice axis ticks from 0. */
export function ticks(max) {
  if (!(max > 0)) max = 1;
  const raw = max / 5, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  const top = Math.ceil(max / step - 1e-9) * step;
  const out = [];
  for (let v = 0; v <= top + step / 2; v += step) out.push(+v.toFixed(10));
  return { top, step, ticks: out };
}
