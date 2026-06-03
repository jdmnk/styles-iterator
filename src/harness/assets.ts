export const harnessCss = `
:root {
  color-scheme: light dark;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  background: #101010;
  color: #f2f2f2;
}
* { box-sizing: border-box; }
body { margin: 0; background: #101010; }
.header {
  position: sticky;
  top: 0;
  z-index: 5;
  display: grid;
  gap: 12px;
  padding: 14px 18px;
  background: #101010;
  border-bottom: 1px solid #2a2a2a;
}
.header-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
h1 { font-size: 15px; margin: 0; letter-spacing: 0; }
.meta { color: #a8a8a8; font-size: 12px; }
label { display: inline-flex; align-items: center; gap: 6px; color: #c6c6c6; font-size: 12px; }
input[type="checkbox"] { margin: 0; }
select, button {
  border: 1px solid #3a3a3a;
  border-radius: 8px;
  background: #1b1b1b;
  color: #f2f2f2;
  padding: 8px 10px;
  font: inherit;
  font-size: 13px;
}
button { cursor: pointer; }
button:hover { background: #242424; }
button:disabled { cursor: not-allowed; opacity: 0.5; }
.closed-tray {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  color: #a8a8a8;
  font-size: 12px;
}
.closed-tray button { padding: 6px 8px; font-size: 12px; }
.grid {
  display: grid;
  gap: 16px;
  padding: 16px;
  align-items: start;
  overflow-x: auto;
}
.card {
  min-width: 0;
  min-height: 320px;
  border: 1px solid #2b2b2b;
  border-radius: 8px;
  background: #171717;
  overflow: hidden;
  resize: both;
}
.card-header {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid #252525;
}
.card-title { display: flex; justify-content: space-between; gap: 8px; align-items: start; }
.name { font-weight: 700; font-size: 13px; }
.id { color: #a8a8a8; font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.status { font-size: 11px; padding: 3px 7px; border-radius: 7px; background: #2a2a2a; color: #dedede; white-space: nowrap; }
.status.ready { background: #173324; color: #b9f2cf; }
.status.failed { background: #3b171a; color: #ffd1d6; }
.status.accepted { background: #31301d; color: #f4e8a8; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }
.actions a { color: #ededed; text-decoration: none; font-size: 12px; padding: 8px 10px; border: 1px solid #3a3a3a; border-radius: 8px; }
.summary, .diff { color: #d0d0d0; font-size: 12px; line-height: 1.5; white-space: pre-wrap; max-height: 180px; overflow: auto; background: #101010; padding: 10px; border-radius: 8px; }
.frame-shell {
  overflow: auto;
  background: #0b0b0b;
  min-height: 180px;
  resize: both;
}
iframe { display: block; border: 0; background: white; transform-origin: top left; }
.empty { padding: 40px; color: #a8a8a8; }
.error { color: #fecdd3; font-size: 12px; white-space: pre-wrap; }
`;

export const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>styles-iterator</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <div id="app"></div>
  <script src="/client.js"></script>
</body>
</html>`;

export const harnessClientJs = `
const state = {
  route: "/",
  viewportName: "responsive",
  scale: 0.75,
  strategy: "cherry-pick",
  readyOnly: false,
  autoRefresh: false,
  autoRefreshIntervalMs: 10000,
  autoRefreshTimer: null,
  autoRefreshTimerKey: "",
  gridColumns: "auto",
  closedIds: new Set(),
  cards: new Map(),
  defaultsApplied: false,
  session: null,
};

function routeUrl(base, route) {
  const url = new URL(base);
  url.pathname = route.startsWith("/") ? route : "/" + route;
  return url.href;
}

async function fetchSession() {
  const response = await fetch("/api/session");
  if (!response.ok) throw new Error(await response.text());
  const nextSession = await response.json();
  state.session = nextSession;
  applyHarnessDefaults(nextSession.harness || {});
  if (!state.session.routes.includes(state.route)) state.route = state.session.routes[0] || "/";
  if (state.viewportName !== "responsive" && !state.session.viewports.some((v) => v.name === state.viewportName)) state.viewportName = "responsive";
  render();
}

function applyHarnessDefaults(config) {
  if (state.defaultsApplied) return;
  state.defaultsApplied = true;
  state.autoRefresh = Boolean(config.autoRefresh);
  state.autoRefreshIntervalMs = normalizeInterval(config.autoRefreshIntervalMs);
  state.gridColumns = normalizeGridColumns(config.gridColumns);
  updateAutoRefreshTimer();
}

