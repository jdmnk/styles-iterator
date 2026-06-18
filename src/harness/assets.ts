export const harnessCss = `
:root {
  color-scheme: dark;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --bg: #0b0b0d;
  --bg-soft: #0f0f12;
  --panel: #161619;
  --panel-2: #1c1c20;
  --panel-3: #232329;
  --border: #2c2c33;
  --border-soft: #222228;
  --text: #f2f2f4;
  --muted: #a2a2ab;
  --quiet: #74747d;
  --control: #1e1e23;
  --control-hover: #2a2a31;
  --accent: #6e8bff;
  --accent-soft: #1d2546;
  --ok: #59d399;
  --ok-bg: #11321f;
  --warn: #f4d06a;
  --warn-bg: #322d12;
  --bad: #ff8a9b;
  --bad-bg: #391419;
  --busy: #7aa2ff;
  --busy-bg: #1a2440;
  --radius: 10px;
  --radius-sm: 8px;
  --card-h: clamp(420px, calc(100vh - 148px), 1040px);
  --card-h-focus: calc(100vh - 132px);
  --shadow: 0 1px 2px rgba(0,0,0,0.3), 0 8px 24px rgba(0,0,0,0.22);
  background: var(--bg);
  color: var(--text);
}
* { box-sizing: border-box; }
html, body { height: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); }
#app { display: flex; flex-direction: column; height: 100%; }

.header {
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  flex-wrap: wrap;
  padding: 8px 14px;
  background: color-mix(in srgb, var(--bg) 86%, black);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}
.brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.brand-mark {
  width: 24px; height: 24px; flex: 0 0 auto;
  display: inline-flex; align-items: center; justify-content: center;
}
.brand-mark svg { width: 100%; height: 100%; display: block; }
.brand-text { min-width: 0; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
h1 { font-size: 13.5px; font-weight: 680; margin: 0; letter-spacing: -0.01em; white-space: nowrap; }
.meta { color: var(--muted); font-size: 11.5px; white-space: nowrap; }
.meta code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #c9c9d2; }
.dot-sep { color: var(--quiet); }

.toolbar { display: flex; align-items: center; gap: 0; flex-wrap: wrap; }
.toolbar-group { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-height: 32px; }
.toolbar-group + .toolbar-group { margin-left: 10px; padding-left: 10px; border-left: 1px solid var(--border-soft); }
label { display: inline-flex; align-items: center; gap: 6px; color: #d8d8dd; font-size: 12px; }
.control { display: inline-flex; align-items: center; gap: 6px; }
.control span, .toggle span { color: var(--muted); font-size: 11px; }
.toggle { display: inline-flex; align-items: center; gap: 7px; }
input[type="checkbox"] { margin: 0; accent-color: var(--accent); }

select, button, .modal-actions a {
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--control);
  color: var(--text);
  padding: 7px 10px;
  font: inherit;
  font-size: 12px;
  line-height: 1.2;
  transition: background 0.12s ease, border-color 0.12s ease, opacity 0.12s ease, color 0.12s ease;
}
#route-select { width: 74px; }
#viewport-select { width: 172px; }
#scale-select { width: 78px; }
#grid-select { width: 118px; }
#strategy-select { width: 116px; }
button { cursor: pointer; }
button:hover, select:hover, .modal-actions a:hover { background: var(--control-hover); border-color: #3a3a42; }
button:disabled { cursor: not-allowed; opacity: 0.45; }
.btn-primary {
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
  color: #dfe5ff;
  font-weight: 600;
}
.btn-primary:hover { background: color-mix(in srgb, var(--accent-soft) 80%, var(--accent)); }
.button-row { display: inline-flex; align-items: center; gap: 6px; }

.closed-tray { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--muted); font-size: 12px; padding: 6px 16px 0; width: 100%; }
.closed-tray button { padding: 6px 9px; font-size: 12px; }

.workspace { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 14px; }
.board {
  display: grid;
  gap: 14px;
  align-items: start;
}
/* Fit mode: rows divide the visible height so every preview fits on screen at once. */
.board.fit { height: 100%; align-items: stretch; grid-auto-rows: 1fr; }
.board.fit .card, .board.fit .card.focused { height: auto; }
.board.fit .resize-handle { display: none; }
.card {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr;
  height: var(--card-h);
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  overflow: hidden;
  box-shadow: var(--shadow);
}
.card.focused { grid-column: 1 / -1; height: var(--card-h-focus, 78vh); }
.resize-handle {
  position: absolute;
  right: 5px;
  bottom: 5px;
  width: 16px;
  height: 16px;
  z-index: 7;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: nwse-resize;
  border-radius: 5px;
  color: var(--quiet);
  opacity: 0.55;
  transition: opacity 0.12s ease, color 0.12s ease, background 0.12s ease;
  touch-action: none;
}
.resize-handle svg { width: 13px; height: 13px; pointer-events: none; }
.card:hover .resize-handle { opacity: 0.9; color: var(--muted); }
.resize-handle:hover { color: var(--text); background: color-mix(in srgb, var(--panel-2) 70%, transparent); }
.card.focused .resize-handle { display: none; }
.resize-shield { position: fixed; inset: 0; z-index: 90; cursor: nwse-resize; }
body.resizing, body.resizing * { user-select: none !important; }
.window-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 10px;
  row-gap: 7px;
  padding: 10px 11px 10px 9px;
  border-bottom: 1px solid var(--border-soft);
  background: linear-gradient(180deg, var(--panel-2), var(--panel));
}
.window-title { grid-column: 1; grid-row: 1; display: flex; align-items: center; gap: 7px; min-width: 0; }
.actions { grid-column: 2; grid-row: 1; justify-self: end; display: flex; align-items: center; gap: 3px; flex-wrap: nowrap; }
.window-meta { grid-column: 1; grid-row: 2; display: flex; align-items: center; gap: 8px; min-width: 0; }
.window-status { grid-column: 2; grid-row: 2; justify-self: end; min-width: 0; }
.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 640; font-size: 13px; letter-spacing: -0.005em; }
.id { color: var(--muted); font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.progress-note { flex: 0 0 auto; color: var(--busy); font-size: 11px; white-space: nowrap; }

.status { font-size: 10.5px; font-weight: 650; padding: 3px 9px; border-radius: 999px; background: var(--panel-3); color: #d3d3da; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; text-transform: capitalize; max-width: 100%; overflow: hidden; }
.status.ready { background: var(--ok-bg); color: var(--ok); }
.status.failed { background: var(--bad-bg); color: var(--bad); }
.status.accepted { background: var(--warn-bg); color: var(--warn); }
.status.busy { background: var(--busy-bg); color: var(--busy); }
.status .pulse { width: 7px; height: 7px; border-radius: 50%; background: currentColor; animation: pulse 1.1s ease-in-out infinite; }
@keyframes pulse { 0%,100% { opacity: 0.35; transform: scale(0.85); } 50% { opacity: 1; transform: scale(1); } }

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
.icon-btn svg { width: 16px; height: 16px; pointer-events: none; }
.icon-btn:hover { background: var(--control-hover); color: var(--text); border-color: var(--border); }
.icon-btn:disabled { opacity: 0.38; cursor: not-allowed; background: transparent; border-color: transparent; color: var(--muted); }
.icon-btn.primary { color: #dfe5ff; background: var(--accent-soft); border-color: color-mix(in srgb, var(--accent) 50%, var(--border)); }
.icon-btn.primary:hover { background: color-mix(in srgb, var(--accent-soft) 78%, var(--accent)); border-color: var(--accent); color: #fff; }
.icon-btn.primary:disabled { background: transparent; border-color: transparent; }

.frame-shell { position: relative; overflow: auto; background: #060608; min-height: 0; height: 100%; }
.frame-scaler { position: relative; }
iframe { display: block; border: 0; background: white; transform-origin: top left; }
.frame-veil {
  position: absolute; inset: 0; z-index: 4;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  background: color-mix(in srgb, var(--bg) 72%, transparent);
  backdrop-filter: blur(1.5px);
  color: var(--muted); font-size: 12.5px;
}
.spinner { width: 22px; height: 22px; border-radius: 50%; border: 2.5px solid var(--border); border-top-color: var(--accent); animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.empty { padding: 36px; color: var(--muted); font-size: 13px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; }
.error { color: var(--bad); font-size: 12px; white-space: pre-wrap; }
.icon-btn.active { color: #dfe5ff; background: var(--accent-soft); border-color: color-mix(in srgb, var(--accent) 40%, var(--border)); }

.menu {
  position: fixed; z-index: 200; min-width: 168px; padding: 5px;
  background: var(--panel-2); border: 1px solid var(--border); border-radius: var(--radius-sm);
  box-shadow: var(--shadow); display: grid; gap: 1px;
}
.menu button {
  border: 0; background: transparent; text-align: left; width: 100%;
  padding: 8px 9px; border-radius: 6px; font-size: 12px; color: var(--text);
}
.menu button:hover { background: var(--control-hover); }
.menu button.danger { color: var(--bad); }
.menu .menu-sep { height: 1px; background: var(--border-soft); margin: 4px 2px; }

.modal-backdrop { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 24px; background: rgba(0,0,0,0.62); }
.modal { width: min(720px, 100%); max-height: min(720px, calc(100vh - 48px)); display: grid; grid-template-rows: auto 1fr auto; border: 1px solid var(--border); border-radius: var(--radius); background: var(--panel); box-shadow: var(--shadow); }
.modal-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 14px; border-bottom: 1px solid var(--border-soft); background: var(--panel-2); }
.modal-title { font-size: 13.5px; font-weight: 660; }
.modal-actions { display: inline-flex; align-items: center; gap: 6px; }
.modal-actions a { text-decoration: none; }
.modal-body { margin: 0; padding: 14px; overflow: auto; color: #d2d2d8; font-size: 12px; line-height: 1.55; white-space: pre-wrap; }
.modal-form { display: grid; gap: 12px; padding: 14px; }
.modal-form label { display: grid; gap: 6px; color: var(--muted); font-size: 12px; }
.modal-form textarea {
  width: 100%; min-height: 130px; resize: vertical; padding: 10px 11px;
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  background: var(--bg-soft); color: var(--text); font: inherit; font-size: 13px; line-height: 1.5;
}
.modal-form textarea:focus { outline: none; border-color: var(--accent); }
.modal-footer { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 14px; border-top: 1px solid var(--border-soft); }
.hint { color: var(--quiet); font-size: 11.5px; }

.toast-stack { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 300; display: grid; gap: 8px; }
.toast {
  padding: 9px 14px; border-radius: 999px; background: var(--panel-2); border: 1px solid var(--border);
  color: var(--text); font-size: 12.5px; box-shadow: var(--shadow); animation: toast-in 0.16s ease;
}
.toast.error { border-color: color-mix(in srgb, var(--bad) 45%, var(--border)); color: var(--bad); }
@keyframes toast-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

@media (max-width: 860px) {
  .header { align-items: flex-start; flex-direction: column; gap: 10px; }
  .toolbar { gap: 8px 0; }
  .toolbar-group { width: 100%; }
  .toolbar-group + .toolbar-group { margin-left: 0; padding-left: 0; border-left: 0; }
  select { max-width: 100%; }
}
`;

