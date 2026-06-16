import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { harnessClientJs, harnessCss } from "../dist/harness/assets.js";

const require = createRequire(import.meta.url);
const outputPath = path.resolve(process.argv[2] || path.join(os.tmpdir(), "styles-iterator-harness-fixture.html"));
const gridstackCss = await fs.readFile(require.resolve("gridstack/dist/gridstack.min.css"), "utf8");
const gridstackJs = await fs.readFile(require.resolve("gridstack/dist/gridstack-all.js"), "utf8");

const mockSession = {
  manifest: {
    id: "fixture-session",
    repoRoot: "/tmp/styles-iterator-fixture",
    repoName: "fixture",
    baseCommit: "1234567890abcdef",
    baseBranch: "main",
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    stateDir: "/tmp/styles-iterator-fixture/.styles-iterator/sessions/fixture-session",
    worktreeRoot: "/tmp/styles-iterator-fixture/.styles-iterator/worktrees/fixture-session",
    baseline: {
      id: "baseline",
      name: "Baseline",
      rootPath: "/tmp/styles-iterator-fixture",
      port: 47002,
      url: "http://127.0.0.1:47002",
      status: "ready",
    },
    variants: [
      {
        id: "v01-minimal-swiss-saas",
        name: "Minimal Swiss SaaS",
        prompt: "",
        branchName: "styles-iterator/fixture/v01-minimal-swiss-saas",
        worktreePath: "/tmp/styles-iterator-fixture/worktrees/v01",
        port: 47000,
        url: "http://127.0.0.1:47000",
        status: "ready",
        commitSha: "aaaaaaaa11111111",
        diffStat: " app/page.tsx | 12 +++++++-----",
        summary: "Fixture summary.",
      },
      {
        id: "v02-dark-premium-linear-style",
        name: "Dark premium Linear-style",
        prompt: "",
        branchName: "styles-iterator/fixture/v02-dark-premium-linear-style",
        worktreePath: "/tmp/styles-iterator-fixture/worktrees/v02",
        port: 47001,
        url: "http://127.0.0.1:47001",
        status: "ready",
        commitSha: "bbbbbbbb22222222",
        iterationCount: 2,
        diffStat: " src/App.tsx | 30 ++++++++++---",
        summary: "Iterated twice.",
      },
      {
        id: "v03-warm-editorial-landing-page",
        name: "Warm editorial landing page",
        prompt: "",
        branchName: "styles-iterator/fixture/v03-warm-editorial-landing-page",
        worktreePath: "/tmp/styles-iterator-fixture/worktrees/v03",
        port: 47003,
        url: "http://127.0.0.1:47003",
        status: "generating",
        commitSha: "cccccccc33333333",
        progress: { changedCount: 4 },
      },
    ],
  },
  routes: ["/", "/pricing"],
  viewports: [
    { name: "desktop", width: 1440, height: 1000 },
    { name: "laptop", width: 1280, height: 900 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "mobile", width: 390, height: 844 },
  ],
  harness: {
    autoRefresh: false,
    autoRefreshIntervalMs: 10000,
    gridColumns: "auto",
  },
};

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>styles-iterator harness fixture</title>
  <style>${gridstackCss}</style>
  <style>${harnessCss}</style>
</head>
<body>
  <div id="app"></div>
  <script>
    const mockSession = ${JSON.stringify(mockSession)};
    window.fetch = async (url, options = {}) => {
      const parsedUrl = typeof url === "string" ? new URL(url, "http://fixture.local") : new URL(url.url, "http://fixture.local");
      const pathname = parsedUrl.pathname;
      if (pathname === "/api/session") {
        return new Response(JSON.stringify(mockSession), { status: 200, headers: { "content-type": "application/json" } });
      }
      if (pathname === "/api/output") {
        const variantId = parsedUrl.searchParams.get("variantId") || "unknown";
        return new Response("# fixture agent output\\nvariant=" + variantId + "\\nchanged app/page.tsx\\n", {
          status: 200,
          headers: { "content-type": "text/plain" },
        });
      }
      if (pathname === "/api/accept" && options.method === "POST") {
        return new Response("Accepted fixture variant.", { status: 200, headers: { "content-type": "text/plain" } });
      }
      if (pathname === "/api/iterate" && options.method === "POST") {
        const body = JSON.parse(options.body || "{}");
        return new Response("Started " + (body.mode || "iterate") + " for " + (body.variantId || "variant") + ".", { status: 202, headers: { "content-type": "text/plain" } });
      }
      if (pathname === "/api/variation" && options.method === "POST") {
        return new Response("Started a new variation.", { status: 202, headers: { "content-type": "text/plain" } });
      }
      return new Response("Not found", { status: 404 });
    };
  </script>
  <script>${gridstackJs}</script>
  <script>${harnessClientJs}</script>
</body>
</html>`;

await fs.writeFile(outputPath, html, "utf8");
process.stdout.write(`${pathToFileURL(outputPath).href}\n`);
