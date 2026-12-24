// Spring drawing in the browser, for the parts that move (press, rigs, calculator).
// The geometry matches layouts/_partials/draw/helix.html and draw/part.html,
// which draw the static versions at build time.

const f = (n) => n.toFixed(2);

/** Side view of a helix. Returns { back, fronts[] } as SVG path data (mm). */
export function helix({ d, R, turns, p, ends = 0, y0, cx, H, bow = 0 }) {
  const S = 36;
  const n = Math.ceil(turns * S);
  let back = "", front = "", prev = -1;
  const fronts = [];
  const top = ends ? y0 + 2 * d + p * (turns - 2) : y0 + p * turns;
  for (let i = 0; i <= n; i++) {
    const t = Math.min(i / S, turns);
    let y;
    if (ends) {
      if (t < 1) y = y0 + d * t;
      else if (t <= turns - 1) y = y0 + d + p * (t - 1);
      else y = y0 + d + p * (turns - 2) + d * (t - (turns - 1));
    } else y = y0 + p * t;
    const a = 2 * Math.PI * t;
    const x = cx + R * Math.sin(a) + bow * Math.sin((Math.PI * (y - y0)) / (top - y0 || 1));
    const pt = `${f(x)} ${f(H - y)}`;
    const isFront = Math.cos(a) > 0 ? 1 : 0;
    if (prev === -1) {
      if (isFront) front = `M${pt}`; else back = `M${pt}`;
    } else if (isFront === prev) {
      if (isFront) front += ` L${pt}`; else back += ` L${pt}`;
    } else if (isFront) {
      back += ` L${pt}`; front = `M${pt}`;
    } else {
      front += ` L${pt}`; fronts.push(front); front = ""; back += ` M${pt}`;
    }
    prev = isFront;
  }
  if (front) fronts.push(front);
  return { back, fronts };
}

export function wire(h, d, o) {
  let s = `<path d="${h.back}" class="w-back" stroke-width="${d.toFixed(3)}"/>`;
  for (const fr of h.fronts) {
    s += `<path d="${fr}" class="w-edge" stroke-width="${(d + 2 * o).toFixed(3)}"/><path d="${fr}" class="w-fill" stroke-width="${d.toFixed(3)}"/>`;
  }
  return s;
}

/** Compression spring at length L. Returns { W, H, body }. */
export function compression({ d, D, Nt, L, od, px = 3 }) {
  const o = 1.1 / px, pad = 2 * o + 0.5;
  const Na = Nt - 2;
  const p = (L - 3 * d) / Na;
  const W = od + 2 * pad, H = L;
  const h = helix({ d, R: D / 2, turns: Nt, p, ends: 1, y0: d / 2, cx: W / 2, H });
  return { W, H, body: wire(h, d, o) };
}

/** Extension spring stretched by x. */
export function extension({ d, D, Nb, od, x = 0, px = 3 }) {
  const o = 1.1 / px, pad = 2 * o + 0.5;
  const p = d + x / Nb;
  const bodyLen = p * Nb + d;
  const W = od + 2 * pad, H = 2 * D + bodyLen;
  const cx = W / 2, rl = (D - d) / 2;
  const h = helix({ d, R: D / 2, turns: Nb, p, ends: 0, y0: D + d / 2, cx, H });
  const loop = (cy) =>
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rl)}" class="w-edge" stroke-width="${(d + 2 * o).toFixed(3)}"/>` +
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rl)}" class="w-fill" stroke-width="${d.toFixed(3)}"/>`;
  return { W, H, body: loop(H - D / 2) + loop(D / 2) + wire(h, d, o) };
}

/** Torsion spring seen along its axis, moving leg turned by theta degrees.
 *  Fixed leg points left; the moving leg starts pointing right and turns anticlockwise. */
