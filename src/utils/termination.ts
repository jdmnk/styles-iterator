import { terminateCommandProcesses } from "./command.js";
import type { Logger } from "./logger.js";
import { terminateManagedProcesses } from "./process.js";

export function installTerminationHandlers(log: Logger): {
  readonly requested: boolean;
  readonly signal: string | undefined;
  wait: () => Promise<void>;
  dispose: () => void;
} {
  let requested = false;
  let signal: string | undefined;
  let resolveWait: () => void = () => undefined;
  let cleanupPromise: Promise<void> = Promise.resolve();
  const waitPromise = new Promise<void>((resolve) => {
    resolveWait = resolve;
  });
  const onSignal = (received: string): void => {
    if (requested) return;
    requested = true;
    signal = received;
    process.exitCode = received === "SIGINT" ? 130 : 143;
    log.warn(`Received ${received}; stopping active commands and servers...`);
    cleanupPromise = Promise.all([
      terminateCommandProcesses(),
      terminateManagedProcesses(),
    ]).then(() => undefined);
    resolveWait();
  };

  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  process.once("SIGHUP", onSignal);

  return {
    get requested() {
      return requested;
    },
    get signal() {
      return signal;
    },
    wait: async () => {
      await waitPromise;
      await cleanupPromise;
    },
    dispose: () => {
      process.off("SIGINT", onSignal);
      process.off("SIGTERM", onSignal);
      process.off("SIGHUP", onSignal);
      resolveWait();
    },
  };
}