// Single source for the brand mark. Three stacked rounded "screens" (the front one
// accent-filled with content lines) evoke comparing multiple UI variants. Used inline
// in the header and served as the favicon, so it stays defined in exactly one place.
export const brandLogoSvg = `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="styles-iterator logo">
  <defs>
    <linearGradient id="siLogoGradient" x1="13" y1="4" x2="29" y2="20" gradientUnits="userSpaceOnUse">
      <stop stop-color="#7d93ff"/>
      <stop offset="1" stop-color="#a079ff"/>
    </linearGradient>
  </defs>
  <rect x="3.4" y="12" width="14.2" height="14.2" rx="3.3" fill="#191920" stroke="#34343f" stroke-width="1.4"/>
  <rect x="8.4" y="8" width="14.2" height="14.2" rx="3.3" fill="#20202a" stroke="#45455a" stroke-width="1.4"/>
  <rect x="13.2" y="3.8" width="15" height="15" rx="3.6" fill="url(#siLogoGradient)"/>
  <rect x="16.2" y="8.1" width="9" height="1.7" rx="0.85" fill="#ffffff" fill-opacity="0.9"/>
  <rect x="16.2" y="11.4" width="6" height="1.7" rx="0.85" fill="#ffffff" fill-opacity="0.62"/>
</svg>`;