export function torsionEnd({ d, D, l1, l2, theta = 0, px = 3 }) {
  const o = 1.1 / px;
  const R = D / 2;
  const size = 2 * Math.max(l1, l2) + 2 * d + 8;
  const c = size / 2;
  const sw = (d + 2 * o).toFixed(3), fw = d.toFixed(3);
  // fixed leg leaves the coil tangentially at the bottom, going left
  const fixed = `M${f(c)} ${f(c + R)} L${f(c - l1)} ${f(c + R)}`;
  // moving leg leaves tangentially at the top, rotated by theta about the axis
  const a = (-theta * Math.PI) / 180;
  const rot = (x, y) => {
    const dx = x - c, dy = y - c;
    return [c + dx * Math.cos(a) - dy * Math.sin(a), c + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const [x1, y1] = rot(c, c - R), [x2, y2] = rot(c + l2, c - R);
  const moving = `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`;
  // free position of the moving leg, dashed
  const ghost = `M${f(c)} ${f(c - R)} L${f(c + l2)} ${f(c - R)}`;
  const body =
    `<path d="${ghost}" class="ghost" stroke-width="1.2" stroke-dasharray="3 3"/>` +
    `<circle cx="${f(c)}" cy="${f(c)}" r="${f(R)}" class="w-edge" stroke-width="${sw}"/>` +
    `<circle cx="${f(c)}" cy="${f(c)}" r="${f(R)}" class="w-fill" stroke-width="${fw}"/>` +
    `<path d="${fixed}" class="w-edge" stroke-width="${sw}"/><path d="${fixed}" class="w-fill" stroke-width="${fw}"/>` +
    `<path d="${moving}" class="w-edge" stroke-width="${sw}"/><path d="${moving}" class="w-fill" stroke-width="${fw}"/>` +
    `<circle cx="${f(c)}" cy="${f(c)}" r="${f(Math.max(1, R - d / 2 - 1.2))}" class="arbor"/>`;
  return { W: size, H: size, body };
}

/** Disc spring half section between two plates, height exaggerated by mag. */
export function discSection({ De, Di, t, h0, s = 0, mag = 4 }) {
  const h = Math.max(0, h0 - s);
  const W = De + 8, plate = 2.4;
  const H = (t + h0) * mag + 2 * plate + 2;
  const cx = W / 2, ro = De / 2, ri = Di / 2;
  const base = H - plate - 1;
  const yo = base, yi = base - h * mag; // bottom of outer rim, bottom of inner edge
  const T = t * mag;
  const half = (sgn) =>
    `M${f(cx + sgn * ro)} ${f(yo)} L${f(cx + sgn * ri)} ${f(yi)} L${f(cx + sgn * ri)} ${f(yi - T)} L${f(cx + sgn * ro)} ${f(yo - T)} Z`;
  const topPlate = yi - T;
  const body =
    `<rect x="0" y="${f(base)}" width="${f(W)}" height="${plate}" class="plate"/>` +
    `<rect x="0" y="${f(topPlate - plate)}" width="${f(W)}" height="${plate}" class="plate"/>` +
    `<path d="${half(-1)}" class="disc" stroke-width="0.35"/><path d="${half(1)}" class="disc" stroke-width="0.35"/>` +
    `<path d="M${f(cx)} ${f(topPlate - plate - 1)} V${f(base + plate + 1)}" class="axis" stroke-width="0.3" stroke-dasharray="2 1.2"/>`;
  return { W, H, body };
}

export function render(svg, { W, H, body }, cssScale) {
  svg.setAttribute("viewBox", `0 0 ${f(W)} ${f(H)}`);
  svg.style.setProperty("--w", f(W));
  svg.style.setProperty("--h", f(H));
  if (cssScale) {
    svg.style.width = `${W * cssScale}px`;
    svg.style.height = `${H * cssScale}px`;
  }
  svg.querySelector("g").innerHTML = body;
}

export function bandFor(force, bands) {
  return bands.find((b) => force >= b.from && force < b.up_to) || bands[bands.length - 1];
}

export const fmt = (n, dp = 0) =>
  n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
