// DesignPath live demo: contrast checker, token generator, icon pack and
// components. The maths comes straight from the repo's lib/ folder.
import { parseHex, toHex, contrastRatio, verdicts, nearestPassing } from "/lib/contrast.js";
import { tonalScale, typeScale, spacingScale, toCss, RATIOS } from "/lib/palette.js";
import { initBoard, initTabs, toast, esc } from "./board.js";

const REPO = "https://github.com/SJA-Pathway/DesignPath";
const $ = (sel) => document.querySelector(sel);

// Paired colour + hex inputs that stay in sync. Calls onChange with a valid hex.
function colorInput(name, initial, onChange) {
  const pick = $(`#${name}-pick`), hex = $(`#${name}-hex`);
  const set = (v) => { pick.value = v; hex.value = v; hex.removeAttribute("aria-invalid"); };
  pick.addEventListener("input", () => { hex.value = pick.value; hex.removeAttribute("aria-invalid"); onChange(); });
  hex.addEventListener("input", () => {
    const rgb = parseHex(hex.value);
    if (!rgb) { hex.setAttribute("aria-invalid", "true"); return; }
    hex.removeAttribute("aria-invalid"); pick.value = toHex(rgb); onChange();
  });
  set(initial);
  return { get: () => pick.value, set };
}

// ---------------------------------------------------------------- Contrast
const SAMPLE = { fg: "#c9952f", bg: "#fffdf8" };
const fg = colorInput("fg", SAMPLE.fg, renderContrast);
const bg = colorInput("bg", SAMPLE.bg, renderContrast);

function renderContrast() {
  const f = fg.get(), b = bg.get();
  const r = contrastRatio(f, b), v = verdicts(r);
  $("#c-preview").style.background = b;
  $("#c-preview").style.color = f;
  const rows = [
    ["AA normal text", "4.5:1", v.aaNormal], ["AA large text", "3:1", v.aaLarge],
    ["AAA normal text", "7:1", v.aaaNormal], ["AAA large text", "4.5:1", v.aaaLarge],
    ["UI components", "3:1", v.uiComponents],
  ];
  let fix = "";
  if (!v.aaNormal) {
    const n = nearestPassing(f, b, 4.5);
    fix = n
      ? `<div class="fix"><span class="sw" style="background:${n}"></span><p>Nearest text colour that passes AA on this background: <code>${n}</code> (${contrastRatio(n, b).toFixed(2)}:1). Same hue, adjusted lightness.</p><button class="btn small" type="button" id="use-fix" data-hex="${n}">Use it</button></div>`
      : `<div class="fix"><p>No lightness of this hue reaches 4.5:1 on this background. Try a darker or lighter background.</p></div>`;
  }
  $("#c-out").innerHTML =
    `<div class="ratio"><b>${r.toFixed(2)}</b><span>: 1 contrast ratio</span></div>` +
    `<ul class="verdicts">${rows.map(([n, need, ok]) => `<li class="${ok ? "pass" : "fail"}"><b>${ok ? "Pass" : "Fail"}</b>${n}<small>needs ${need}</small></li>`).join("")}</ul>` + fix;
  $("#use-fix")?.addEventListener("click", (e) => { fg.set(e.currentTarget.dataset.hex); renderContrast(); toast("Text colour updated"); });
}
$("#c-reset").addEventListener("click", () => { fg.set(SAMPLE.fg); bg.set(SAMPLE.bg); renderContrast(); });

// ------------------------------------------------------------------ Tokens
$("#t-ratio").innerHTML = Object.entries(RATIOS).map(([n, r]) => `<option value="${r}" ${r === 1.25 ? "selected" : ""}>${n} (${r})</option>`).join("");
const brand = colorInput("brand", "#2f7d7a", renderTokens);
["#t-base", "#t-ratio", "#t-unit"].forEach((id) => $(id).addEventListener("change", renderTokens));

