#!/usr/bin/env node
import { parseArgv } from "./utils/args.js";
import { Logger } from "./utils/logger.js";
import { runCommand } from "./commands/run.js";
import { initCommand } from "./commands/init.js";
import { listCommand } from "./commands/list.js";
import { diffCommand } from "./commands/diff.js";
import { acceptCommand } from "./commands/accept.js";
import { cleanupCommand } from "./commands/cleanup.js";
import { doctorCommand } from "./commands/doctor.js";
import { serveCommand } from "./commands/serve.js";
import { helpText } from "./commands/help.js";

const logger = new Logger(process.env.STYLES_ITERATOR_DEBUG ? "debug" : "info");

async function main(): Promise<void> {
  const argv = parseArgv(process.argv.slice(2));

  if (argv.command === "help" || argv.command === "--help" || argv.command === "-h") {
    process.stdout.write(helpText());
    return;
  }

  if (argv.command === "version" || argv.command === "--version" || argv.command === "-v") {
    process.stdout.write("styles-iterator 0.1.0\n");
    return;
  }

  switch (argv.command) {
    case "init":
      await initCommand(argv, logger);
      return;
    case "doctor":
      await doctorCommand(argv, logger);
      return;
    case "run":
      await runCommand(argv, logger);
      return;
    case "serve":
    case "resume":
      await serveCommand(argv, logger);
      return;
    case "list":
    case "ls":
      await listCommand(argv, logger);
      return;
    case "diff":
      await diffCommand(argv);
      return;
    case "accept":
      await acceptCommand(argv, logger);
      return;
    case "cleanup":
      await cleanupCommand(argv, logger);
      return;
    default:
      throw new Error(`Unknown command: ${argv.command}\n\n${helpText()}`);
  }
}

main().catch((error) => {
  const debug = Boolean(process.env.STYLES_ITERATOR_DEBUG);
  const message = error instanceof Error
    ? debug
      ? error.stack || error.message
      : error.message
    : String(error);
  process.stderr.write(`error: ${message}\n`);
  process.exitCode = 1;
});
