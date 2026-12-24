// The press on the home page.
// A real range input sits over the plate. Dragging (or arrow keys) sets the travel in mm.
// Force = k x, with k calculated at build time from the spring's dimensions.
// Pointer release, or Escape, lets go: the plate springs back with a damped bounce.

import { compression, render, bandFor, fmt, reducedMotion } from "./draw.js";

const root = document.querySelector("[data-press]");
if (root) init(root);

function init(root) {
  const c = JSON.parse(root.querySelector("#press-data").textContent);
  const bands = c.bands;
  const rig = root.querySelector(".press__rig");
  const input = root.querySelector(".press__input");
  const svg = root.querySelector(".press__spring svg");
  const headline = root.querySelector(".press__headline");
  const squash = root.querySelector(".press__squash");
  const out = {
    force: root.querySelector("[data-out=force]"),
    band: root.querySelector("[data-out=band]"),
    travel: root.querySelector("[data-out=travel]"),
    stress: root.querySelector("[data-out=stress]"),
    warn: root.querySelector("[data-out=warn]"),
  };
  const docStyle = document.documentElement.style;

  // Headline sizing: find the size at rest that fills the column at width 60,
  // then on each frame shrink the size with the spring and widen the letters to match.
  const W_REST = 56;
  let baseSize = 100;
  function fitHeadline() {
    headline.style.setProperty("--hl-wdth", `${W_REST}%`);
    let size = 200;
    headline.style.setProperty("--hl-size", `${size}px`);
    const availW = squash.clientWidth;
    const availH = c.L0 * mmScale();
    for (let i = 0; i < 30; i++) {
      const tooWide = headline.scrollWidth > availW;
      const tooTall = headline.offsetHeight > availH;
      if (!tooWide && !tooTall) break;
      size *= 0.94;
      headline.style.setProperty("--hl-size", `${size}px`);
    }
    baseSize = size;
  }
  function mmScale() {
    return parseFloat(getComputedStyle(rig).getPropertyValue("--mm")) || 4;
  }

  let x = 0; // plate travel in mm; may go below 0 while the plate bounces
  let anim = 0;
  let dragging = false;

  function draw() {
    const xs = Math.max(0, x); // the spring cannot grow past its free length
    const L = c.L0 - xs;
    const F = c.k * xs;
    rig.style.setProperty("--travel", x.toFixed(2));
    rig.style.setProperty("--L", L.toFixed(2));
    render(svg, compression({ d: c.d, D: c.D, Nt: c.Nt, L, od: c.od, px: mmScale() }));

    // headline squashed by the same plate
    const ratio = L / c.L0;
    const wdth = Math.min(150, W_REST / ratio);
    headline.style.setProperty("--hl-size", `${(baseSize * ratio).toFixed(1)}px`);
    headline.style.setProperty("--hl-wdth", `${wdth.toFixed(1)}%`);

    // colour is load
    const band = F > 0.5 ? bandFor(F, bands) : null;
    docStyle.setProperty("--field", band ? band.hex : "#FFFFFF");
    svg.closest(".press__spring").className = `press__spring ${band ? "band-" + band.id : ""}`;

    const tau = F * c.tau_per_N;
    out.force.textContent = fmt(F);
    out.travel.textContent = fmt(xs, 1);
    out.stress.textContent = fmt((tau / c.tau_allow) * 100);
    out.band.textContent = band
      ? `${band.name} load: ${band.colour}`
      : "No load";
    const over = F > c.load;
    out.warn.hidden = !over;
    input.setAttribute(
      "aria-valuetext",
      `${fmt(xs, 1)} millimetres, ${fmt(F)} newtons, ${band ? band.name.toLowerCase() + " load" : "no load"}${over ? ", past the safe load" : ""}`,
    );
  }

  function setFromInput() {
    cancelAnimationFrame(anim);
    x = parseFloat(input.value);
    draw();
  }

  function release() {
    cancelAnimationFrame(anim);
    if (reducedMotion() || x <= 0) {
      x = 0; input.value = 0; draw(); return;
    }
    // damped oscillation about zero, slowed so the eye can follow it
    const x0 = x, w = 2 * Math.PI * 1.7, zeta = 0.2;
    const wd = w * Math.sqrt(1 - zeta * zeta);
    const t0 = performance.now();
    const step = (now) => {
      const t = (now - t0) / 1000;
      x = x0 * Math.exp(-zeta * w * t) * Math.cos(wd * t);
      if (Math.abs(x) < 0.05 && t > 0.3) { x = 0; input.value = 0; draw(); return; }
      input.value = Math.max(0, x).toFixed(1);
      draw();
      anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  input.addEventListener("input", setFromInput);
  input.addEventListener("pointerdown", () => { dragging = true; cancelAnimationFrame(anim); });
  window.addEventListener("pointerup", () => { if (dragging) { dragging = false; release(); } });
  window.addEventListener("pointercancel", () => { if (dragging) { dragging = false; release(); } });
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); release(); } });

  const refit = () => { fitHeadline(); draw(); };
  new ResizeObserver(refit).observe(squash);
  document.fonts?.ready.then(refit);
  root.classList.add("is-live");
  refit();
}
