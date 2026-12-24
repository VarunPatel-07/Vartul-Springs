// Independent check of the build-time spring calculations.
//
//   hugo && node tools/check-calcs.mjs
//
// Reads public/index.json (written by layouts/home.json), recalculates one
// worked example per family by hand-written formulas below, and compares.
// The disc spring result is also compared with the load printed in DIN 2093.
// Exits with code 1 if anything is off by more than 0.5 %.

import { readFileSync } from "node:fs";

const file = process.argv[2] ?? "public/index.json";
const parts = JSON.parse(readFileSync(file, "utf8")).parts;
const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
let failures = 0;

function check(label, built, hand, unit = "") {
  const err = Math.abs(built - hand) / Math.abs(hand);
  const ok = err < 0.005;
  if (!ok) failures++;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label.padEnd(44)} build ${built.toFixed(3).padStart(10)}  hand ${hand.toFixed(3).padStart(10)} ${unit}  (${(err * 100).toFixed(3)} %)`,
  );
}

// ---- Compression: VS-C-0428, oil-tempered, d 4, OD 28, L0 70, 8.5 total coils
{
  const p = byId["VS-C-0428"];
  console.log("\nVS-C-0428 compression spring");
  const d = 4, D = 28 - 4, Na = 8.5 - 2, G = 77200;
  const k = (G * d ** 4) / (8 * D ** 3 * Na); // 77200*256 / (8*13824*6.5) = 27.49
  check("rate k = G d^4 / 8 D^3 Na", p.k, k, "N/mm");
  const C = D / d; // 6
  const Kw = (4 * C - 1) / (4 * C - 4) + 0.615 / C; // 23/20 + 0.1025 = 1.2525
  check("Wahl factor", p.Kw, Kw);
  const Sut = 1855 / d ** 0.187; // A229
  check("Sut = A / d^m", p.sut, Sut, "MPa");
  const F = (0.5 * Sut * Math.PI * d ** 3) / (8 * D * Kw);
  const Ls = 8.5 * d, Ftravel = k * 0.85 * (70 - Ls);
  check("safe load (stress or 85% travel)", p.load, Math.min(F, Ftravel), "N");
  check("solid length", p.Ls, Ls, "mm");
}

// ---- Extension: VS-E-0324, hard-drawn, d 3.2, OD 24, 16 body coils, Fi 70 N
{
  const p = byId["VS-E-0324"];
  console.log("\nVS-E-0324 extension spring");
  const d = 3.2, D = 24 - 3.2, G = 79300, E = 197200;
  const Na = 16 + G / E;
  const k = (G * d ** 4) / (8 * D ** 3 * Na);
  check("rate with Na = Nb + G/E", p.k, k, "N/mm");
  const C = D / d, Kw = (4 * C - 1) / (4 * C - 4) + 0.615 / C;
  const F = (0.45 * (1783 / d ** 0.19) * Math.PI * d ** 3) / (8 * D * Kw);
  check("safe load from body stress", p.load, F, "N");
  check("extension at safe load = (F - Fi)/k", p.x_safe, (F - 70) / k, "mm");
  check("length inside loops (2C-1+Nb)d", p.L0, (2 * C - 1 + 16) * d, "mm");
  const ti = (8 * 70 * D) / (Math.PI * d ** 3);
  const mid = 231 / Math.exp(0.105 * C), band = 6.895 * (4 - (C - 3) / 6.5);
  console.log(`     initial tension stress ${ti.toFixed(0)} MPa, preferred ${(mid - band).toFixed(0)} to ${(mid + band).toFixed(0)} MPa`);
  if (ti < mid - band || ti > mid + band) { failures++; console.log("FAIL initial tension outside the preferred range"); }
}

// ---- Torsion: VS-T-0424, oil-tempered, d 4, OD 26, 4.5 body coils, legs 60/60
{
  const p = byId["VS-T-0424"];
  console.log("\nVS-T-0424 torsion spring");
  const d = 4, D = 22, E = 196500, Nb = 4.5;
  const Na = Nb + (60 + 60) / (3 * Math.PI * D);
  const kTurn = (d ** 4 * E) / (10.8 * D * Na);
  check("rate per turn d^4 E / 10.8 D Na", p.k_turn, kTurn, "N·mm/turn");
  const C = D / d, Ki = (4 * C * C - C - 1) / (4 * C * (C - 1));
  check("inner-fibre factor Ki", p.Ki, Ki);
  const Sy = 0.87 * (1855 / d ** 0.187);
  const M = (Sy * Math.PI * d ** 3) / (32 * Ki);
  check("safe moment", p.M_safe, M, "N·mm");
  check("safe angle", p.theta_safe, (M / kTurn) * 360, "°");
  check("force at 50 mm", p.load, M / 50, "N");
}

// ---- Disc: VS-D-0040, DIN 2093 series A 40 x 20.4 x 2.25, h0 0.9
{
  const p = byId["VS-D-0040"];
  console.log("\nVS-D-0040 disc spring");
  const De = 40, Di = 20.4, t = 2.25, h0 = 0.9, E = 206000, mu = 0.3;
  const dl = De / Di;
  const K1 = (1 / Math.PI) * ((dl - 1) / dl) ** 2 / ((dl + 1) / (dl - 1) - 2 / Math.log(dl));
  check("K1", p.K1, K1);
  const s = 0.75 * h0;
  const F = ((4 * E) / (1 - mu * mu)) * (t ** 4 / (K1 * De * De)) * (s / t) * ((h0 / t - s / t) * (h0 / t - s / (2 * t)) + 1);
  check("F at 0.75 h0, Almen-László", p.load, F, "N");
  check("F at 0.75 h0 against DIN 2093 table (6.5 kN)", p.load, 6500, "N");
}

// ---- Every part: the band matches the load
const bands = [["light", 0, 500], ["medium", 500, 1000], ["heavy", 1000, 1500], ["extra-heavy", 1500, Infinity]];
for (const p of parts) {
  const b = bands.find(([, lo, hi]) => p.load >= lo && p.load < hi)[0];
  if (b !== p.band) { failures++; console.log(`FAIL ${p.id} band ${p.band}, expected ${b}`); }
}
console.log(`\n${parts.length} parts checked for load band.`);
console.log(failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
