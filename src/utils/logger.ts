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

  value(value: string): string {
    return this.style("36;1", value);
  }

  path(value: string): string {
    return this.style("36", value);
  }

  url(value: string): string {
    return this.style("34;1", value);
  }

  ok(value: string): string {
    return this.style("32;1", value);
  }

  warnText(value: string): string {
    return this.style("33;1", value);
  }

  bad(value: string): string {
    return this.style("31;1", value);
  }

  muted(value: string): string {
    return this.style("90", value);
  }

  status(value: string): string {
    const normalized = value.trim();
    if (normalized === "ready" || normalized === "passed" || normalized === "clean" || normalized === "ok") return this.ok(value);
    if (normalized === "failed" || normalized === "dirty") return this.bad(value);
    if (normalized === "serving" || normalized === "generating" || normalized === "preparing" || normalized === "checking" || normalized === "committing") return this.warnText(value);
    if (normalized === "skipped" || normalized === "pending") return this.muted(value);
    return value;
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

  protected style(code: string, value: string): string {
    return color(code, value, streamFor("info"));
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
  // Ordered so consecutive variants (v01, v02, v03, …) land on clearly different hues
  // — cyan, yellow, magenta, green, … — instead of adjacent cyan/blue that look alike.
  const colors = ["36", "33", "35", "32", "94", "95", "92", "93", "96", "34"];
  // Variant ids look like "v01-...", "v02-...". Color them by their index so the first
  // ten get distinct, non-repeating colors instead of hashing into accidental collisions.
  const numbered = /^v(\d+)/i.exec(prefix);
  if (numbered) {
    const index = Number.parseInt(numbered[1] ?? "", 10) - 1;
    if (Number.isInteger(index) && index >= 0) return colors[index % colors.length] ?? "36";
  }
  let hash = 0;
  for (const char of prefix) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length] ?? "36";
}
