export const harnessCss = `
:root {
  color-scheme: light dark;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #0f1115;
  color: #f4f6fb;
}
* { box-sizing: border-box; }
body { margin: 0; background: #0f1115; }
.header {
  position: sticky;
  top: 0;
  z-index: 5;
  display: grid;
  gap: 12px;
  padding: 14px 18px;
  background: rgba(15, 17, 21, 0.94);
  border-bottom: 1px solid rgba(255,255,255,0.1);
  backdrop-filter: blur(16px);
}
.header-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
h1 { font-size: 15px; margin: 0; letter-spacing: 0.02em; }
.meta { color: #aeb6c8; font-size: 12px; }
select, button {
  border: 1px solid rgba(255,255,255,0.14);
  border-radius: 10px;
  background: #171b24;
  color: #f4f6fb;
  padding: 8px 10px;
  font: inherit;
  font-size: 13px;
}
button { cursor: pointer; }
button:hover { background: #202636; }
button:disabled { cursor: not-allowed; opacity: 0.5; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
  gap: 16px;
  padding: 16px;
}
.card {
  min-width: 0;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 16px;
  background: #151923;
  overflow: hidden;
  box-shadow: 0 18px 60px rgba(0,0,0,0.25);
}
.card-header {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}
.card-title { display: flex; justify-content: space-between; gap: 8px; align-items: start; }
.name { font-weight: 700; font-size: 13px; }
.id { color: #aeb6c8; font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.status { font-size: 11px; padding: 3px 8px; border-radius: 999px; background: #2a3142; color: #dbe4f7; white-space: nowrap; }
.status.ready { background: #153d2a; color: #a7f3c5; }
.status.failed { background: #4a1d22; color: #fecdd3; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }
.actions a { color: #dbe8ff; text-decoration: none; font-size: 12px; padding: 8px 10px; border: 1px solid rgba(255,255,255,0.14); border-radius: 10px; }
.summary, .diff { color: #c6cede; font-size: 12px; line-height: 1.5; white-space: pre-wrap; max-height: 180px; overflow: auto; background: #10131a; padding: 10px; border-radius: 10px; }
.frame-shell { overflow: auto; background: #0b0d12; }
iframe { display: block; border: 0; background: white; }
.empty { padding: 40px; color: #aeb6c8; }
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
  const ok = confirm("Apply " + variantId + " to the main worktree?");
  if (!ok) return;
  const response = await fetch("/api/accept", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ variantId, strategy: "cherry-pick" }),
  });
  const text = await response.text();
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
  const items = [];
  if (session.manifest.baseline) items.push({ kind: "baseline", ...session.manifest.baseline });
  for (const variant of session.manifest.variants) items.push({ kind: "variant", ...variant });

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
    const statusClass = item.status === "ready" ? "ready" : item.status === "failed" ? "failed" : "";
    card.innerHTML = \`
      <div class="card-header">
        <div class="card-title">
          <div>
            <div class="name">\${escapeHtml(item.name || item.id)}</div>
            <div class="id">\${escapeHtml(item.id)}\${item.commitSha ? " · " + item.commitSha.slice(0, 8) : ""}</div>
          </div>
          <span class="status \${statusClass}">\${escapeHtml(item.status || "unknown")}</span>
        </div>
        <div class="actions">
          <a href="\${url}" target="_blank" rel="noreferrer">Open</a>
          \${item.kind === "variant" ? '<button data-accept="' + item.id + '" ' + (!item.commitSha ? 'disabled' : '') + '>Accept</button>' : ''}
        </div>
        \${item.error ? '<div class="error">' + escapeHtml(item.error) + '</div>' : ''}
        \${item.diffStat ? '<details><summary>Diff stat</summary><div class="diff">' + escapeHtml(item.diffStat) + '</div></details>' : ''}
        \${item.summary ? '<details><summary>Summary</summary><div class="summary">' + escapeHtml(item.summary) + '</div></details>' : ''}
      </div>
      <div class="frame-shell">
        \${ready ? '<iframe src="' + url + '" width="' + viewport.width + '" height="' + viewport.height + '"></iframe>' : '<div class="empty">Not ready yet</div>'}
      </div>
    \`;
    grid.appendChild(card);
  }

  for (const button of root.querySelectorAll("button[data-accept]")) {
    button.addEventListener("click", () => acceptVariant(button.getAttribute("data-accept")));
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

fetchSession().catch((error) => {
  document.getElementById("app").innerHTML = '<div class="empty error">' + escapeHtml(error.stack || error.message || error) + '</div>';
});
setInterval(fetchSession, 5000);
`;
