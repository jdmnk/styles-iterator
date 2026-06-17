import * as http from "node:http";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import type { AcceptStrategy, NormalizedConfig, SessionManifest } from "../types.js";
import { brandLogoSvg, harnessClientJs, harnessCss, harnessHtml } from "../harness/assets.js";
import { isPortFree } from "../utils/port.js";
import { findVariant } from "./session.js";

const require = createRequire(import.meta.url);
const gridstackJsPath = require.resolve("gridstack/dist/gridstack-all.js");
const gridstackCssPath = require.resolve("gridstack/dist/gridstack.min.css");

export interface HarnessServer {
  url: string;
  close: () => Promise<void>;
}

export interface HarnessHandlerInput {
  config: NormalizedConfig;
  getManifest: () => SessionManifest;
  onAccept: (variantId: string, strategy: AcceptStrategy) => Promise<string>;
  onIterate?: (variantId: string, mode: "reroll" | "continue", instruction?: string) => Promise<void>;
  onNewVariation?: (instruction?: string) => Promise<void>;
}

const VARIATION_LOCK_KEY = "__variation__";

export async function startHarness(input: HarnessHandlerInput): Promise<HarnessServer> {
  const port = await findHarnessPort(input.config.harness.port, input.config.harness.host);
  const inFlight = new Set<string>();

  const server = http.createServer((request: any, response: any) => {
    void handleRequest(request, response, input, inFlight).catch((error) => {
      sendText(response, 500, error instanceof Error ? error.stack || error.message : String(error));
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, input.config.harness.host, () => resolve());
  });

  const url = `http://${input.config.harness.host}:${port}`;
  if (input.config.harness.open) openBrowser(url);

  return {
    url,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

async function handleRequest(
  request: any,
  response: any,
  input: HarnessHandlerInput,
  inFlight: Set<string>,
): Promise<void> {
  const url = new URL(request.url || "/", "http://127.0.0.1");

  if (request.method === "GET" && url.pathname === "/") return sendHtml(response, harnessHtml);
  if (request.method === "GET" && (url.pathname === "/favicon.svg" || url.pathname === "/logo.svg")) return send(response, 200, "image/svg+xml; charset=utf-8", brandLogoSvg);
  if (request.method === "GET" && url.pathname === "/favicon.ico") return send(response, 204, "image/x-icon", "");
  if (request.method === "GET" && url.pathname === "/vendor/gridstack.js") return send(response, 200, "text/javascript; charset=utf-8", await fs.readFile(gridstackJsPath, "utf8"));
  if (request.method === "GET" && url.pathname === "/vendor/gridstack.css") return send(response, 200, "text/css; charset=utf-8", await fs.readFile(gridstackCssPath, "utf8"));
  if (request.method === "GET" && url.pathname === "/style.css") return send(response, 200, "text/css; charset=utf-8", harnessCss);
  if (request.method === "GET" && url.pathname === "/client.js") return send(response, 200, "text/javascript; charset=utf-8", harnessClientJs);
  if (request.method === "GET" && url.pathname === "/api/session") {
    return sendJson(response, {
      manifest: input.getManifest(),
      routes: input.config.routes,
      viewports: input.config.viewports,
      harness: {
        autoRefresh: input.config.harness.autoRefresh,
        autoRefreshIntervalMs: input.config.harness.autoRefreshIntervalMs,
        gridColumns: input.config.harness.gridColumns,
      },
    });
  }
  if (request.method === "GET" && url.pathname === "/api/output") {
    const variantId = url.searchParams.get("variantId") || "";
    if (!variantId) return sendText(response, 400, "variantId is required");
    const manifest = input.getManifest();
    const variant = findVariant(manifest, variantId);
    const log = await findVariantOutputLog(manifest, variant.id);
    if (!log) return sendText(response, 404, `No agent output log found for ${variant.id}`);
    const value = await fs.readFile(log.path, "utf8");
    const headers = url.searchParams.get("download") === "1"
      ? { "content-disposition": `attachment; filename="${variant.id}.${log.agent}.log"` }
      : undefined;
    return send(response, 200, "text/plain; charset=utf-8", value, headers);
  }
  if (request.method === "POST" && url.pathname === "/api/accept") {
    const body = await readBody(request);
    const parsed = parseJsonBody(body);
    if (!parsed.variantId) return sendText(response, 400, "variantId is required");
    const message = await input.onAccept(parsed.variantId, parsed.strategy || "cherry-pick");
    return sendText(response, 200, message);
  }
  if (request.method === "POST" && url.pathname === "/api/iterate") {
    if (!input.onIterate) return sendText(response, 501, "Iteration is not available for this session.");
    const parsed = parseJsonBody(await readBody(request));
    const variantId = String(parsed.variantId || "");
    const mode = parsed.mode === "continue" ? "continue" : parsed.mode === "reroll" ? "reroll" : undefined;
    if (!variantId) return sendText(response, 400, "variantId is required");
    if (!mode) return sendText(response, 400, "mode must be \"reroll\" or \"continue\"");
    if (mode === "continue" && !String(parsed.instruction || "").trim()) {
      return sendText(response, 400, "A prompt is required to continue a variant.");
    }
    if (inFlight.has(variantId)) return sendText(response, 409, `${variantId} is already iterating.`);
    inFlight.add(variantId);
    void input.onIterate(variantId, mode, parsed.instruction).finally(() => inFlight.delete(variantId));
    return sendText(response, 202, `Started ${mode} for ${variantId}.`);
  }
  if (request.method === "POST" && url.pathname === "/api/variation") {
    if (!input.onNewVariation) return sendText(response, 501, "New variations are not available for this session.");
    const parsed = parseJsonBody(await readBody(request));
    if (inFlight.has(VARIATION_LOCK_KEY)) return sendText(response, 409, "A new variation is already being generated.");
    inFlight.add(VARIATION_LOCK_KEY);
    void input.onNewVariation(parsed.instruction).finally(() => inFlight.delete(VARIATION_LOCK_KEY));
    return sendText(response, 202, "Started a new variation.");
  }

  sendText(response, 404, "Not found");
}

function parseJsonBody(body: string): any {
  try {
    return JSON.parse(body || "{}");
  } catch {
    return {};
  }
}

async function readBody(request: any): Promise<string> {
  let body = "";
  for await (const chunk of request) body += String(chunk);
  return body;
}

function sendHtml(response: any, value: string): void {
  send(response, 200, "text/html; charset=utf-8", value);
}

function sendJson(response: any, value: unknown): void {
  send(response, 200, "application/json; charset=utf-8", JSON.stringify(value));
}

function sendText(response: any, status: number, value: string): void {
  send(response, status, "text/plain; charset=utf-8", value);
}

function send(response: any, status: number, contentType: string, value: string, headers: Record<string, string> = {}): void {
  response.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store",
    ...headers,
  });
  response.end(value);
}

async function findVariantOutputLog(manifest: SessionManifest, variantId: string): Promise<{ path: string; agent: "codex" | "cursor" | "claude" } | undefined> {
  const candidates = [
    { path: path.join(manifest.stateDir, "logs", `${variantId}.codex.log`), agent: "codex" as const },
    { path: path.join(manifest.stateDir, "logs", `${variantId}.cursor.log`), agent: "cursor" as const },
    { path: path.join(manifest.stateDir, "logs", `${variantId}.claude.log`), agent: "claude" as const },
  ];
  const existing = await Promise.all(candidates.map(async (candidate) => {
    const stat = await fs.stat(candidate.path).catch(() => undefined);
    return stat ? { ...candidate, mtimeMs: stat.mtimeMs } : undefined;
  }));
  return existing
    .filter((candidate): candidate is { path: string; agent: "codex" | "cursor" | "claude"; mtimeMs: number } => Boolean(candidate))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)[0];
}

async function findHarnessPort(start: number, host: string): Promise<number> {
  for (let port = start; port < start + 25; port += 1) {
    if (await isPortFree(port, host)) return port;
  }
  throw new Error(`No free harness port found from ${start} to ${start + 24}.`);
}

function openBrowser(url: string): void {
  const command = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  const child = spawn(command, args, { stdio: "ignore", detached: true });
  child.on("error", () => undefined);
  child.unref();
}