function renderTokens() {
  const scale = tonalScale(brand.get());
  const type = typeScale(+$("#t-base").value, +$("#t-ratio").value);
  const space = spacingScale(+$("#t-unit").value);
  // Hand the palette to the Components tab.
  $("#p-components").style.setProperty("--brand-light", scale[600]);
  $("#p-components").style.setProperty("--brand-dark", scale[300]);
  const maxSpace = Math.max(...Object.values(space));
  $("#t-out").innerHTML =
    `<div class="group"><h4>Tonal scale</h4><div class="swatches">${Object.entries(scale).map(([k, hex], i) => {
      const onWhite = contrastRatio(hex, "#ffffff");
      return `<div class="swatch" style="animation-delay:${i * 30}ms"><i style="background:${hex}"></i><span><b>${k}</b>${hex}<br>${onWhite >= 4.5 ? "AA on white" : contrastRatio(hex, "#000000") >= 4.5 ? "AA on black" : "decorative"}</span></div>`;
    }).join("")}</div></div>` +
    `<div class="group"><h4>Type scale</h4><ul class="type-list">${Object.entries(type).reverse().map(([k, px]) => `<li><code>${k} · ${px}px</code><span style="font-size:${Math.min(px, 44)}px">Clear before clever</span></li>`).join("")}</ul></div>` +
    `<div class="group"><h4>Spacing</h4><ul class="space-list">${Object.entries(space).filter(([k]) => +k).map(([k, px]) => `<li><code>space-${k}</code><i style="width:${(px / maxSpace) * 100}%"></i>${px}px</li>`).join("")}</ul></div>` +
    `<div class="group"><h4>CSS custom properties</h4><pre class="json"><code>${esc(toCss({ scale, type, space }))}</code></pre></div>`;
}

// ------------------------------------------------------------------- Icons
let icons = [];
const svg = (i) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${i.body}</svg>`;
function renderIcons() {
  const q = $("#i-q").value.trim().toLowerCase();
  const list = icons.filter((i) => !q || i.name.includes(q) || i.tags.some((t) => t.includes(q)));
  $("#i-count").textContent = `${list.length} of ${icons.length} icons`;
  $("#i-grid").innerHTML = list.length
    ? list.map((i, n) => `<li><button type="button" data-name="${i.name}" style="animation-delay:${Math.min(n, 20) * 15}ms" aria-label="Copy ${i.name} icon SVG">${svg(i)}<span>${i.name}</span></button></li>`).join("")
    : `<li class="icon-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4M8.5 11h5"/></svg><p>No icon matches “${esc(q)}” yet. Try “arrow” or “delete”, or <a href="${REPO}/issues/new?title=${encodeURIComponent(`Icon request: ${q}`)}">request it on GitHub</a>.</p></li>`;
}
$("#i-q").addEventListener("input", renderIcons);
$("#i-grid").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-name]"); if (!b) return;
  const i = icons.find((x) => x.name === b.dataset.name);
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${i.body}</svg>`;
  try { await navigator.clipboard.writeText(markup); toast(`Copied ${i.name}.svg`); } catch (err) { toast("Copy is blocked here. Open icons/svg on GitHub instead."); }
});
const iconsLoaded = fetch("/data/icons.json").then((r) => r.json()).then((d) => { icons = d.icons; renderIcons();})
  .catch(() => { $("#i-grid").innerHTML = `<li class="icon-empty"><p>The icon pack didn't load. Refresh the page, or browse <a href="${REPO}/tree/main/icons/svg">icons/svg</a> on GitHub.</p></li>`; });

// -------------------------------------------------------------- Components
$("#p-components").addEventListener("click", (e) => {
  const b = e.target.closest("[data-toast]"); if (!b) return;
  $("#ds-alert-title").textContent = b.dataset.toast;
  $("#ds-alert-text").textContent = `You pressed “${b.textContent.trim()}”. The alert uses role="status", so screen readers announce it politely.`;
  $("#ds-alert").animate([{ transform: "scale(.98)", opacity: .6 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-out" });
});
$("#ds-switch").addEventListener("click", (e) => {
  const on = e.currentTarget.getAttribute("aria-checked") !== "true";
  e.currentTarget.setAttribute("aria-checked", String(on));
  $("#ds-switch-state").textContent = on ? "on" : "off";
});
$("#ds-email").addEventListener("input", (e) => {
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value);
  const field = $("#email-field");
  field.toggleAttribute("data-invalid", !ok);
  e.target.setAttribute("aria-invalid", String(!ok));
  $("#ds-email-hint").textContent = ok ? "We'll send review requests here." : "Enter an email like name@example.com.";
});

// -------------------------------------------------------------------- Init
initTabs(() => {});
renderContrast();
renderTokens();
iconsLoaded.finally(() => initBoard({
  repo: REPO,
  site: "https://designpath.sjapathway.com",
  trackLabel: { design: "Design", web: "Web development", ai: "AI feature", content: "Docs & content" },
  stats: (b, open) => [
    ["Open tasks", open.length],
    ["Good first issues", open.filter((t) => t.level === "good-first-issue").length],
    ["AI tasks", open.filter((t) => t.track === "ai").length],
    ["Icons", icons.length],
  ],
}));