export const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>styles-iterator</title>
  <meta name="description" content="Compare AI-produced UI variants side by side in a local harness." />
  <meta name="theme-color" content="#0b0b0d" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <div id="app"></div>
  <script src="/client.js"></script>
</body>
</html>`;

export const harnessClientJs = `
const BRAND_LOGO = ${JSON.stringify(brandLogoSvg)};
const BUSY_STATUSES = new Set(["preparing", "generating", "guarding", "checking", "committing", "serving"]);
const POST_READY_REFRESH_MS = 1500;
const STEP_LABELS = {
  preparing: "preparing",
  generating: "generating",
  guarding: "guarding",
  checking: "checking",
  committing: "committing",
  serving: "starting",
};

const state = {
  route: "/",
  viewportName: "responsive",
  scale: 0.75,
  strategy: "apply",
  readyOnly: false,
  fit: true,
  autoRefresh: false,
  autoRefreshIntervalMs: 10000,
  autoRefreshTimer: null,
  autoRefreshTimerKey: "",
  gridColumns: 2,
  closedIds: new Set(),
  pendingIds: new Set(),
  spans: new Map(),
  heights: new Map(),
  readyRefreshed: new Set(),
  focusedKey: null,
  cards: new Map(),
  board: null,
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

function isBusy(item) {
  const key = itemKey(item);
  if (BUSY_STATUSES.has(item.status)) {
    state.pendingIds.delete(key);
    return true;
  }
  return state.pendingIds.has(key);
}

async function acceptVariant(variantId) {
  const note = state.strategy === "apply"
    ? " (applied to the worktree, no commit — review and commit yourself)"
    : state.strategy === "squash"
      ? " (staged in the worktree, no commit)"
      : " (commits onto the current branch)";
  const ok = confirm("Apply " + variantId + " to the main worktree with " + state.strategy + note + "?");
  if (!ok) return;
  const response = await fetch("/api/accept", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ variantId, strategy: state.strategy }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text);
  toast(text);
  await fetchSession();
}

