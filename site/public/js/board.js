// Task board: renders tasks.json with track tabs, filters and "show more".
// Claiming a task opens a pre-filled GitHub issue.
const $ = (sel) => document.querySelector(sel);
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const LEVEL_LABEL = { "good-first-issue": "Good first issue", intermediate: "Intermediate", advanced: "Advanced" };
const PAGE = 12;

export async function initBoard({ repo, site, trackLabel, stats }) {
  let board = { features: [], tasks: [] };
  let track = "";
  let shown = PAGE;

    // Filters live in the URL so a view can be shared and restored.
    const SELECT_FILTERS = [["feature", "#f-feature"], ["level", "#f-level"], ["status", "#f-status"]];
    const applyFiltersFromUrl = () => {
      const params = new URLSearchParams(location.search);
      const trackParam = params.get("track");
      if (trackParam !== null) {
        const tabs = [...document.querySelectorAll(".track-tabs button")];
        if (tabs.some((b) => b.dataset.track === trackParam)) track = trackParam;
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.track === track)));
      }
      for (const [param, sel] of SELECT_FILTERS) {
        const el = $(sel);
        const value = params.get(param);
        if (el && value !== null && [...el.options].some((o) => o.value === value)) el.value = value;
      }
    };
    const syncFiltersToUrl = () => {
      const params = new URLSearchParams(location.search);
      const values = { track, feature: $("#f-feature")?.value, level: $("#f-level")?.value, status: $("#f-status")?.value };
      for (const [param, value] of Object.entries(values)) {
        if (value) params.set(param, value);
        else params.delete(param);
      }
      const qs = params.toString();
      history.pushState(null, "", location.pathname + (qs ? `?${qs}` : "") + location.hash);
    };
    window.addEventListener("popstate", () => {
      if (!board.tasks.length) return;
      applyFiltersFromUrl();
      shown = PAGE;
      render();
    });

  // First paragraph of the markdown body is the summary; bullets count as criteria.
  const summary = (t) => t.body.split(/\n\s*\n/)[0].replace(/\*\*/g, "");
  const criteria = (t) => (t.body.match(/^- /gm) || []).length;

  const claimUrl = (t) => {
    const f = board.features.find((x) => x.id === t.feature);
    const body = `I'd like to work on **${t.id}: ${t.title}** (${f?.name ?? t.feature}).\n\n${t.body}\n\n**My plan:**\n- \n\n_Claimed from ${site}/#tasks_`;
    return `${repo}/issues/new?${new URLSearchParams({ title: `[${t.id}] ${t.title}`, body })}`;
  };
  const searchUrl = (t) => `${repo}/issues?q=${encodeURIComponent(`is:issue "[${t.id}]"`)}`;

  function render() {
    const feature = $("#f-feature").value, level = $("#f-level").value, status = $("#f-status").value;
    const list = board.tasks.filter(
      (t) => (!track || t.track === track) && (!feature || t.feature === feature) && (!level || t.level === level) && (!status || t.status === status),
    );
    $("#board-count").textContent = `${list.length} task${list.length === 1 ? "" : "s"} match`;
    $("#task-list").innerHTML = list.length
      ? list.slice(0, shown).map((t) => {
          const f = board.features.find((x) => x.id === t.feature);
          const action = t.status === "done"
            ? `<span class="badge done">Shipped</span>`
            : `<span><a href="${searchUrl(t)}" rel="noopener">Taken?</a> · <a class="btn small" href="${claimUrl(t)}" rel="noopener">Claim on GitHub</a></span>`;
          return `<li class="task ${t.status}">
            <header><span class="id">${esc(t.id)}</span><span class="badge ${t.level}">${LEVEL_LABEL[t.level] ?? esc(t.level)}</span><span class="badge track">${trackLabel[t.track] ?? esc(t.track)}</span></header>
            <h3>${esc(t.title)}</h3>
            <p>${esc(summary(t))}</p>
            <span class="ac">${criteria(t)} acceptance criteria</span>
            <footer><span>${esc(f?.name ?? t.feature)}</span>${action}</footer>
          </li>`;
        }).join("")
      : `<li class="empty">No tasks match these filters. Try another track or level.</li>`;
    $("#more").hidden = list.length <= shown;
    $("#more").textContent = `Show more tasks (${list.length - shown} more)`;
  }

  function renderFeatures() {
    $("#features-grid").innerHTML = board.features.map((f) => {
      const tasks = board.tasks.filter((t) => t.feature === f.id);
      const done = tasks.filter((t) => t.status === "done").length;
      return `<article class="feature reveal in">
        <span class="badge track">${trackLabel[f.track] ?? esc(f.track)}</span>
        <h3>${esc(f.name)}</h3>
        <p>${esc(f.summary)}</p>
        <div class="meta"><span>${done} of ${tasks.length} tasks done</span><span>${tasks.length - done} open</span></div>
        <div class="bar" role="img" aria-label="${done} of ${tasks.length} tasks done"><span style="width:${tasks.length ? (100 * done) / tasks.length : 0}%"></span></div>
        <a class="small" href="${repo}/tree/main/${f.module}" rel="noopener"><code>${esc(f.module)}</code></a>
      </article>`;
    }).join("");
  }

  const reset = () => { shown = PAGE; syncFiltersToUrl(); render(); };
  document.querySelectorAll(".track-tabs button").forEach((b) =>
    b.addEventListener("click", () => {
      track = b.dataset.track;
      document.querySelectorAll(".track-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      reset();
    }),
  );
  ["#f-feature", "#f-level", "#f-status"].forEach((id) => $(id).addEventListener("change", reset));
  $("#more").addEventListener("click", () => { shown += PAGE; render(); });

  try {
    board = await (await fetch("/data/tasks.json")).json();
  } catch (e) {
    $("#task-list").innerHTML = `<li class="empty">The task board didn't load. Refresh the page, or read <a href="${repo}/blob/main/tasks.json">tasks.json</a> on GitHub.</li>`;
    $("#features-grid").innerHTML = "";
    return board;
  }
  $("#f-feature").insertAdjacentHTML("beforeend", board.features.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join(""));
  applyFiltersFromUrl();  const open = board.tasks.filter((t) => t.status === "open");
  $("#stats").innerHTML = stats(board, open).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  renderFeatures();
  render();
  return board;
}

// Accessible tabs: click, arrow keys, Home/End. Calls onSelect(name).
export function initTabs(onSelect) {
  const tabs = [...document.querySelectorAll(".tabs [role=tab]")];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    onSelect(tab.dataset.tool);
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length], true);
    });
  });
}

let toastTimer;
export function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}
