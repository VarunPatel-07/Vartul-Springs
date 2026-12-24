// Enquiry form.
// Pre-fills from the URL (part pages and the calculator link here with their numbers).
// Not connected: never sends; builds the enquiry as text to copy or email.
// Connected to Zoho: packs the numbers into one specification field, then posts to Zoho.

const root = document.querySelector("[data-enquiry]");
if (root) init(root);

function init(root) {
  const form = root.querySelector("form");
  const connected = root.dataset.connected === "true";
  const field = (k) => form.querySelector(`[data-key="${k}"]`);
  const q = new URLSearchParams(location.search);

  const ENDS = { sg: "Closed and ground", s: "Closed, not ground", pg: "Open and ground", p: "Open" };
  for (const [k, v] of q) {
    const el = field(k);
    if (el && v) el.value = k === "ends" ? ENDS[v] ?? v : v;
  }
  if (connected && q.get("sent") === "1") root.querySelector("[data-sent]").hidden = false;

  function specText() {
    const lines = [];
    for (const el of form.querySelectorAll("[data-spec]")) {
      if (!el.value) continue;
      const val = el.tagName === "SELECT" ? el.selectedOptions[0].textContent : el.value;
      lines.push(`${el.dataset.spec}: ${val}`);
    }
    return lines.join("\n");
  }

  function wholeText() {
    const v = (k) => field(k)?.value?.trim();
    const t = field("type");
    const parts = [
      `Enquiry for Vartul Springs`,
      ``,
      v("type") ? `Type: ${t.selectedOptions[0].textContent}` : null,
      v("part") ? `Stock part: ${v("part")}` : null,
      v("qty") ? `Quantity: ${v("qty")}` : null,
      specText(),
      ``,
      v("notes") ? `${v("notes")}\n` : null,
      `${v("name") || ""}${v("company") ? ", " + v("company") : ""}`,
      v("email"),
    ];
    return parts.filter((x) => x !== null && x !== undefined).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  const err = root.querySelector("[data-error]");
  function valid() {
    const missing = [];
    if (!field("name").value.trim()) missing.push("your name");
    const email = field("email");
    if (!email.value.trim() || !email.checkValidity()) missing.push("a working email address");
    err.hidden = !missing.length;
    err.textContent = missing.length ? `Please add ${missing.join(" and ")}.` : "";
    if (missing.length) (field("name").value.trim() ? email : field("name")).focus();
    return !missing.length;
  }

  form.addEventListener("submit", (e) => {
    if (!valid()) { e.preventDefault(); return; }
    if (connected) {
      // Zoho Web-to-Lead needs a last name; send the whole name there and the first word as first name.
      const name = field("name").value.trim();
      const first = form.querySelector('input[name="First Name"]');
      if (first && name.includes(" ")) first.value = name.split(/\s+/)[0];
      const spec = form.querySelector("[data-spec-field]");
      if (spec) spec.value = specText();
      return; // the browser posts to Zoho
    }
    e.preventDefault();
    const out = root.querySelector("[data-output]");
    const text = wholeText();
    out.querySelector("[data-text]").value = text;
    const subject = `Spring enquiry${field("part").value ? " " + field("part").value : ""}`;
    out.querySelector("[data-mailto]").href =
      `${out.querySelector("[data-mailto]").href.split("?")[0]}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    out.hidden = false;
    out.querySelector("h2").focus();
  });

  root.querySelector("[data-copy]")?.addEventListener("click", async () => {
    const ta = root.querySelector("[data-text]");
    const msg = root.querySelector("[data-copied]");
    try {
      await navigator.clipboard.writeText(ta.value);
      msg.textContent = "Copied. Paste it into an email to us.";
    } catch {
      ta.select();
      msg.textContent = "Select the text and copy it with your keyboard.";
    }
  });
}