async function acceptVariant(variantId) {
  const ok = confirm("Apply " + variantId + " to the main worktree with " + state.strategy + "?");
  if (!ok) return;
  const response = await fetch("/api/accept", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ variantId, strategy: state.strategy }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text);
  alert(text);
  await fetchSession();
}

function render() {
  const root = document.getElementById("app");
  const session = state.session;
  if (!session) {
    root.innerHTML = '<div class="empty">Loading...</div>';
    return;
  }

  ensureLayout(root);
  renderHeader(session);
  renderGrid(session);
  updateAutoRefreshTimer();
}

function ensureLayout(root) {
  if (document.getElementById("harness-header")) return;
  root.innerHTML = "";
  const header = document.createElement("header");
  header.id = "harness-header";
  header.className = "header";
  root.appendChild(header);

  const grid = document.createElement("main");
  grid.id = "preview-grid";
  grid.className = "grid";
  root.appendChild(grid);
}

function renderHeader(session) {
  const header = document.getElementById("harness-header");
  const items = collectItems(session);
  const closed = items.filter((item) => state.closedIds.has(itemKey(item)));
  header.innerHTML = [
    '<div class="header-row">',
      '<h1>styles-iterator</h1>',
      '<span class="meta">session ' + escapeHtml(session.manifest.id) + '</span>',
      '<span class="meta">base ' + escapeHtml(session.manifest.baseBranch) + ' @ ' + escapeHtml(session.manifest.baseCommit.slice(0, 8)) + '</span>',
    '</div>',
    '<div class="header-row">',
      '<label>Route <select id="route-select"></select></label>',
      '<label>Viewport <select id="viewport-select"></select></label>',
      '<label>Zoom <select id="scale-select"></select></label>',
      '<label>Grid <select id="grid-select"></select></label>',
      '<label>Accept <select id="strategy-select"></select></label>',
      '<label><input id="ready-only" type="checkbox" /> Ready only</label>',
      '<label><input id="auto-refresh" type="checkbox" /> Auto reload</label>',
      '<button id="reload-all">Reload all</button>',
      '<button id="refresh">Refresh status</button>',
    '</div>',
    closed.length ? '<div id="closed-tray" class="closed-tray"></div>' : '',
  ].join("");

  fillSelect(header.querySelector("#route-select"), session.routes.map((route) => ({ value: route, label: route })), state.route);
  header.querySelector("#route-select").addEventListener("change", (event) => {
    state.route = event.target.value;
    render();
  });

  const viewportOptions = [{ value: "responsive", label: "Responsive" }].concat(session.viewports.map((item) => ({
    value: item.name,
    label: item.name + " (" + item.width + "x" + item.height + ")",
  })));
  fillSelect(header.querySelector("#viewport-select"), viewportOptions, state.viewportName);
  header.querySelector("#viewport-select").addEventListener("change", (event) => {
    state.viewportName = event.target.value;
    render();
  });

  const scaleSelect = header.querySelector("#scale-select");
  fillSelect(scaleSelect, [
    { value: "0.5", label: "50%" },
    { value: "0.75", label: "75%" },
    { value: "1", label: "100%" },
  ], String(state.scale));
  scaleSelect.disabled = state.viewportName === "responsive";
  scaleSelect.addEventListener("change", (event) => {
    state.scale = Number(event.target.value);
    render();
  });

  fillSelect(header.querySelector("#grid-select"), [
    { value: "auto", label: "Auto grid" },
    { value: "1", label: "1 column" },
    { value: "2", label: "2 columns" },
    { value: "3", label: "3 columns" },
    { value: "4", label: "4 columns" },
  ], String(state.gridColumns));
  header.querySelector("#grid-select").addEventListener("change", (event) => {
    state.gridColumns = normalizeGridColumns(event.target.value);
    render();
  });

  fillSelect(header.querySelector("#strategy-select"), [
    { value: "cherry-pick", label: "cherry-pick" },
    { value: "squash", label: "squash" },
    { value: "apply", label: "apply" },
  ], state.strategy);
  header.querySelector("#strategy-select").addEventListener("change", (event) => {
    state.strategy = event.target.value;
  });

  const readyOnly = header.querySelector("#ready-only");
  readyOnly.checked = state.readyOnly;
  readyOnly.addEventListener("change", () => {
    state.readyOnly = readyOnly.checked;
    render();
  });

  const autoRefresh = header.querySelector("#auto-refresh");
  autoRefresh.checked = state.autoRefresh;
  autoRefresh.addEventListener("change", () => {
    state.autoRefresh = autoRefresh.checked;
    updateAutoRefreshTimer();
  });

  header.querySelector("#reload-all").addEventListener("click", reloadAllFrames);
  header.querySelector("#refresh").addEventListener("click", () => fetchSession().catch((error) => alert(error.message || error)));

  const tray = header.querySelector("#closed-tray");
  if (tray) {
    tray.append("Closed:");
    for (const item of closed) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Reopen " + (item.name || item.id);
      button.addEventListener("click", () => {
        state.closedIds.delete(itemKey(item));
        render();
      });
      tray.appendChild(button);
    }
    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.textContent = "Reopen all";
    allButton.addEventListener("click", () => {
      state.closedIds.clear();
      render();
    });
    tray.appendChild(allButton);
  }
}

