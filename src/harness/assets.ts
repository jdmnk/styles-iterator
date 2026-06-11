export const harnessCss = `
:root {
  color-scheme: light dark;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  background: #0f0f10;
  color: #eeeeee;
  --bg: #0f0f10;
  --panel: #171718;
  --panel-2: #1d1d1f;
  --border: #303034;
  --border-soft: #242428;
  --text: #eeeeee;
  --muted: #a5a5aa;
  --quiet: #7f7f86;
  --control: #202024;
  --control-hover: #29292e;
}
* { box-sizing: border-box; }
html, body { min-height: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); }
.header {
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 8px 12px;
  background: color-mix(in srgb, var(--bg) 94%, black);
  border-bottom: 1px solid var(--border);
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
h1 { font-size: 13px; font-weight: 650; margin: 0; letter-spacing: 0; white-space: nowrap; }
.session-line {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  min-width: 0;
}
.meta { color: var(--muted); font-size: 12px; }
.muted-divider {
  width: 1px;
  height: 18px;
  background: var(--border-soft);
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 0;
  flex-wrap: wrap;
  width: min(920px, 100%);
  min-width: 0;
}
.toolbar-group {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  min-height: 34px;
}
.toolbar-group + .toolbar-group {
  margin-left: 10px;
  padding-left: 10px;
  border-left: 1px solid var(--border-soft);
}
.section-label {
  color: var(--quiet);
  font-size: 11px;
  font-weight: 650;
  white-space: nowrap;
}
label { display: inline-flex; align-items: center; gap: 6px; color: #d5d5d8; font-size: 12px; }
.control {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.control span,
.toggle span {
  color: var(--muted);
  font-size: 11px;
}
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
input[type="checkbox"] { margin: 0; }
select, button, .actions a, .modal-actions a {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--control);
  color: var(--text);
  padding: 7px 9px;
  font: inherit;
  font-size: 12px;
  line-height: 1.2;
}
#route-select { width: 72px; }
#viewport-select { width: 168px; }
#scale-select { width: 78px; }
#grid-select { width: 116px; }
#strategy-select { width: 112px; }
button { cursor: pointer; }
button:hover, .actions a:hover, .modal-actions a:hover { background: var(--control-hover); }
button:disabled { cursor: not-allowed; opacity: 0.5; }
.button-row { display: inline-flex; align-items: center; gap: 6px; }
.closed-tray {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--muted);
  font-size: 12px;
  padding: 0 2px;
}
.closed-tray button { padding: 6px 8px; font-size: 12px; }
.workspace {
  padding: 14px;
}
.grid-stack {
  min-height: calc(100vh - 112px);
}
.grid-stack-item-content {
  display: grid;
  grid-template-rows: 58px 1fr;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  overflow: hidden;
}
.window-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  grid-template-columns: 1fr auto;
  gap: 10px;
  padding: 10px;
  border-bottom: 1px solid var(--border-soft);
  background: var(--panel-2);
}
.window-title { min-width: 0; display: grid; gap: 4px; }
.title-line { display: flex; align-items: center; gap: 8px; min-width: 0; }
.drag-handle {
  flex: 0 0 auto;
  color: var(--quiet);
  cursor: grab;
  font-size: 15px;
  line-height: 1;
  padding: 0 2px;
}
.drag-handle:active { cursor: grabbing; }
.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 650; font-size: 13px; }
.id { color: var(--muted); font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.status { font-size: 11px; padding: 3px 7px; border-radius: 7px; background: #2a2a2a; color: #dedede; white-space: nowrap; }
.status.ready { background: #173324; color: #b9f2cf; }
.status.failed { background: #3b171a; color: #ffd1d6; }
.status.accepted { background: #31301d; color: #f4e8a8; }
.actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; flex-wrap: nowrap; }
.actions a { text-decoration: none; }
.actions .meta-action { color: #d5d5d8; }
.summary, .diff, .modal-body { color: #d0d0d0; font-size: 12px; line-height: 1.5; white-space: pre-wrap; }
.frame-shell {
  overflow: auto;
  background: #080808;
  min-height: 0;
  height: 100%;
}
iframe { display: block; border: 0; background: white; transform-origin: top left; }
.empty { padding: 36px; color: var(--muted); font-size: 13px; }
.error { color: #fecdd3; font-size: 12px; white-space: pre-wrap; }
.grid-stack-placeholder > .placeholder-content {
  background: #202024;
  border: 1px dashed #59595f;
  border-radius: 8px;
}
.ui-resizable-handle {
  opacity: 0.75;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.6);
}
.modal {
  width: min(760px, 100%);
  max-height: min(720px, calc(100vh - 48px));
  display: grid;
  grid-template-rows: auto 1fr;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
  border-bottom: 1px solid var(--border-soft);
  background: var(--panel-2);
}
.modal-title { font-size: 13px; font-weight: 650; }
.modal-actions { display: inline-flex; align-items: center; gap: 6px; }
.modal-actions a { text-decoration: none; }
.modal-body {
  margin: 0;
  padding: 12px;
  overflow: auto;
}
@media (max-width: 760px) {
  .header { align-items: flex-start; flex-direction: column; gap: 8px; }
  .brand { align-items: flex-start; flex-direction: column; gap: 4px; }
  .muted-divider { display: none; }
  .toolbar { gap: 8px 0; }
  .toolbar-group { width: 100%; }
  .toolbar-group + .toolbar-group { margin-left: 0; padding-left: 0; border-left: 0; }
  .section-label { width: 48px; }
  select { max-width: 100%; }
}
`;

