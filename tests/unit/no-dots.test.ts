import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Owner rule: the only acceptable dot shows whether a human is online (and when they were last online).
// Everything else is a word, a count, or nothing. Allow-list: none (no surface shows human presence).
const root = join(__dirname, "../..");
const SMALL = "(?:0\\.5|0\\.75|1|1\\.5|2|2\\.5|3)";
const PULSE = /animate-ping|animate-pulse-ring|ng-ping|keyframes\s+(?:pulse|ping|breathe)/;
const NAMED = /\b(?:Risk|Status|Presence|Unread|Live)Dot\b|\bbg-dot\b|\blive-dot\b/;

function tags(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(/<(?:span|div|i|b|motion\.span|motion\.div)\b/g)) {
    let i = (m.index ?? 0) + m[0].length;
    let depth = 0;
    while (i < source.length) {
      const c = source[i];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0 && source[i - 1] !== "=") break;
      i++;
    }
    out.push(source.slice(m.index, i + 1));
  }
  return out;
}

function isDotTag(tag: string): boolean {
  if (tag.length > 900 || !tag.includes("rounded-full")) return false;
  if (/transition-transform|translate-x|overflow-hidden|\bw-full|\bh-full|px-/.test(tag)) return false;
  const size = new RegExp(`(?<![\\w:\\[-])size-${SMALL}(?![\\w./])`);
  const h = new RegExp(`(?<![\\w:\\[-])h-${SMALL}(?![\\w./])`);
  const w = new RegExp(`(?<![\\w:\\[-])w-${SMALL}(?![\\w./])`);
  return size.test(tag) || (h.test(tag) && w.test(tag));
}

describe("no dots", () => {
  const files = execFileSync("git", ["ls-files", "apps/web"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((f) => existsSync(join(root, f)) && /\.(tsx|ts|css)$/.test(f) && !/\.test\./.test(f));

  it("draws no dots, pings or pulses", () => {
    const problems: string[] = [];
    for (const f of files) {
      const source = readFileSync(join(root, f), "utf8");
      if (f.endsWith(".tsx")) for (const t of tags(source)) if (isDotTag(t)) problems.push(`${f}: ${t.slice(0, 80)}`);
      for (const [i, line] of source.split("\n").entries()) {
        if (PULSE.test(line) || NAMED.test(line)) problems.push(`${f}:${i + 1}: ${line.trim().slice(0, 80)}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("recognises a dot", () => {
    expect(isDotTag('<span className="size-2 rounded-full bg-success" />')).toBe(true);
    expect(isDotTag('<div className="h-1.5 w-1.5 rounded-full" />')).toBe(true);
    expect(isDotTag('<div className="h-1.5 w-full overflow-hidden rounded-full" />')).toBe(false);
    expect(isDotTag('<span className="size-8 rounded-full" />')).toBe(false);
  });
});
