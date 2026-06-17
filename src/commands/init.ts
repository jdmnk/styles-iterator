import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { pathExists } from "../utils/fs.js";

// The shipped TypeScript example is the single source of truth for the generated
// config. It lives at the package root and is listed in package.json "files".
// From dist/commands/init.js that is two levels up.
const templatePath = fileURLToPath(new URL("../../styles-iterator.config.example.ts", import.meta.url));

/**
 * Derive the `.mjs` config from the canonical `.ts` template by stripping the two
 * TypeScript-only pieces: the leading `type StylesIteratorConfig = {…}` block and the
 * trailing `satisfies StylesIteratorConfig`. Everything inside `export default {…}` is
 * already valid ESM, so the result needs no separate hand-maintained file.
 */
export function tsConfigToMjs(tsSource: string): string {
  const start = tsSource.indexOf("export default {");
  if (start === -1) throw new Error("Config template is missing an `export default` block.");
  return tsSource.slice(start).replace(/ satisfies StylesIteratorConfig;(\s*)$/, ";$1");
}

export async function initCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const format = getStringFlag(argv.flags, ["format"], "ts");
  const force = getBooleanFlag(argv.flags, ["force", "f"], false);
  const fileName = format === "mjs" ? "styles-iterator.config.mjs" : "styles-iterator.config.ts";
  const target = path.resolve(process.cwd(), fileName);

  if ((await pathExists(target)) && !force) {
    throw new Error(`${fileName} already exists. Pass --force to overwrite.`);
  }

  const template = await fs.readFile(templatePath, "utf8");
  const contents = format === "mjs" ? tsConfigToMjs(template) : template;
  await fs.writeFile(target, contents, "utf8");
  log.info(`Created ${fileName}`);
}
