import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Public files keep stable names, but nginx caches them for a week.
// Give a new render its own URL while keeping unchanged layers cached.
const revisions = new Map<string, string>();

export function artwork(file: string): string {
  return versioned(file, file);
}

export function compactLogo(theme: "light" | "dark"): string {
  return versioned(`brand/${theme}.png`, `cellscript-logo-${theme}.png`);
}

function versioned(path: string, source: string): string {
  return `${import.meta.env.BASE_URL}${path}?v=${revision(source)}`;
}

export function revision(source: string): string {
  let hash = revisions.get(source);
  if (!hash) {
    const data = readFileSync(resolve("public", source));
    hash = createHash("sha256").update(data).digest("hex").slice(0, 12);
    revisions.set(source, hash);
  }
  return hash;
}