function renderGrid(session) {
  const viewport = resolveViewport(session);
  const scale = Number(state.scale) || 1;
  const grid = document.getElementById("preview-grid");
  grid.style.gridTemplateColumns = gridTemplateColumns(state.gridColumns);
  const visibleKeys = new Set();
  for (const item of collectItems(session)) {
    if (state.readyOnly && item.status !== "ready") continue;
    if (state.closedIds.has(itemKey(item))) continue;
    const key = itemKey(item);
    visibleKeys.add(key);
    let card = state.cards.get(key);
    if (!card) {
      card = document.createElement("article");
      card.className = "card";
      card.dataset.key = key;
      card.innerHTML = '<div class="card-header"></div><div class="frame-shell"></div>';
      state.cards.set(key, card);
    }
    updateCard(card, item, viewport, scale);
    if (card.parentElement !== grid) grid.appendChild(card);
  }

  for (const [key, card] of state.cards) {
    if (visibleKeys.has(key)) continue;
    card.remove();
    state.cards.delete(key);
  }

  if (!visibleKeys.size) {
    grid.innerHTML = '<div class="empty">No visible previews.</div>';
  } else {
    const empty = grid.querySelector(":scope > .empty");
    if (empty) empty.remove();
  }
}

function updateCard(card, item, viewport, scale) {
    const ready = item.status === "ready" || item.status === "serving";
    const url = item.url ? routeUrl(item.url, state.route) : "about:blank";
    const statusClass = item.acceptedAt ? "accepted" : item.status === "ready" ? "ready" : item.status === "failed" ? "failed" : "";
    const statusText = item.acceptedAt ? "accepted" : item.status || "unknown";
    const header = card.querySelector(".card-header");
    header.innerHTML = [
      '<div class="card-title">',
        '<div>',
          '<div class="name">' + escapeHtml(item.name || item.id) + '</div>',
          '<div class="id">' + escapeHtml(item.id) + (item.commitSha ? " · " + escapeHtml(item.commitSha.slice(0, 8)) : "") + (item.acceptedStrategy ? " · " + escapeHtml(item.acceptedStrategy) : "") + '</div>',
        '</div>',
        '<span class="status ' + statusClass + '">' + escapeHtml(statusText) + '</span>',
      '</div>',
      '<div class="actions">',
        '<a href="' + escapeAttr(url) + '" target="_blank" rel="noreferrer">Open</a>',
        ready ? '<button type="button" class="reload-window">Reload</button>' : '',
        '<button type="button" class="close-window">Close</button>',
        item.kind === "variant" ? '<button type="button" class="accept-window" ' + (!item.commitSha || item.acceptedAt ? "disabled" : "") + '>Accept</button>' : '',
      '</div>',
      item.error ? '<div class="error">' + escapeHtml(item.error) + '</div>' : '',
      item.diffStat ? '<details><summary>Diff stat</summary><div class="diff">' + escapeHtml(item.diffStat) + '</div></details>' : '',
      item.summary ? '<details><summary>Summary</summary><div class="summary">' + escapeHtml(item.summary) + '</div></details>' : '',
    ].join("");

    const key = itemKey(item);
    const reload = header.querySelector(".reload-window");
    if (reload) reload.addEventListener("click", () => reloadFrame(key));
    header.querySelector(".close-window").addEventListener("click", () => {
      state.closedIds.add(key);
      render();
    });
    const accept = header.querySelector(".accept-window");
    if (accept) accept.addEventListener("click", () => acceptVariant(item.id).catch((error) => alert(error.message || error)));

    renderFrame(card.querySelector(".frame-shell"), { ready, url, viewport, scale });
}

