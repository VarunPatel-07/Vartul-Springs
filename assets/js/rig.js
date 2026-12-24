// The working rig on each family page. A range input moves the spring; the readout and
// the chart marker use the same formula the build used to draw the curve.

import { compression, extension, torsionEnd, discSection, render, bandFor, fmt } from "./draw.js";

const root = document.querySelector("[data-rig]");
if (root) init(root);

function init(root) {
  const c = JSON.parse(root.querySelector("#rig-data").textContent);
  const bands = JSON.parse(root.querySelector("#bands-data").textContent);
  const input = root.querySelector("#rig-input");
  const stage = root.querySelector("[data-stage]");
  const svg = stage.querySelector("svg");
  const chart = root.querySelector("#rig-chart");
  const dot = chart.querySelector(".chart__dot");
  const cross = chart.querySelector(".chart__cross");
  const out = {
    move: root.querySelector("[data-out=move]"),
    value: root.querySelector("[data-out=value]"),
    status: root.querySelector("[data-out=status]"),
  };
  const cd = chart.dataset;
  const ml = +cd.ml, mt = +cd.mt, pw = +cd.pw, ph = +cd.ph, xmax = +cd.xmax, ymax = +cd.ymax, ys = +cd.yscale;

  // disc force, Almen-László
  const discF = (s) => {
    const st = s / c.t;
    return c.cF * st * ((c.ht - st) * (c.ht - st / 2) + 1);
  };

  function scaleFor(W, H) {
    const w = stage.clientWidth - 8;
    const h = Math.min(380, Math.max(260, window.innerHeight * 0.42));
    return Math.min(w / W, h / H);
  }

  function update() {
    const v = parseFloat(input.value);
    let y = 0, force = 0, valueText = "", status = "", moveText = "", geo;
    switch (c.family) {
      case "compression": {
        force = c.k * v; y = force;
        geo = compression({ d: c.d, D: c.D, Nt: c.Nt, L: c.L0 - v, od: c.od, px: 4 });
        // keep the drawing at the free-length scale so it visibly shortens
        const s = scaleFor(c.od + 2, c.L0);
        render(svg, geo, s);
        valueText = fmt(force);
        moveText = `${fmt(v, 1)} mm`;
        const pct = (force * c.tau_per_N) / c.tau_allow * 100;
        status = v >= c.x_solid - 0.05 ? `Solid. Wire at ${fmt(pct)}% of allowable stress${pct > 100 ? ": it would take a set" : ""}.`
          : force > c.load ? `Past the safe working load. Wire at ${fmt(pct)}% of allowable stress.`
          : `Within safe load. Wire at ${fmt(pct)}% of allowable stress.`;
        break;
      }
      case "extension": {
        force = c.Fi + c.k * v; y = force;
        geo = extension({ d: c.d, D: c.D, Nb: c.Nb, od: c.od, x: v, px: 4 });
        const s = scaleFor(c.od + 2, c.height + c.x_safe * 1.2);
        render(svg, geo, s);
        valueText = fmt(force);
        moveText = `${fmt(v, 1)} mm`;
        status = v === 0 ? `Holding: the coils stay closed until the pull passes ${fmt(c.Fi)} N.`
          : force > c.load ? "Past the safe working load." : "Coils open. Force rises from the initial tension.";
        break;
      }
      case "torsion": {
        const M = c.k_deg * v; y = M * ys; force = M / c.r;
        geo = torsionEnd({ d: c.d, D: c.D, l1: c.l1, l2: c.l2, theta: v, px: 3 });
        render(svg, geo, scaleFor(geo.W, geo.H));
        valueText = fmt(M / 1000, 2);
        moveText = `${fmt(v)}°`;
        const Dw = (c.D * c.Nb) / (c.Nb + v / 360);
        status = `${fmt(force)} N at ${c.r} mm. Inside diameter closes to ${fmt(Dw - c.d, 1)} mm.` + (M > c.M_safe ? " Past the safe torque." : "");
        break;
      }
      case "disc": {
        force = discF(v); y = force;
        geo = discSection({ De: c.De, Di: c.Di, t: c.t, h0: c.h0, s: v, mag: 3 });
        render(svg, geo, scaleFor(geo.W, geo.H));
        valueText = fmt(force);
        moveText = `${fmt(v, 3)} mm`;
        const pct = (v / c.h0) * 100;
        status = v >= c.h0 - 0.0001 ? "Flat. Discs should never be pressed flat in service."
          : pct > 75 ? `${fmt(pct)}% of cone height. Beyond the 75% that the load tables use.`
          : `${fmt(pct)}% of cone height.`;
        break;
      }
    }
    const band = force > 0.5 ? bandFor(force, bands) : null;
    chart.setAttribute("class", `chart ${band ? "band-" + band.id : ""}`);
    const px = ml + (Math.min(v, xmax) / xmax) * pw;
    const py = mt + ph - (Math.min(y, ymax) / ymax) * ph;
    dot.setAttribute("cx", px.toFixed(1));
    dot.setAttribute("cy", py.toFixed(1));
    cross.setAttribute("x1", px.toFixed(1));
    cross.setAttribute("x2", px.toFixed(1));
    out.value.textContent = valueText;
    out.move.textContent = moveText;
    out.status.textContent = status + (band ? ` ${band.name} band.` : "");
    input.setAttribute("aria-valuetext", `${moveText}, ${valueText} ${c.family === "torsion" ? "newton metres" : "newtons"}`);
  }

  input.addEventListener("input", update);
  new ResizeObserver(update).observe(stage);
  update();
}
