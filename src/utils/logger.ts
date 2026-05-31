export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const priorities: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 99,
};

export class Logger {
  constructor(private readonly level: LogLevel = "info") {}

  debug(message: string): void {
    this.write("debug", message);
  }

  info(message: string): void {
    this.write("info", message);
  }

  warn(message: string): void {
    this.write("warn", message);
  }

  error(message: string): void {
    this.write("error", message);
  }

  child(prefix: string): Logger {
    return new PrefixedLogger(this.level, prefix);
  }

  protected write(level: LogLevel, message: string): void {
    if (priorities[level] < priorities[this.level]) return;
    const stream = level === "error" || level === "warn" ? process.stderr : process.stdout;
    const label = level === "info" ? "" : `${level}: `;
    stream.write(`${label}${message}\n`);
  }
}

class PrefixedLogger extends Logger {
  constructor(level: LogLevel, private readonly prefix: string) {
    super(level);
  }

  protected override write(level: LogLevel, message: string): void {
    super.write(level, `[${this.prefix}] ${message}`);
  }
}

export const logger = new Logger(process.env.STYLES_ITERATOR_DEBUG ? "debug" : "info");