async function iterateVariant(variantId, mode, instruction) {
  const response = await fetch("/api/iterate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ variantId, mode, instruction }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text);
  state.pendingIds.add("variant:" + variantId);
  toast(text);
  render();
  setTimeout(() => fetchSession().catch(() => undefined), 400);
}

async function newVariation(instruction) {
  const response = await fetch("/api/variation", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ instruction }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text);
  toast(text);
  setTimeout(() => fetchSession().catch(() => undefined), 400);
}

function render() {
  const root = document.getElementById("app");
  const session = state.session;
  if (!session) {
    root.innerHTML = '<div class="empty">Loading…</div>';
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
  const board = document.createElement("div");
  board.id = "preview-board";
  board.className = "board";
  workspace.appendChild(board);
  root.appendChild(workspace);
  state.board = board;
}

function renderHeader(session) {
  const header = document.getElementById("harness-header");
  const items = collectItems(session);
  const closed = items.filter((item) => state.closedIds.has(itemKey(item)));
  const visibleCount = items.length - closed.length;
  header.innerHTML = [
    '<div class="brand">',
      '<span class="brand-mark">' + BRAND_LOGO + '</span>',
      '<div class="brand-text">',
        '<h1>styles-iterator</h1>',
        '<span class="dot-sep">·</span>',
        '<span class="meta" title="Session id"><code>' + escapeHtml(session.manifest.id) + '</code></span>',
        '<span class="dot-sep">·</span>',
        '<span class="meta" title="Base branch and commit"><code>' + escapeHtml(session.manifest.baseBranch) + '</code>@<code>' + escapeHtml(session.manifest.baseCommit.slice(0, 8)) + '</code></span>',
        closed.length ? '<span class="dot-sep">·</span><span class="meta">' + visibleCount + ' shown, ' + closed.length + ' hidden</span>' : '',
      '</div>',
    '</div>',
    '<div class="toolbar">',
      '<div class="toolbar-group">',
        '<label class="control" title="Route"><select id="route-select"></select></label>',
        '<label class="control" title="Viewport"><select id="viewport-select"></select></label>',
        state.viewportName !== "responsive" ? '<label class="control" title="Zoom — scale the fixed-size preview to fit"><select id="scale-select"></select></label>' : '',
        '<label class="control" title="Grid columns"><select id="grid-select"></select></label>',
      '</div>',
      '<div class="toolbar-group">',
        '<label class="toggle" title="Fit every preview in the viewport for side-by-side comparison"><input id="fit-toggle" type="checkbox" /><span>Fit</span></label>',
        '<label class="toggle" title="Show only ready previews"><input id="ready-only" type="checkbox" /><span>Ready</span></label>',
        '<label class="toggle" title="Periodically reload previews"><input id="auto-refresh" type="checkbox" /><span>Auto</span></label>',
      '</div>',
      '<div class="toolbar-group">',
        '<label class="control" title="Apply strategy"><select id="strategy-select"></select></label>',
      '</div>',
      '<div class="toolbar-group">',
        '<div class="button-row">',
          '<button id="new-variation" class="btn-primary" title="Generate a new variation">+ New</button>',
          '<button id="reload-all" title="Reload all previews">Reload</button>',
          '<button id="refresh" title="Refresh status">Refresh</button>',
        '</div>',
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
  if (scaleSelect) {
    fillSelect(scaleSelect, [
      { value: "0.5", label: "50%" },
      { value: "0.75", label: "75%" },
      { value: "1", label: "100%" },
    ], String(state.scale));
    scaleSelect.addEventListener("change", (event) => {
      state.scale = Number(event.target.value);
      render();
    });
  }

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
    { value: "apply", label: "apply — no commit" },
    { value: "squash", label: "squash — staged" },
    { value: "cherry-pick", label: "cherry-pick — commit" },
  ], state.strategy);
  header.querySelector("#strategy-select").addEventListener("change", (event) => {
    state.strategy = event.target.value;
  });

  const fitToggle = header.querySelector("#fit-toggle");
  fitToggle.checked = state.fit;
  fitToggle.addEventListener("change", () => {
    state.fit = fitToggle.checked;
    render();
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

  header.querySelector("#new-variation").addEventListener("click", () => promptNewVariation());
  header.querySelector("#reload-all").addEventListener("click", reloadAllFrames);
  header.querySelector("#refresh").addEventListener("click", () => fetchSession().catch((error) => toast(error.message || error, true)));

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
  const board = state.board;
  if (!board) return;
  board.classList.toggle("fit", state.fit);
  const columns = activeColumnCount();
  board.style.gridTemplateColumns = state.gridColumns === "auto"
    ? "repeat(auto-fill, minmax(380px, 1fr))"
    : "repeat(" + columns + ", minmax(0, 1fr))";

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
      card.className = "card";
      card.dataset.key = key;
      card.innerHTML = '<div class="window-header"></div><div class="frame-shell"></div><div class="resize-handle" title="Drag to resize · double-click to reset">' + svgIcon("resize") + '</div>';
      state.cards.set(key, card);
      board.appendChild(card);
      attachResize(card, key);
    }
    updateCard(card, item, viewport, scale);
    applyCardSpan(card, key, columns);
  }

  for (const [key, card] of state.cards) {
    if (visibleKeys.has(key)) continue;
    // Removing the node (rather than reparenting) avoids reloading surviving iframes.
    card.remove();
    state.cards.delete(key);
    state.spans.delete(key);
    state.heights.delete(key);
    state.readyRefreshed.delete(key);
    if (state.focusedKey === key) state.focusedKey = null;
  }

  if (!visibleKeys.size) {
    if (!board.querySelector(":scope > .empty")) board.innerHTML = '<div class="empty">No visible previews.</div>';
  } else {
    const empty = board.querySelector(":scope > .empty");
    if (empty) empty.remove();
  }
}

