// Filters for the stock shelf and table. Without JavaScript everything is shown.
// State lives in the URL (?family=disc&band=heavy&min=500) so a filtered view can be shared.

const form = document.querySelector("[data-filters]");
if (form) {
  const items = [...document.querySelectorAll(".shelf__item, tbody tr[data-band]")];
  const count = form.querySelector("[data-count]");
  const params = new URLSearchParams(location.search);
  for (const name of ["family", "band"]) {
    const wanted = params.getAll(name).flatMap((v) => v.split(","));
    form.querySelectorAll(`input[name=${name}]`).forEach((i) => (i.checked = wanted.includes(i.value)));
  }
  form.min.value = params.get("min") ?? "";
  form.max.value = params.get("max") ?? "";

  const apply = () => {
    const fams = [...form.querySelectorAll("input[name=family]:checked")].map((i) => i.value);
    const bands = [...form.querySelectorAll("input[name=band]:checked")].map((i) => i.value);
    const min = parseFloat(form.min.value), max = parseFloat(form.max.value);
    let shown = 0;
    for (const el of items) {
      const load = parseFloat(el.dataset.load);
      const ok =
        (!fams.length || fams.includes(el.dataset.family)) &&
        (!bands.length || bands.includes(el.dataset.band)) &&
        (isNaN(min) || load >= min) &&
        (isNaN(max) || load <= max);
      el.hidden = !ok;
      if (ok && el.tagName === "TR") shown++;
    }
    count.textContent = shown === 1 ? "1 part" : `${shown} parts`;
    const q = new URLSearchParams();
    if (fams.length) q.set("family", fams.join(","));
    if (bands.length) q.set("band", bands.join(","));
    if (!isNaN(min)) q.set("min", min);
    if (!isNaN(max)) q.set("max", max);
    history.replaceState(null, "", q.toString() ? `?${q}` : location.pathname);
  };
  form.addEventListener("input", apply);
  form.hidden = false;
  apply();
}
