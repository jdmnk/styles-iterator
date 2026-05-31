/** @type {import("styles-iterator").StylesIteratorConfig} */
export default {
  count: 6,
  concurrency: 3,
  basePort: 47000,
  includeBaseline: true,
  cursor: {
    bin: "cursor-agent",
    model: "Composer 2.5",
    outputFormat: "stream-json",
    timeoutMs: 10 * 60_000,
  },
  app: {
    prepareCommand: "pnpm install --frozen-lockfile",
    devCommand: "pnpm dev -- --host 127.0.0.1 --port {port} --strictPort",
    url: "http://127.0.0.1:{port}",
    healthPath: "/",
  },
  checks: { commands: ["pnpm lint", "pnpm typecheck"], allowFailure: true },
  routes: ["/", "/pricing", "/dashboard"],
  prompt: {
    base: "Generate one strong UI direction. Focus on visual design only.",
    variants: [
      "Minimal Swiss SaaS",
      "Dark premium Linear-style",
      "Warm editorial landing page",
      "Playful startup aesthetic",
      "Enterprise dashboard polish",
      "Bold high-contrast marketing UI",
    ],
  },
};