function applyCardSpan(card, key, columns) {
  if (state.focusedKey === key) {
    card.classList.add("focused");
    card.style.gridColumn = "1 / -1";
    card.style.removeProperty("height");
    return;
  }
  card.classList.remove("focused");
  const span = Math.max(1, Math.min(state.spans.get(key) || 1, columns));
  card.style.gridColumn = span > 1 ? "span " + span : "auto";
  const height = state.heights.get(key);
  // In fit mode the grid sizes rows; manual heights only apply in free (scroll) mode.
  if (!state.fit && height) card.style.height = height + "px";
  else card.style.removeProperty("height");
}

// Manual resize: a corner handle drives free height + column-snapped width. A full-screen
// shield over the iframes during the drag keeps pointer events in the parent document, so
// the interaction never drops when the cursor crosses a preview (the gridstack failure).
function attachResize(card, key) {
  const handle = card.querySelector(".resize-handle");
  if (!handle) return;

  handle.addEventListener("pointerdown", (event) => {
    if (state.focusedKey === key || !state.board) return;
    const columns = activeColumnCount();
    const gap = 14;
    const colStep = (state.board.clientWidth - (columns - 1) * gap) / columns + gap;
    const rect = card.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const startW = rect.width;
    const startH = rect.height;
    // The shield is only added once a real drag starts, so a plain click/double-click
    // still lands on the handle (and the dblclick-to-reset below works).
    let shield = null;

    const move = (moveEvent) => {
      if (!shield) {
        if (Math.abs(moveEvent.clientX - startX) < 3 && Math.abs(moveEvent.clientY - startY) < 3) return;
        shield = document.createElement("div");
        shield.className = "resize-shield";
        document.body.appendChild(shield);
        document.body.classList.add("resizing");
      }
      const nextHeight = Math.max(220, Math.round(startH + (moveEvent.clientY - startY)));
      state.heights.set(key, nextHeight);
      card.style.height = nextHeight + "px";
      const nextSpan = Math.max(1, Math.min(columns, Math.round((startW + (moveEvent.clientX - startX) + gap) / colStep)));
      if ((state.spans.get(key) || 1) !== nextSpan) {
        state.spans.set(key, nextSpan);
        applyCardSpan(card, key, columns);
      }
    };
    const up = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      if (shield) shield.remove();
      document.body.classList.remove("resizing");
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  });

  handle.addEventListener("dblclick", () => {
    state.heights.delete(key);
    state.spans.delete(key);
    render();
  });
}