function renderFrame(shell, input) {
  if (!input.ready) {
    shell.dataset.src = "";
    shell.innerHTML = '<div class="empty">Not ready yet</div>';
    return;
  }

  let frame = shell.querySelector("iframe");
  if (!frame) {
    shell.innerHTML = "";
    frame = document.createElement("iframe");
    frame.className = "preview-frame";
    shell.appendChild(frame);
  }

  if (input.viewport.responsive) {
    if (shell.dataset.frameSizeKey !== "responsive") {
      shell.style.height = "720px";
      shell.dataset.frameSizeKey = "responsive";
    }
    frame.removeAttribute("width");
    frame.removeAttribute("height");
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.transform = "none";
  } else {
    const sizeKey = input.viewport.name + ":" + input.scale;
    if (shell.dataset.frameSizeKey !== sizeKey) {
      shell.style.height = Math.ceil(input.viewport.height * input.scale) + "px";
      shell.dataset.frameSizeKey = sizeKey;
    }
    frame.width = input.viewport.width;
    frame.height = input.viewport.height;
    frame.style.width = input.viewport.width + "px";
    frame.style.height = input.viewport.height + "px";
    frame.style.transform = "scale(" + input.scale + ")";
  }

  if (frame.dataset.src !== input.url) {
    frame.dataset.src = input.url;
    frame.src = input.url;
  }
}

function collectItems(session) {
  const items = [];
  if (session.manifest.baseline) items.push({ kind: "baseline", ...session.manifest.baseline });
  for (const variant of session.manifest.variants) items.push({ kind: "variant", ...variant });
  return items;
}

function resolveViewport(session) {
  if (state.viewportName === "responsive") return { name: "responsive", responsive: true };
  const viewport = session.viewports.find((item) => item.name === state.viewportName);
  return viewport ? { ...viewport, responsive: false } : { name: "responsive", responsive: true };
}

function itemKey(item) {
  return item.kind + ":" + item.id;
}

function fillSelect(select, options, selectedValue) {
  select.innerHTML = "";
  for (const item of options) {
    const option = document.createElement("option");
    option.value = item.value;
    option.textContent = item.label;
    option.selected = String(item.value) === String(selectedValue);
    select.appendChild(option);
  }
}

function gridTemplateColumns(value) {
  const normalized = normalizeGridColumns(value);
  if (normalized === "auto") return "repeat(auto-fit, minmax(min(100%, 420px), 1fr))";
  return "repeat(" + normalized + ", minmax(320px, 1fr))";
}

function normalizeGridColumns(value) {
  if (value === "auto" || value === undefined || value === null || value === "") return "auto";
  const number = Number(value);
  if (!Number.isFinite(number)) return "auto";
  return Math.min(6, Math.max(1, Math.floor(number)));
}

function normalizeInterval(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 10000;
  return Math.max(1000, Math.floor(number));
}

function reloadFrame(key) {
  const frame = state.cards.get(key)?.querySelector("iframe");
  if (!frame) return;
  frame.src = frame.dataset.src || frame.src;
}

function reloadAllFrames() {
  for (const key of state.cards.keys()) reloadFrame(key);
}

function updateAutoRefreshTimer() {
  const key = state.autoRefresh ? String(state.autoRefreshIntervalMs) : "off";
  if (state.autoRefreshTimerKey === key) return;
  state.autoRefreshTimerKey = key;
  if (state.autoRefreshTimer) {
    clearInterval(state.autoRefreshTimer);
    state.autoRefreshTimer = null;
  }
  if (state.autoRefresh) {
    state.autoRefreshTimer = setInterval(reloadAllFrames, state.autoRefreshIntervalMs);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}

fetchSession().catch((error) => {
  document.getElementById("app").innerHTML = '<div class="empty error">' + escapeHtml(error.stack || error.message || error) + '</div>';
});
setInterval(() => {
  fetchSession().catch(() => undefined);
}, 5000);
`;
