export interface ParsedArgv {
  command: string;
  positionals: string[];
  flags: Record<string, string | boolean | string[]>;
}

export function parseArgv(argv: string[]): ParsedArgv {
  const [command = "help", ...rest] = argv;
  const positionals: string[] = [];
  const flags: Record<string, string | boolean | string[]> = {};

  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token) continue;

    if (token === "--") {
      positionals.push(...rest.slice(i + 1));
      break;
    }

    if (token.startsWith("--no-")) {
      const positiveKey = token.slice(5);
      setFlag(flags, positiveKey, false);
      setFlag(flags, `no-${positiveKey}`, true);
      continue;
    }

    if (token.startsWith("--")) {
      const eqIndex = token.indexOf("=");
      if (eqIndex !== -1) {
        setFlag(flags, token.slice(2, eqIndex), token.slice(eqIndex + 1));
        continue;
      }

      const key = token.slice(2);
      const next = rest[i + 1];
      if (next && !next.startsWith("-")) {
        setFlag(flags, key, next);
        i += 1;
      } else {
        setFlag(flags, key, true);
      }
      continue;
    }

    if (token.startsWith("-") && token.length > 1) {
      if (token.length === 2) {
        const next = rest[i + 1];
        if (next && !next.startsWith("-")) {
          setFlag(flags, token.slice(1), next);
          i += 1;
        } else {
          setFlag(flags, token.slice(1), true);
        }
        continue;
      }

      const match = token.match(/^-([A-Za-z])=(.+)$/) ?? token.match(/^-([A-Za-z])(.+)$/);
      if (match?.[1] && match[2] && isValueShortFlag(match[1])) {
        setFlag(flags, match[1], match[2]);
        continue;
      }

      const chars = token.slice(1).split("");
      for (const char of chars) setFlag(flags, char, true);
      continue;
    }

    positionals.push(token);
  }

  return { command, positionals, flags };
}

function isValueShortFlag(flag: string): boolean {
  return new Set(["c", "j", "n", "p", "r", "s"]).has(flag);
}

function setFlag(flags: Record<string, string | boolean | string[]>, key: string, value: string | boolean): void {
  const existing = flags[key];
  if (Array.isArray(existing)) {
    existing.push(String(value));
    return;
  }
  if (existing !== undefined) {
    flags[key] = [String(existing), String(value)];
    return;
  }
  flags[key] = value;
}

export function getStringFlag(flags: Record<string, string | boolean | string[]>, names: string[], fallback?: string): string | undefined {
  for (const name of names) {
    const value = flags[name];
    if (typeof value === "string") return value;
    if (typeof value === "boolean") return String(value);
    if (Array.isArray(value)) return value.at(-1);
  }
  return fallback;
}

export function getNumberFlag(flags: Record<string, string | boolean | string[]>, names: string[], fallback?: number): number | undefined {
  const raw = getStringFlag(flags, names);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`Expected numeric flag ${names.map((name) => `--${name}`).join("/")}, got ${raw}`);
  return value;
}

export function getBooleanFlag(flags: Record<string, string | boolean | string[]>, names: string[], fallback = false): boolean {
  for (const name of names) {
    const value = flags[name];
    if (typeof value === "boolean") return value;
    if (typeof value === "string") return value !== "false" && value !== "0";
  }
  return fallback;
}

export function getRepeatedFlag(flags: Record<string, string | boolean | string[]>, names: string[]): string[] {
  const values: string[] = [];
  for (const name of names) {
    const value = flags[name];
    if (typeof value === "string") values.push(value);
    if (Array.isArray(value)) values.push(...value);
  }
  return values;
}