function updateCard(card, item, viewport, scale) {
  const busy = isBusy(item);
  const ready = !busy && (item.status === "ready");
  const hasFrame = Boolean(item.url) && (ready || busy);
  const url = item.url ? routeUrl(item.url, state.route) : "about:blank";

  const statusClass = item.acceptedAt ? "accepted" : busy ? "busy" : item.status === "ready" ? "ready" : item.status === "failed" ? "failed" : "";
  const statusText = item.acceptedAt ? "accepted" : busy ? (STEP_LABELS[item.status] || "working") : (item.status || "unknown");
  const progressNote = busy && item.progress && item.progress.changedCount
    ? '<span class="progress-note">' + item.progress.changedCount + ' file' + (item.progress.changedCount === 1 ? '' : 's') + ' changed</span>'
    : '';
  const isVariant = item.kind === "variant";
  const canIterate = isVariant && !busy;
  const key = itemKey(item);
  const focused = state.focusedKey === key;

  const metaText = escapeHtml(item.id)
    + (item.commitSha ? " · " + escapeHtml(item.commitSha.slice(0, 8)) : "")
    + (item.iterationCount ? " · iter " + item.iterationCount : "")
    + (item.acceptedStrategy ? " · " + escapeHtml(item.acceptedStrategy) : "");

  const header = card.querySelector(".window-header");
  header.innerHTML = [
    '<div class="window-title">',
      '<span class="name" title="' + escapeAttr(item.name || item.id) + '">' + escapeHtml(item.name || item.id) + '</span>',
    '</div>',
    '<div class="window-status">',
      '<span class="status ' + statusClass + '">' + (busy ? '<span class="pulse"></span>' : '') + escapeHtml(statusText) + '</span>',
    '</div>',
    '<div class="window-meta">',
      '<span class="id" title="' + escapeAttr(item.id) + '">' + metaText + '</span>',
      progressNote,
    '</div>',
    '<div class="actions">',
      hasFrame ? '<a class="icon-btn open-window" href="' + escapeAttr(url) + '" target="_blank" rel="noreferrer" title="Open in new tab" aria-label="Open in new tab">' + svgIcon("open") + '</a>' : '',
      ready ? actionButton("reload-window", "reload", "Reload preview") : '',
      canIterate && item.commitSha ? actionButton("reroll-window", "reroll", "Reroll — fresh take on this direction") : '',
      canIterate && item.commitSha ? actionButton("continue-window", "continue", "Continue with a prompt") : '',
      actionButton("focus-window", focused ? "minimize" : "focus", focused ? "Exit focus" : "Focus (full width)", { active: focused }),
      isVariant ? actionButton("accept-window", "accept", "Accept (" + state.strategy + ")", { primary: true, disabled: !item.commitSha || Boolean(item.acceptedAt) || busy }) : '',
      actionButton("menu-window", "more", "More actions"),
    '</div>',
  ].join("");

  const reload = header.querySelector(".reload-window");
  if (reload) reload.addEventListener("click", () => reloadFrame(key));
  const reroll = header.querySelector(".reroll-window");
  if (reroll) reroll.addEventListener("click", () => {
    if (!confirm("Reroll " + (item.name || item.id) + "? This discards the current iteration and explores a fresh take on the same direction.")) return;
    iterateVariant(item.id, "reroll").catch((error) => toast(error.message || error, true));
  });
  const cont = header.querySelector(".continue-window");
  if (cont) cont.addEventListener("click", () => promptContinue(item));
  const accept = header.querySelector(".accept-window");
  if (accept) accept.addEventListener("click", () => acceptVariant(item.id).catch((error) => toast(error.message || error, true)));
  header.querySelector(".focus-window").addEventListener("click", () => {
    state.focusedKey = state.focusedKey === key ? null : key;
    render();
  });
  header.querySelector(".menu-window").addEventListener("click", (event) => openCardMenu(event.currentTarget, item, key));

  card.dataset.busy = busy ? "1" : "0";
  renderFrame(card.querySelector(".frame-shell"), { ready, busy, hasFrame, url, viewport, scale, item });
  schedulePostReadyRefresh(key, ready);
}

// Once a preview becomes ready, reload its iframe one time shortly after, so a frame that
// loaded a beat too early (server just came up / fresh build) shows the real site. Tracked
// per ready-cycle: it fires once, and only re-arms after the card goes busy again — never loops.
function schedulePostReadyRefresh(key, ready) {
  if (!ready) {
    state.readyRefreshed.delete(key);
    return;
  }
  if (state.readyRefreshed.has(key)) return;
  state.readyRefreshed.add(key);
  setTimeout(() => {
    if (state.cards.has(key)) reloadFrame(key);
  }, POST_READY_REFRESH_MS);
}

