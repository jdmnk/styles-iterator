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
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
  gap: 16px;
  padding: 16px;
}
.card {
  min-width: 0;
  border: 1px solid #2b2b2b;
  border-radius: 8px;
  background: #171717;
  overflow: hidden;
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
.frame-shell { overflow: auto; background: #0b0b0b; }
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
  viewportName: "desktop",
  scale: 0.75,
  strategy: "cherry-pick",
  readyOnly: false,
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
  state.session = await response.json();
  if (!state.session.routes.includes(state.route)) state.route = state.session.routes[0] || "/";
  if (!state.session.viewports.some((v) => v.name === state.viewportName)) state.viewportName = state.session.viewports[0]?.name || "desktop";
  render();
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

  const viewport = session.viewports.find((item) => item.name === state.viewportName) || session.viewports[0] || { name: "desktop", width: 1440, height: 1000 };
  const scale = Number(state.scale) || 1;
  const items = [];
  if (session.manifest.baseline) items.push({ kind: "baseline", ...session.manifest.baseline });
  for (const variant of session.manifest.variants) {
    if (state.readyOnly && variant.status !== "ready") continue;
    items.push({ kind: "variant", ...variant });
  }

  root.innerHTML = '';
  const header = document.createElement("header");
  header.className = "header";
  header.innerHTML = \`
    <div class="header-row">
      <h1>styles-iterator</h1>
      <span class="meta">session \${session.manifest.id}</span>
      <span class="meta">base \${session.manifest.baseBranch} @ \${session.manifest.baseCommit.slice(0, 8)}</span>
    </div>
    <div class="header-row">
      <label>Route <select id="route-select"></select></label>
      <label>Viewport <select id="viewport-select"></select></label>
      <label>Zoom <select id="scale-select"></select></label>
      <label>Accept <select id="strategy-select"></select></label>
      <label><input id="ready-only" type="checkbox" /> Ready only</label>
      <button id="reload-all">Reload all</button>
      <button id="refresh">Refresh status</button>
    </div>
  \`;
  root.appendChild(header);

  const routeSelect = header.querySelector("#route-select");
  for (const route of session.routes) {
    const option = document.createElement("option");
    option.value = route;
    option.textContent = route;
    option.selected = route === state.route;
    routeSelect.appendChild(option);
  }
  routeSelect.addEventListener("change", () => { state.route = routeSelect.value; render(); });

  const viewportSelect = header.querySelector("#viewport-select");
  for (const item of session.viewports) {
    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = item.name + " (" + item.width + "x" + item.height + ")";
    option.selected = item.name === state.viewportName;
    viewportSelect.appendChild(option);
  }
  viewportSelect.addEventListener("change", () => { state.viewportName = viewportSelect.value; render(); });
  const scaleSelect = header.querySelector("#scale-select");
  for (const item of [
    ["0.5", "50%"],
    ["0.75", "75%"],
    ["1", "100%"],
  ]) {
    const option = document.createElement("option");
    option.value = item[0];
    option.textContent = item[1];
    option.selected = String(state.scale) === item[0];
    scaleSelect.appendChild(option);
  }
  scaleSelect.addEventListener("change", () => { state.scale = Number(scaleSelect.value); render(); });

  const strategySelect = header.querySelector("#strategy-select");
  for (const item of ["cherry-pick", "squash", "apply"]) {
    const option = document.createElement("option");
    option.value = item;
    option.textContent = item;
    option.selected = item === state.strategy;
    strategySelect.appendChild(option);
  }
  strategySelect.addEventListener("change", () => { state.strategy = strategySelect.value; });

  const readyOnly = header.querySelector("#ready-only");
  readyOnly.checked = state.readyOnly;
  readyOnly.addEventListener("change", () => { state.readyOnly = readyOnly.checked; render(); });
  header.querySelector("#reload-all").addEventListener("click", () => document.querySelectorAll("iframe").forEach((frame) => frame.src = frame.src));
  header.querySelector("#refresh").addEventListener("click", fetchSession);

  const grid = document.createElement("main");
  grid.className = "grid";
  root.appendChild(grid);

  for (const item of items) {
    const ready = item.status === "ready" || item.status === "serving";
    const url = item.url ? routeUrl(item.url, state.route) : "about:blank";
    const card = document.createElement("article");
    card.className = "card";
    const statusClass = item.acceptedAt ? "accepted" : item.status === "ready" ? "ready" : item.status === "failed" ? "failed" : "";
    const statusText = item.acceptedAt ? "accepted" : item.status || "unknown";
    const shellHeight = Math.ceil(viewport.height * scale);
    card.innerHTML = \`
      <div class="card-header">
        <div class="card-title">
          <div>
            <div class="name">\${escapeHtml(item.name || item.id)}</div>
            <div class="id">\${escapeHtml(item.id)}\${item.commitSha ? " · " + item.commitSha.slice(0, 8) : ""}\${item.acceptedStrategy ? " · " + item.acceptedStrategy : ""}</div>
          </div>
          <span class="status \${statusClass}">\${escapeHtml(statusText)}</span>
        </div>
        <div class="actions">
          <a href="\${escapeAttr(url)}" target="_blank" rel="noreferrer">Open</a>
          \${item.kind === "variant" ? '<button data-accept="' + escapeAttr(item.id) + '" ' + (!item.commitSha || item.acceptedAt ? 'disabled' : '') + '>Accept</button>' : ''}
        </div>
        \${item.error ? '<div class="error">' + escapeHtml(item.error) + '</div>' : ''}
        \${item.diffStat ? '<details><summary>Diff stat</summary><div class="diff">' + escapeHtml(item.diffStat) + '</div></details>' : ''}
        \${item.summary ? '<details><summary>Summary</summary><div class="summary">' + escapeHtml(item.summary) + '</div></details>' : ''}
      </div>
      <div class="frame-shell" style="height: \${shellHeight}px">
        \${ready ? '<iframe src="' + escapeAttr(url) + '" width="' + viewport.width + '" height="' + viewport.height + '" style="transform: scale(' + scale + ')"></iframe>' : '<div class="empty">Not ready yet</div>'}
      </div>
    \`;
    grid.appendChild(card);
  }

  for (const button of root.querySelectorAll("button[data-accept]")) {
    button.addEventListener("click", () => acceptVariant(button.getAttribute("data-accept")).catch((error) => alert(error.message || error)));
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
setInterval(fetchSession, 5000);
`;
