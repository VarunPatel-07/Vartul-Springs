// Compression spring calculator. Inputs can be pre-filled from the URL (?d=2&od=16&L0=50...),
// which is how part pages open a stock spring here.

import { compression as calc, ticks } from "./springmath.js";
import { compression as drawSpring, render, bandFor, fmt } from "./draw.js";

const root = document.querySelector("[data-calc]");
if (root) init(root);

function init(root) {
  const form = root.querySelector("form");
  const mats = JSON.parse(document.getElementById("materials-data").textContent);
  const bands = JSON.parse(document.getElementById("bands-data").textContent);
  const o = (k) => root.querySelector(`[data-o="${k}"]`);
  const warnList = root.querySelector("[data-warnings]");
  const verdict = root.querySelector("[data-verdict]");
  const svgFree = root.querySelector("[data-free]");
  const svgWork = root.querySelector("[data-work]");
  const chart = root.querySelector("[data-chart]");
  const enquire = root.querySelector("[data-enquire]");

  // pre-fill from the URL
  const q = new URLSearchParams(location.search);
  for (const name of ["mat", "d", "od", "L0", "Nt", "ends", "L1", "alpha"]) {
    if (q.has(name) && form.elements[name]) form.elements[name].value = q.get(name);
  }
  // a stock part arrives without a working length: start it at its safe load, or 75% of travel
  let needDefault = q.has("L0") && !q.has("L1");

  const num = (n) => parseFloat(form.elements[n].value);

  function update() {
    const mat = mats.find((m) => m.id === form.elements.mat.value);
    const inp = {
      mat, d: num("d"), od: num("od"), L0: num("L0"), Nt: num("Nt"),
      ends: form.elements.ends.value, alpha: parseFloat(form.elements.alpha.value),
    };
    const bad = ["d", "od", "L0", "Nt"].filter((k) => !(inp[k] > 0));
    if (bad.length || inp.od <= inp.d * 2) {
      showWarnings([{ level: "stop", title: "Check the dimensions", text: inp.od <= inp.d * 2 ? "The outside diameter must be more than twice the wire diameter." : "Wire diameter, outside diameter, free length and coils must all be above zero." }]);
      return;
    }
    if (needDefault) {
      needDefault = false;
      const pre = calc({ ...inp, L1: inp.L0 });
      const x = Math.min(0.75 * pre.xs, pre.Fsafe / pre.k);
      form.elements.L1.value = (inp.L0 - x).toFixed(1);
    }
    inp.L1 = num("L1");
    if (!(inp.L1 >= 0)) {
      showWarnings([{ level: "stop", title: "Enter the working length", text: "The length the spring is squeezed to when it carries the working load." }]);
      return;
    }
    const r = calc(inp);

    // outputs
    o("F").textContent = fmt(Math.max(0, r.F));
    o("k").textContent = fmt(r.k, 2);
    o("x").textContent = fmt(r.x, 1);
    o("tau").textContent = fmt(Math.max(0, r.tau));
    o("tauA").textContent = fmt(r.tauA);
    o("Ls").textContent = fmt(r.Ls, 1);
    o("Fs").textContent = fmt(r.Fs);
    o("taus").textContent = fmt(r.taus);
    o("Na").textContent = fmt(r.Na, 2);
    o("C").textContent = fmt(r.C, 2);
    o("sut").textContent = fmt(r.sut);
    o("ycr").textContent = r.stableAlways || !isFinite(r.ycr) ? "Never: stable at any travel" : `${fmt(r.ycr, 1)} mm of travel`;
    const pct = (r.tau / r.tauA) * 100;
    const band = r.F > 0.5 ? bandFor(r.F, bands) : null;
    verdict.className = `verdict ${band ? "field band-" + band.id : ""}`;
    o("summary").textContent = `${fmt(r.x, 1)} mm of travel at ${fmt(r.k, 2)} N/mm. The wire is at ${fmt(pct)}% of its allowable stress.` + (band ? ` ${band.name} load band.` : "");

    // warnings, in plain language
    const w = [];
    if (r.x < 0) w.push({ level: "stop", title: "Working length is longer than the free length", text: "A compression spring only pushes when it is shorter than its free length. Shorten the working length or lengthen the spring." });
    if (inp.L1 <= r.Ls) w.push({ level: "stop", title: "It goes solid before it reaches the working length", text: `The coils touch at ${fmt(r.Ls, 1)} mm. Add free length, use fewer coils or thinner wire.` });
    if (pct > 100) w.push({ level: "stop", title: "Overstressed at the working load", text: `The wire is at ${fmt(pct)}% of what it can take without taking a set. It will come back shorter. Use thicker wire, a smaller coil diameter or a stronger material.` });
    else if (pct > 85) w.push({ level: "warn", title: "Close to the stress limit", text: `${fmt(pct)}% of allowable. Fine for a static load, but leave margin if it cycles.` });
    if (r.x > 0.85 * r.xs && inp.L1 > r.Ls) w.push({ level: "warn", title: "Uses more than 85% of the travel to solid", text: "Near solid the end coils close first and the rate climbs. Allow at least 15% spare." });
    if (r.taus > r.tauA) w.push({ level: "info", title: "Would take a set if pushed solid", text: `At solid the stress is ${fmt(r.taus)} MPa against ${fmt(r.tauA)} allowed. Fine if your design stops it before solid.` });
    if (!r.stableAlways && r.ycr < r.x) w.push({ level: "stop", title: "It will buckle", text: `With these end conditions it bows sideways after ${fmt(r.ycr, 1)} mm of travel. Guide it in a bore or over a rod, shorten it, or use a larger diameter.` });
    else if (!r.stableAlways && isFinite(r.ycr) && r.ycr < r.xs) w.push({ level: "info", title: "Could buckle if pushed further", text: `Stable at the working length, but it buckles after ${fmt(r.ycr, 1)} mm of travel.` });
    if (r.C < 4) w.push({ level: "warn", title: "Spring index below 4", text: "The coil is tight for the wire. It is hard to wind and the inside of the coil is highly stressed. Use a bigger coil or thinner wire." });
    if (r.C > 12) w.push({ level: "warn", title: "Spring index above 12", text: "Springs this open tangle in the bin and hold their diameter poorly. Expect wider tolerances." });
    if (r.Na < 3) w.push({ level: "warn", title: "Fewer than 3 active coils", text: "The rate is less predictable with so few coils." });
    if (!r.inRange) w.push({ level: "warn", title: "Wire size outside this material's data", text: `${mat.name} strength data covers ${mat.strength[0].from} to ${mat.strength[mat.strength.length - 1].to} mm. The strength shown is extrapolated.` });
    if (!w.length) w.push({ level: "ok", title: "No problems found", text: "Within stress, travel and stability limits for a static load." });
    showWarnings(w);

    // drawings: free and at working length, same scale
    const scale = Math.min(150 / (inp.od + 2), 280 / inp.L0);
    const Lw = Math.max(r.Ls, Math.min(inp.L0, inp.L1));
    render(svgFree, drawSpring({ d: inp.d, D: r.D, Nt: inp.Nt, L: inp.L0, od: inp.od, px: scale }), scale);
    render(svgWork, drawSpring({ d: inp.d, D: r.D, Nt: inp.Nt, L: Lw, od: inp.od, px: scale }), scale);
    svgWork.setAttribute("class", `part-svg ${band ? "band-" + band.id : "steel"}`);

    drawChart(r);

    const p = new URLSearchParams({
      type: "compression", mat: mat.id, d: inp.d, od: inp.od, L0: inp.L0, Nt: inp.Nt, ends: inp.ends,
      L1: inp.L1, F1: Math.round(r.F), k: r.k.toFixed(2),
    });
    enquire.href = `${enquire.pathname}?${p}`;
    history.replaceState(null, "", `?${new URLSearchParams({ mat: mat.id, d: inp.d, od: inp.od, L0: inp.L0, Nt: inp.Nt, ends: inp.ends, L1: inp.L1, alpha: inp.alpha })}`);
  }

  function showWarnings(list) {
    warnList.innerHTML = "";
    for (const w of list) {
      const li = document.createElement("li");
      li.className = w.level;
      const label = { stop: "Problem: ", warn: "Check: ", info: "Note: ", ok: "" }[w.level];
      li.innerHTML = `<strong></strong><span></span>`;
      li.querySelector("strong").textContent = label + w.title;
      li.querySelector("span").textContent = w.text;
      warnList.append(li);
    }
  }

  function drawChart(r) {
    const W = 440, H = 320, ml = 64, mr = 16, mt = 22, mb = 54, pw = W - ml - mr, ph = H - mt - mb;
    const xt = ticks(Math.max(r.xs, r.x)), yt = ticks(Math.max(r.Fs, r.F));
    const X = (v) => ml + (v / xt.top) * pw, Y = (v) => mt + ph - (v / yt.top) * ph;
    let s = `<g class="chart__grid">${yt.ticks.map((t) => `<line x1="${ml}" x2="${ml + pw}" y1="${Y(t)}" y2="${Y(t)}"/>`).join("")}</g>`;
    s += `<g class="chart__axis"><line x1="${ml}" x2="${ml}" y1="${mt}" y2="${mt + ph}"/><line x1="${ml}" x2="${ml + pw}" y1="${mt + ph}" y2="${mt + ph}"/></g>`;
    s += `<g class="chart__labels">${yt.ticks.map((t) => `<text x="${ml - 10}" y="${Y(t) + 5}" text-anchor="end">${fmt(t, yt.step < 1 ? 1 : 0)}</text>`).join("")}`;
    s += xt.ticks.map((t) => `<text x="${X(t)}" y="${mt + ph + 24}" text-anchor="middle">${fmt(t, xt.step < 1 ? 1 : 0)}</text>`).join("");
    s += `<text class="chart__title" x="${ml + pw}" y="${H - 6}" text-anchor="end">Travel, mm</text><text class="chart__title" x="${ml}" y="${mt - 8}">Force, N</text></g>`;
    s += `<polyline class="chart__line" points="${X(0)},${Y(0)} ${X(r.xs)},${Y(r.Fs)}"/>`;
    const safeX = r.Fsafe / r.k;
    if (safeX < r.xs) s += `<g class="chart__mark"><circle cx="${X(safeX)}" cy="${Y(r.Fsafe)}" r="5"/><text x="${X(safeX) - 10}" y="${Y(r.Fsafe) - 12}" text-anchor="end">Stress limit</text></g>`;
    s += `<g class="chart__mark"><circle cx="${X(r.xs)}" cy="${Y(r.Fs)}" r="5"/><text x="${X(r.xs) - 10}" y="${Y(r.Fs) - 12}" text-anchor="end">Solid</text></g>`;
    if (r.x > 0 && r.x <= r.xs) s += `<line class="chart__cross" x1="${X(r.x)}" x2="${X(r.x)}" y1="${mt}" y2="${mt + ph}"/><circle class="chart__dot" cx="${X(r.x)}" cy="${Y(r.F)}" r="8"/>`;
    chart.innerHTML = s;
    const band = r.F > 0.5 ? bandFor(r.F, bands) : null;
    chart.setAttribute("class", `chart ${band ? "band-" + band.id : ""}`);
  }

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
}