function openCardMenu(anchor, item, key) {
  const entries = [];
  const columns = activeColumnCount();
  if (columns > 1 && state.focusedKey !== key) {
    const span = Math.max(1, Math.min(state.spans.get(key) || 1, columns));
    if (span < columns) entries.push({ label: "Widen", onClick: () => { state.spans.set(key, span + 1); render(); } });
    if (span > 1) entries.push({ label: "Narrow", onClick: () => { state.spans.set(key, span - 1); render(); } });
  }
  if (item.diffStat) entries.push({ label: "Diff", onClick: () => showModal("Diff stat · " + (item.name || item.id), item.diffStat) });
  if (item.summary) entries.push({ label: "Summary", onClick: () => showModal("Summary · " + (item.name || item.id), item.summary) });
  if (item.kind === "variant") entries.push({ label: "Output log", onClick: () => showOutput(item).catch((error) => showModal("Output · " + (item.name || item.id), error.message || error)) });
  if (item.error) entries.push({ label: "Error", onClick: () => showModal("Error · " + (item.name || item.id), item.error) });
  if (entries.length) entries.push({ sep: true });
  entries.push({ label: "Close preview", danger: true, onClick: () => {
    state.closedIds.add(key);
    render();
  } });
  openMenu(anchor, entries);
}

