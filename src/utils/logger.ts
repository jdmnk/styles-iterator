export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const priorities: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 99,
};

export class Logger {
  constructor(protected readonly level: LogLevel = "info") {}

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
    const stream = streamFor(level);
    stream.write(`${this.formatLine(level, message, stream)}\n`);
  }

  protected formatLine(level: LogLevel, message: string, stream: NodeJS.WriteStream): string {
    const label = level === "info" ? "" : color(levelLabel(level), `${level}: `, stream);
    return `${label}${message}`;
  }
}

class PrefixedLogger extends Logger {
  constructor(level: LogLevel, private readonly prefix: string) {
    super(level);
  }

  protected override formatLine(level: LogLevel, message: string, stream: NodeJS.WriteStream): string {
    const prefix = color(prefixColor(this.prefix), `[${this.prefix}]`, stream);
    return super.formatLine(level, `${prefix} ${message}`, stream);
  }
}

export const logger = new Logger(process.env.STYLES_ITERATOR_DEBUG ? "debug" : "info");

function streamFor(level: LogLevel): NodeJS.WriteStream {
  return level === "error" || level === "warn" ? process.stderr : process.stdout;
}

function supportsColor(stream: NodeJS.WriteStream): boolean {
  if (process.env.NO_COLOR) return false;
  if (process.env.FORCE_COLOR && process.env.FORCE_COLOR !== "0") return true;
  return Boolean(stream.isTTY);
}

function color(code: string, value: string, stream: NodeJS.WriteStream): string {
  if (!supportsColor(stream)) return value;
  return `\x1b[${code}m${value}\x1b[0m`;
}

function levelLabel(level: LogLevel): string {
  if (level === "error") return "31;1";
  if (level === "warn") return "33;1";
  if (level === "debug") return "90";
  return "0";
}

function prefixColor(prefix: string): string {
  const colors = ["36", "35", "34", "32", "33", "95", "96", "92", "93", "94"];
  let hash = 0;
  for (const char of prefix) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length] ?? "36";
}