export const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>styles-iterator</title>
  <link rel="stylesheet" href="/vendor/gridstack.css" />
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <div id="app"></div>
  <script src="/vendor/gridstack.js"></script>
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
  grid: null,
  layoutKey: "",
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

  const workspace = document.createElement("main");
  workspace.className = "workspace";
  const grid = document.createElement("div");
  grid.id = "preview-grid";
  grid.className = "grid-stack";
  workspace.appendChild(grid);
  root.appendChild(workspace);
  state.grid = GridStack.init({
    column: 12,
    cellHeight: 96,
    margin: 12,
    float: false,
    draggable: { handle: ".drag-handle" },
    resizable: { handles: "e,se,s,sw,w" },
    alwaysShowResizeHandle: true,
  }, grid);
}

function renderHeader(session) {
  const header = document.getElementById("harness-header");
  const items = collectItems(session);
  const closed = items.filter((item) => state.closedIds.has(itemKey(item)));
  const visibleCount = items.length - closed.length;
  header.innerHTML = [
    '<div class="toolbar">',
      '<div class="toolbar-group">',
        '<div class="section-label">View</div>',
        '<label class="control"><span>Route</span><select id="route-select"></select></label>',
        '<label class="control"><span>Viewport</span><select id="viewport-select"></select></label>',
        '<label class="control"><span>Zoom</span><select id="scale-select"></select></label>',
        '<label class="control"><span>Grid</span><select id="grid-select"></select></label>',
      '</div>',
      '<div class="toolbar-group">',
        '<div class="section-label">Filter</div>',
        '<label class="toggle"><input id="ready-only" type="checkbox" /><span>Ready only</span></label>',
        '<label class="toggle"><input id="auto-refresh" type="checkbox" /><span>Auto reload</span></label>',
      '</div>',
      '<div class="toolbar-group">',
        '<div class="section-label">Apply</div>',
        '<label class="control"><span>Mode</span><select id="strategy-select"></select></label>',
      '</div>',
      '<div class="toolbar-group">',
        '<div class="section-label">Actions</div>',
        '<div class="button-row"><button id="reload-all">Reload all</button><button id="refresh">Refresh status</button></div>',
      '</div>',
    '</div>',
    '<div class="muted-divider"></div>',
    '<div class="brand">',
      '<h1>styles-iterator</h1>',
      '<div class="session-line">',
        '<span class="meta">session ' + escapeHtml(session.manifest.id) + '</span>',
        '<span class="meta">base ' + escapeHtml(session.manifest.baseBranch) + ' @ ' + escapeHtml(session.manifest.baseCommit.slice(0, 8)) + '</span>',
        '<span class="meta">' + visibleCount + ' visible' + (closed.length ? ', ' + closed.length + ' hidden' : '') + '</span>',
      '</div>',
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
    state.layoutKey = "";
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
  if (!state.grid) return;
  const visibleKeys = new Set();
  const visibleItems = collectItems(session).filter((item) => {
    if (state.readyOnly && item.status !== "ready") return false;
    if (state.closedIds.has(itemKey(item))) return false;
    return true;
  });
  for (const item of visibleItems) {
    const key = itemKey(item);
    visibleKeys.add(key);
    let card = state.cards.get(key);
    if (!card) {
      card = document.createElement("article");
      card.className = "grid-stack-item";
      card.dataset.key = key;
      card.innerHTML = '<div class="grid-stack-item-content"><div class="window-header"></div><div class="frame-shell"></div></div>';
      state.cards.set(key, card);
      grid.appendChild(card);
      state.grid.makeWidget(card, defaultWidgetOptions(visibleItems.length));
    }
    updateCard(card, item, viewport, scale);
  }

  for (const [key, card] of state.cards) {
    if (visibleKeys.has(key)) continue;
    if (state.grid && card.parentElement) state.grid.removeWidget(card, true, false);
    else card.remove();
    state.cards.delete(key);
  }

  applyGridLayout(visibleItems);

  if (!visibleKeys.size) {
    if (!grid.querySelector(":scope > .empty")) grid.innerHTML = '<div class="empty">No visible previews.</div>';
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
    const header = card.querySelector(".window-header");
    header.innerHTML = [
      '<div class="window-title">',
        '<div class="title-line">',
          '<span class="drag-handle" title="Drag to move">⋮⋮</span>',
          '<div class="name">' + escapeHtml(item.name || item.id) + '</div>',
        '</div>',
        '<div class="id">' + escapeHtml(item.id) + (item.commitSha ? " · " + escapeHtml(item.commitSha.slice(0, 8)) : "") + (item.acceptedStrategy ? " · " + escapeHtml(item.acceptedStrategy) : "") + '</div>',
      '</div>',
      '<div class="actions">',
        '<span class="status ' + statusClass + '">' + escapeHtml(statusText) + '</span>',
        item.diffStat ? '<button type="button" class="meta-action diff-window">Diff</button>' : '',
        item.summary ? '<button type="button" class="meta-action summary-window">Summary</button>' : '',
        item.kind === "variant" ? '<button type="button" class="meta-action output-window">Output</button>' : '',
        item.error ? '<button type="button" class="meta-action error-window">Error</button>' : '',
        '<a href="' + escapeAttr(url) + '" target="_blank" rel="noreferrer">Open</a>',
        ready ? '<button type="button" class="reload-window">Reload</button>' : '',
        '<button type="button" class="close-window">Close</button>',
        item.kind === "variant" ? '<button type="button" class="accept-window" ' + (!item.commitSha || item.acceptedAt ? "disabled" : "") + '>Accept</button>' : '',
      '</div>',
    ].join("");

    const key = itemKey(item);
    const diff = header.querySelector(".diff-window");
    if (diff) diff.addEventListener("click", () => showModal("Diff stat · " + (item.name || item.id), item.diffStat));
    const summary = header.querySelector(".summary-window");
    if (summary) summary.addEventListener("click", () => showModal("Summary · " + (item.name || item.id), item.summary));
    const output = header.querySelector(".output-window");
    if (output) output.addEventListener("click", () => showOutput(item).catch((error) => showModal("Output · " + (item.name || item.id), error.message || error)));
    const error = header.querySelector(".error-window");
    if (error) error.addEventListener("click", () => showModal("Error · " + (item.name || item.id), item.error));
    const reload = header.querySelector(".reload-window");
    if (reload) reload.addEventListener("click", () => reloadFrame(key));
    header.querySelector(".close-window").addEventListener("click", () => {
      state.closedIds.add(key);
      state.layoutKey = "";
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
      shell.style.removeProperty("height");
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
      shell.style.removeProperty("height");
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

function defaultWidgetOptions(total) {
  const columns = layoutColumnCount(total);
  return {
    w: Math.max(3, Math.floor(12 / columns)),
    h: 7,
    minW: 3,
    minH: 4,
    autoPosition: true,
  };
}

function applyGridLayout(visibleItems) {
  if (!state.grid) return;
  const key = state.gridColumns + ":" + visibleItems.map((item) => itemKey(item)).join(",");
  if (state.layoutKey === key) return;
  state.layoutKey = key;
  const columns = layoutColumnCount(visibleItems.length);
  const width = Math.max(3, Math.floor(12 / columns));
  state.grid.batchUpdate();
  visibleItems.forEach((item, index) => {
    const card = state.cards.get(itemKey(item));
    if (!card) return;
    state.grid.update(card, {
      x: (index % columns) * width,
      y: Math.floor(index / columns) * 7,
      w: width,
      h: 7,
      minW: 3,
      minH: 4,
    });
  });
  state.grid.batchUpdate(false);
}

function layoutColumnCount(total) {
  const normalized = normalizeGridColumns(state.gridColumns);
  if (normalized !== "auto") return normalized;
  const width = Math.max(320, window.innerWidth || 1440);
  return Math.min(Math.max(1, total || 1), width >= 1500 ? 3 : width >= 980 ? 2 : 1);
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

async function showOutput(item) {
  const url = "/api/output?variantId=" + encodeURIComponent(item.id);
  const response = await fetch(url);
  const text = await response.text();
  if (!response.ok) throw new Error(text || "Failed to load output.");
  const downloadUrl = url + "&download=1";
  showModal(
    "Output · " + (item.name || item.id),
    text,
    '<a href="' + escapeAttr(downloadUrl) + '" download>Download</a>',
  );
}

function showModal(title, body, actionsHtml = "") {
  const existing = document.querySelector(".modal-backdrop");
  if (existing) existing.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = [
    '<section class="modal" role="dialog" aria-modal="true">',
      '<div class="modal-header">',
        '<div class="modal-title">' + escapeHtml(title) + '</div>',
        '<div class="modal-actions">',
          actionsHtml,
          '<button type="button" class="modal-close">Close</button>',
        '</div>',
      '</div>',
      '<pre class="modal-body">' + escapeHtml(body || "") + '</pre>',
    '</section>',
  ].join("");
  document.body.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.querySelector(".modal-close").addEventListener("click", close);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) close();
  });
  document.addEventListener("keydown", function onKeydown(event) {
    if (event.key !== "Escape") return;
    document.removeEventListener("keydown", onKeydown);
    close();
  });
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