function openMenu(anchor, entries) {
  closeMenu();
  const menu = document.createElement("div");
  menu.className = "menu";
  for (const entry of entries) {
    if (entry.sep) {
      const sep = document.createElement("div");
      sep.className = "menu-sep";
      menu.appendChild(sep);
      continue;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = entry.label;
    if (entry.danger) button.className = "danger";
    button.addEventListener("click", () => {
      closeMenu();
      entry.onClick();
    });
    menu.appendChild(button);
  }
  document.body.appendChild(menu);
  const rect = anchor.getBoundingClientRect();
  const width = menu.offsetWidth;
  menu.style.top = Math.round(rect.bottom + 6) + "px";
  menu.style.left = Math.round(Math.min(rect.left, window.innerWidth - width - 8)) + "px";
  setTimeout(() => {
    document.addEventListener("click", onDocClickForMenu);
    document.addEventListener("keydown", onEscForMenu);
  }, 0);
}

function onDocClickForMenu(event) {
  if (event.target.closest(".menu")) return;
  closeMenu();
}
function onEscForMenu(event) {
  if (event.key === "Escape") closeMenu();
}
function closeMenu() {
  const existing = document.querySelector(".menu");
  if (existing) existing.remove();
  document.removeEventListener("click", onDocClickForMenu);
  document.removeEventListener("keydown", onEscForMenu);
}

function renderFrame(shell, input) {
  if (!input.hasFrame) {
    shell.dataset.src = "";
    shell.innerHTML = input.busy
      ? '<div class="empty"><div class="spinner"></div><div>Building preview…</div></div>'
      : input.item && input.item.status === "failed"
        ? '<div class="empty"><div>Generation failed.</div><div class="hint">Open the menu for the error and output log.</div></div>'
        : '<div class="empty">Not ready yet</div>';
    return;
  }

  let scaler = shell.querySelector(".frame-scaler");
  let frame = scaler ? scaler.querySelector("iframe") : null;
  if (!scaler || !frame) {
    shell.innerHTML = "";
    scaler = document.createElement("div");
    scaler.className = "frame-scaler";
    frame = document.createElement("iframe");
    frame.className = "preview-frame";
    scaler.appendChild(frame);
    shell.appendChild(scaler);
  }

  if (input.viewport.responsive) {
    scaler.style.width = "100%";
    scaler.style.height = "100%";
    frame.removeAttribute("width");
    frame.removeAttribute("height");
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.transform = "none";
  } else {
    const w = input.viewport.width;
    const h = input.viewport.height;
    const s = input.scale;
    // Size the wrapper to the scaled dimensions so a zoomed-out preview does not reserve
    // its full unscaled height — that was the empty space below the iframe.
    scaler.style.width = Math.round(w * s) + "px";
    scaler.style.height = Math.round(h * s) + "px";
    frame.width = w;
    frame.height = h;
    frame.style.width = w + "px";
    frame.style.height = h + "px";
    frame.style.transform = "scale(" + s + ")";
  }

  if (frame.dataset.src !== input.url) {
    frame.dataset.src = input.url;
    frame.src = input.url;
  }

  const existingVeil = shell.querySelector(".frame-veil");
  if (input.busy) {
    if (!existingVeil) {
      const veil = document.createElement("div");
      veil.className = "frame-veil";
      veil.innerHTML = '<div class="spinner"></div><div>Rebuilding…</div>';
      shell.appendChild(veil);
    }
  } else if (existingVeil) {
    existingVeil.remove();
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

// Effective column count, used to set the board grid and cap per-card spans. For "auto"
// the CSS auto-fill decides the real count; this estimate just bounds Widen/Narrow.
function activeColumnCount() {
  const normalized = normalizeGridColumns(state.gridColumns);
  if (normalized !== "auto") return normalized;
  const width = Math.max(320, window.innerWidth || 1440);
  return width >= 1500 ? 3 : width >= 980 ? 2 : 1;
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

function promptContinue(item) {
  showPromptModal({
    title: "Continue · " + (item.name || item.id),
    label: "Describe what to change or refine in this variant.",
    placeholder: "e.g. tighten the hero spacing and use a warmer accent color",
    submitLabel: "Continue",
    initial: item.lastInstruction || "",
    required: true,
  }).then((value) => {
    if (value == null) return;
    iterateVariant(item.id, "continue", value).catch((error) => toast(error.message || error, true));
  });
}

function promptNewVariation() {
  showPromptModal({
    title: "New variation",
    label: "Optional prompt for the new variation. Leave blank to use the project's default direction.",
    placeholder: "e.g. a bold editorial landing page with large serif headings",
    submitLabel: "Generate",
    required: false,
  }).then((value) => {
    if (value == null) return;
    newVariation(value).catch((error) => toast(error.message || error, true));
  });
}

function showPromptModal(options) {
  return new Promise((resolve) => {
    const existing = document.querySelector(".modal-backdrop");
    if (existing) existing.remove();
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = [
      '<section class="modal" role="dialog" aria-modal="true">',
        '<div class="modal-header"><div class="modal-title">' + escapeHtml(options.title) + '</div></div>',
        '<div class="modal-form">',
          '<label>' + escapeHtml(options.label || "") +
            '<textarea placeholder="' + escapeAttr(options.placeholder || "") + '"></textarea>',
          '</label>',
          options.required ? '' : '<div class="hint">Leave empty to use the default direction.</div>',
        '</div>',
        '<div class="modal-footer">',
          '<button type="button" class="modal-cancel">Cancel</button>',
          '<button type="button" class="modal-submit btn-primary">' + escapeHtml(options.submitLabel || "Submit") + '</button>',
        '</div>',
      '</section>',
    ].join("");
    document.body.appendChild(backdrop);
    const textarea = backdrop.querySelector("textarea");
    textarea.value = options.initial || "";
    setTimeout(() => textarea.focus(), 0);

    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      document.removeEventListener("keydown", onKeydown);
      backdrop.remove();
      resolve(value);
    };
    const submit = () => {
      const value = textarea.value.trim();
      if (options.required && !value) {
        textarea.focus();
        return;
      }
      finish(value);
    };
    backdrop.querySelector(".modal-cancel").addEventListener("click", () => finish(null));
    backdrop.querySelector(".modal-submit").addEventListener("click", submit);
    backdrop.addEventListener("click", (event) => { if (event.target === backdrop) finish(null); });
    function onKeydown(event) {
      if (event.key === "Escape") finish(null);
      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit();
    }
    document.addEventListener("keydown", onKeydown);
  });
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

function toast(message, isError = false) {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const node = document.createElement("div");
  node.className = "toast" + (isError ? " error" : "");
  node.textContent = String(message);
  stack.appendChild(node);
  setTimeout(() => {
    node.style.opacity = "0";
    setTimeout(() => node.remove(), 200);
  }, isError ? 5200 : 3200);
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

const ICON_PATHS = {
  open: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  reload: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/>',
  reroll: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  continue: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a1 1 0 0 1 3 3l-9 9-3.5 1 1-3.5z"/>',
  accept: '<path d="M20 6 9 17l-5-5"/>',
  focus: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  more: '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  resize: '<path d="M20 20 8 20"/><path d="M20 20 20 8"/><path d="M20 20 13 13"/>',
};

function svgIcon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || "") + '</svg>';
}

function actionButton(cls, icon, title, options = {}) {
  const classes = "icon-btn" + (options.primary ? " primary" : "") + (options.active ? " active" : "") + " " + cls;
  return '<button type="button" class="' + classes + '" title="' + escapeAttr(title) + '" aria-label="' + escapeAttr(title) + '"' + (options.disabled ? " disabled" : "") + '>' + svgIcon(icon) + '</button>';
}

fetchSession().catch((error) => {
  document.getElementById("app").innerHTML = '<div class="empty error">' + escapeHtml(error.stack || error.message || error) + '</div>';
});
setInterval(() => {
  fetchSession().catch(() => undefined);
}, 5000);
`;
