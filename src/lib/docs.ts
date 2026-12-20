import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Marked, Renderer } from "marked";
import { renderSource } from "./highlight";

type Pair = { en: string; zh: string };
export interface DocsSection {
  id: string;
  title: Pair;
  body: Pair;
  search: string;
}
export interface DocsPage {
  slug: string;
  href: string;
  group: Pair;
  title: Pair;
  lead: Pair;
  sections: DocsSection[];
}

const groups = [
  ["Start here", "从这里开始", ["home", "transfer", "start", "playground", "diagnostics", "examples", "whats-new"]],
  ["Language", "语言", ["language", "resources", "actions", "generics", "standard-library", "invariants", "cookbook"]],
  ["Build and check", "构建与检查", ["packages", "targets", "verification", "artifacts", "editor", "registry", "ls-idl", "mcp"]],
  ["Transactions", "交易", ["protocol-bundle", "recipe", "batches", "transaction-data", "proofs"]],
  ["Markets", "金融协议", ["finance", "positions", "settlement", "market-rules", "recovery"]],
  ["Payments", "支付", ["fiber", "fiber-exchange"]],
  ["Reference", "查阅", ["glossary", "interop"]],
] as const;

const manualRoot = resolve(process.cwd(), "src/manual");
const escapeHtml = (value: string) => value.replace(/&/g, "&amp;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const renderer = new Renderer();
renderer.code = ({ text, lang }) => {
  const cell = /^(cellscript|cell)$/.test(lang ?? "");
  const css = cell ? "docs-code docs-code-cellscript" : "docs-code";
  return '<pre tabindex="0" class="' + css + '" data-language="' + escapeHtml(lang || "text")
    + '"><code>' + (cell ? renderSource(text) : escapeHtml(text)) + '</code></pre>';
};
renderer.table = function (token) {
  return '<div class="manual-table" tabindex="0">' + Renderer.prototype.table.call(this, token) + '</div>';
};
const md = new Marked({ gfm: true, renderer });

function readManual(locale: "en" | "zh", key: string) {
  const path = resolve(manualRoot, locale, key + ".md");
  const [first, ...parts] = readFileSync(path, "utf8").trim().split(/^## /m);
  const [heading, ...lead] = first.trim().split("\n");
  if (!heading.startsWith("# ") || !lead.join("").trim() || parts.length < 2) throw Error("Incomplete guide " + path);
  const sections = parts.map(part => {
    const match = part.match(/^(.+?) \{#([a-z0-9-]+)\}\n+([\s\S]*)$/);
    if (!match || !match[3].trim()) throw Error("Missing heading or body in " + path);
    const [, title, id, source] = match;
    const body = md.parse(source, {async: false});
    return { title, id, body, source };
  });
  if (sections.length !== new Set(sections.map(s => s.id)).size) throw Error("Duplicate section in " + path);
  return {title: heading.slice(2), lead: lead.join(" ").trim(), sections};
}

let cached: DocsPage[] | undefined;
export function getDocsPages(): DocsPage[] {
  if (cached && !import.meta.env.DEV) return cached;
  const pages = groups.flatMap(([name, nameZh, keys]) => keys.map((key): DocsPage => {
    const slug = key === "home" ? "" : key;
    const en = readManual("en", key);
    const zh = readManual("zh", key);
    if (en.sections.length !== zh.sections.length) throw Error("Mismatch in " + key);
    const sections = en.sections.map((a, index) => {
      const b = zh.sections[index];
      if (a.id !== b.id) throw Error("Mismatched anchor " + key + "/" + a.id);
      return { id: a.id, title: {en:a.title, zh:b.title}, body: {en:a.body, zh:b.body},
        search: (a.source + " " + b.source).replace(/\]\([^)]+\)/g, "]").replace(/\s+/g, " ").toLowerCase() };
    });
    return { slug, href: slug ? "/docs/" + slug + "/" : "/docs/",
      title: {en: en.title, zh: zh.title}, group: {en:name, zh:nameZh},
      lead: {en: en.lead, zh: zh.lead}, sections };
  }));
  const expected = pages.map(page => (page.slug || "home") + ".md").sort();
  for (const locale of ["en", "zh"]) {
    const names = readdirSync(resolve(manualRoot, locale)).filter(f => f.endsWith(".md")).sort();
    if (names.join() !== expected.join()) throw Error("Manual contents do not match navigation in " + locale);
  }
  cached = pages;
  return pages;
}

export const getDocsPageBySlug = (slug: string) => getDocsPages().find(page => page.slug === slug);
export function getDocsNeighbors(page: DocsPage, pages = getDocsPages()) {
  const index = pages.findIndex(item => item.slug === page.slug);
  return {previous: pages[index - 1], next: pages[index + 1]};
}
