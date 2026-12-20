import { readdirSync, readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";

// nginx gzip_static negotiates these siblings. A client without gzip always
// gets the original bytes, including the compiler verified by the worker.
const root = resolve(process.argv[2] ?? "dist");
let count = 0;
for (const name of readdirSync(root, { recursive: true })) {
  if (!/\.(html|js|css|json|svg|wasm)$/.test(name)) continue;
  const file = resolve(root, name);
  const { size, mtime } = statSync(file);
  if (size < 1024) continue;
  const output = file + ".gz";
  writeFileSync(output, gzipSync(readFileSync(file), { level: 6 }));
  utimesSync(output, mtime, mtime);
  count++;
}
console.log(`Precompressed ${count} static responses`);
