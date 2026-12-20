import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const failures = [];

const fail = (message) => {
  failures.push(message);
};

const requireMatch = (name, text, pattern) => {
  if (!pattern.test(text)) fail(`missing homepage contract: ${name}`);
};

const indexPath = resolve("dist", "index.html");
const cssPath = resolve("src", "styles", "home.css");
const provenancePath = resolve("src", "data", "provenance.json");

if (!existsSync(indexPath)) fail("dist/index.html is missing; run astro build before homepage regression checks");
if (!existsSync(cssPath)) fail("src/styles/home.css is missing");
if (!existsSync(provenancePath)) fail("src/data/provenance.json is missing");

const indexHtml = existsSync(indexPath) ? readFileSync(indexPath, "utf-8") : "";
const css = existsSync(cssPath) ? readFileSync(cssPath, "utf-8") : "";
const compilerVersion = JSON.parse(readFileSync(provenancePath, "utf-8")).token.compilerVersion;
if (!compilerVersion) {
  fail("missing compiler version for the release badge");
} else {
  const activity = JSON.parse(readFileSync(resolve("src", "data", "github-activity.json"), "utf-8"));
  const releaseURL = activity.releases.find(({ tag }) => tag === `v${compilerVersion}`)?.url ?? "/docs/whats-new/";
  const releaseTags = [...indexHtml.matchAll(/<a\b[^>]*class="hero-release-tag"[^>]*>/g)].map((match) => match[0]);
  const releaseTag = releaseTags.find((tag) => tag.includes(`href="${releaseURL}"`));
  if (!releaseTag) {
    fail(`release badge must link to ${releaseURL}`);
  } else {
    if (!releaseTag.includes('target="_blank"')) fail("release badge link must open in a new tab");
    if (!releaseTag.includes('rel="noopener noreferrer"')) fail("release badge link must use noopener noreferrer");
  }
}

requireMatch("hero headline", indexHtml, /<h1 id="hero-title">/);
requireMatch("Cell flow", indexHtml, /class="cell-assembly"/);
requireMatch("playground entry", indexHtml, /href="\/playground\?example=token"/);
requireMatch("documentation entry", indexHtml, /href="\/docs\/"/);
requireMatch("local build", indexHtml, /cargo build --locked -p cellscript --bin cellc/);
requireMatch("mobile layout", css, /@media \(max-width: 820px\)/);
requireMatch("full source copy", indexHtml, /data-i18n-aria-label="landing.copyFile"/);
for (const id of ["token", "nft", "amm", "vesting"]) {
  const tab = indexHtml.match(new RegExp('<button [^>]*id="tab-' + id + '"[^>]*>'))?.[0] ?? "";
  const panel = indexHtml.match(new RegExp('<article [^>]*id="panel-' + id + '"[^>]*>[\\s\\S]*?</article>'))?.[0] ?? "";
  if (!tab.includes('aria-controls="panel-' + id + '"') || !panel.includes('aria-labelledby="tab-' + id + '"')) {
    fail("unpaired example tab and panel for " + id);
  }
  if (!tab.includes('aria-selected="' + (id === "token") + '"') || panel.split(">")[0].includes("hidden") !== (id !== "token")) {
    fail("incorrect initial selection for " + id);
  }
  if (!panel.includes('href="/playground?example=' + id + '"') || !panel.includes("data-copy-text=")) {
    fail("missing source or Playground link for " + id);
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("homepage regression checks ok");
