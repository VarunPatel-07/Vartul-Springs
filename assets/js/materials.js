// Materials page: move the wire diameter, compare strength.
import { sut } from "./springmath.js";
import { fmt } from "./draw.js";

const root = document.querySelector("[data-materials]");
if (root) {
  const mats = JSON.parse(document.getElementById("materials-data").textContent);
  const input = document.getElementById("mat-d");
  const SCALE = 2400;
  const update = () => {
    const d = parseFloat(input.value);
    document.querySelectorAll("[data-out=d], [data-out=d2]").forEach((el) => (el.textContent = `${fmt(d, 1)} mm`));
    input.setAttribute("aria-valuetext", `${fmt(d, 1)} millimetres`);
    let best = null;
    for (const m of mats) {
      const s = sut(m, d);
      const lo = m.strength[0].from, hi = m.strength[m.strength.length - 1].to;
      const bar = root.querySelector(`.mat-bar[data-id="${m.id}"]`);
      bar.classList.toggle("is-out", !s.inRange);
      bar.querySelector("i").style.width = `${Math.min(100, (s.sut / SCALE) * 100).toFixed(1)}%`;
      bar.querySelector("b").style.left = `${Math.min(100, ((s.sut * m.torsion_static) / SCALE) * 100).toFixed(1)}%`;
      bar.querySelector("[data-v=sut]").textContent = fmt(s.sut);
      bar.querySelector("[data-v=note]").textContent = s.inRange
        ? `${fmt(s.sut * m.torsion_static)} MPa allowed in a compression spring`
        : `Not drawn in this size (${lo} to ${hi} mm)`;
      const row = document.querySelector(`tr[data-id="${m.id}"]`);
      row.classList.toggle("is-dim", !s.inRange);
      row.querySelector("[data-v=sut]").textContent = fmt(s.sut);
      row.querySelector("[data-v=tor]").textContent = fmt(s.sut * m.torsion_static);
      row.querySelector("[data-v=ben]").textContent = fmt(s.sut * m.bending_static);
      if (s.inRange && (!best || s.sut > best.v)) best = { id: m.id, v: s.sut };
    }
    root.querySelectorAll(".mat-bar").forEach((b) => b.classList.toggle("is-best", b.dataset.id === best?.id));
    document.querySelectorAll("tr[data-id]").forEach((r) => r.classList.toggle("is-best", r.dataset.id === best?.id));
  };
  input.addEventListener("input", update);
  update();
}
