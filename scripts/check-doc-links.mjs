import assert from "node:assert/strict";
import { channelBalances, poolAfterSwap, poolQuote } from "../src/lib/finance-preview.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const distDocs = resolve("dist", "docs");

const walkHtml = (dir) => {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walkHtml(path);
    return entry.name === "index.html" ? [path] : [];
  });
};

const htmlFiles = existsSync(distDocs) ? walkHtml(distDocs) : [];
const failures = [];
const search = JSON.parse(readFileSync(join(distDocs, "search.json"), "utf8"));
if (!htmlFiles.length || htmlFiles.length !== search.length) failures.push("Guide count differs from search index");
for (const {href, sections} of search) {
  const key = href.split("/")[2] || "home";
  const html = readFileSync(resolve("dist", href.slice(1), "index.html"), "utf8");
  const [en, zh] = ["en", "zh"].map(lang => readFileSync(resolve("src/manual", lang, key + ".md"), "utf8"));
  const snippets = source => source.match(/^(?:~~~|\x60{3})\w+\n[\s\S]*?^(?:~~~|\x60{3})$/gm) ?? [];
  if (JSON.stringify(snippets(en)) !== JSON.stringify(snippets(zh))) failures.push(key + ": examples differ");
  if (!en.startsWith("# ") || !/^# .*\p{Script=Han}/u.test(zh)) failures.push(key + ": missing translation");
  for (const {id, title, search: body} of sections) {
    if (!title.en || !title.zh || !body || !html.includes('id="' + id + '"')) failures.push(href + "#" + id);
  }
}

assert.equal(poolQuote(1, 30), 995);
assert.equal(poolQuote(10, 30), 9775);
assert.equal(poolQuote(20, 30), 19175);
const first = poolAfterSwap(10);
const effective = 10 * (10000 - 30);
const second = Math.floor(first.tokens * effective / (first.ckb * 10000 + effective));
assert.equal(second, 9399);
assert.equal(9700 - second, 301);
assert.equal(first.received + second, 19174);
assert.deepEqual(poolAfterSwap(10), { received: 9775, ckb: 510, tokens: 490225 });
for (let input = 1; input <= 250; input++) {
  const swap = poolAfterSwap(input);
  assert.equal(swap.received + swap.tokens, 500000);
  assert.equal(swap.ckb - input, 500);
}
for (let input = 2; input <= 250; input++) {
  assert.ok(poolQuote(input, 30) > poolQuote(input - 1, 30));
}
for (let i = 0; i <= 12; i++) {
  const balances = channelBalances(i);
  assert.equal(balances.traderTokens + balances.makerTokens, 25000000000);
  assert.equal(balances.traderCkb + balances.makerCkb, 19900);
}
assert.equal(channelBalances(11).makerTokens, 4173555220);
assert.equal(channelBalances(0).makerTokens - channelBalances(12).makerTokens, 11950761204);
assert.deepEqual(channelBalances(12), {
  traderCkb: 19560, makerCkb: 340, traderTokens: 21822341547, makerTokens: 3177658453,
});
assert.throws(() => channelBalances(13), RangeError);
assert.throws(() => poolQuote(0, 30), RangeError);

const topics = {
  defi: [9,28,29,47,48,49,...Array.from({length:28},(_,i) => i + 52)],
  fiber: [
    "ordinary_fungible", "fixed_supply", "governed_supply_cap", "reserve_compliance", "wrapped_bridge",
    "multi_asset", "type_id_upgradeable", "check", "enable", "configure", "materialize-config", "doctor",
    "accept", "fund", "direct", "route", "balance", "rfq", "invoices", "cancel", "inventory", "cooperative",
    "force", "rebalance",
  ],
};
const examples = [process.env.CELLSCRIPT_REPO_ROOT, "..", "."]
  .filter(Boolean).map(root => resolve(root, "examples")).find(existsSync);
assert.ok(examples, "Cannot locate CellScript contract examples");
const contractFiles = new Set();
function checkContractLinks(page, html) {
  const paragraphs = new Map();
  for (const [, id, body] of html.matchAll(/<(?:details|p) id="(topic-[^"]+|caption-\d+)"[^>]*>([\s\S]*?)<\/p>/g)) {
    const paragraph = body.split("</summary>").at(-1);
    const sources = ["en", "zh"].map(lang => {
      const copy = paragraph.split(`<span lang="${lang}"`)[1]?.split("</span>")[0] ?? "";
      return [...copy.matchAll(/<a href="([^"]+)" class="contract-link"[^>]*>([^<]+)<\/a>/g)]
        .map(([, href]) => href);
    });
    assert.deepEqual(sources[0], sources[1], `${page} ${id} contract links differ by language`);
    const files = sources[0].map(href => {
      const match = href.match(/^https:\/\/github\.com\/CellScript-Labs\/CellScript\/blob\/[0-9a-f]{40}\/examples\/(finance\/[a-z-]+\/src\/main\.cell|fiber\/[a-z_]+\.cell)$/);
      assert.ok(match && existsSync(resolve(examples, match[1])), `Missing contract source at ${href}`);
      contractFiles.add(match[1]);
      return match[1];
    });
    paragraphs.set(id, files);
  }
  for (const [i, name] of ["order", "pool", "settlement"].entries()) {
    const expected = page === "defi" ? `finance/${name}/src/main.cell` : "fiber/ordinary_fungible.cell";
    assert.deepEqual(paragraphs.get("caption-" + i), [expected], `${page} caption ${i}`);
  }
  if (page === "fiber") {
    for (const [, asset] of html.matchAll(/data-asset="topic-([^"]+)"/g)) {
      assert.deepEqual(paragraphs.get("topic-" + asset), [`fiber/${asset}.cell`], asset);
    }
  } else {
    for (const [topic, name] of [[54, "pool"], [52, "lp"], [56, "order"], [57, "settlement"], [78, "route"], [67, "claims"]]) {
      assert.ok(paragraphs.get("topic-" + topic)?.includes(`finance/${name}/src/main.cell`), name);
    }
  }
}
for (const [name, ids] of Object.entries(topics)) {
  const file = resolve("dist", name, "index.html");
  htmlFiles.push(file);
  const html = readFileSync(file, "utf8");
  checkContractLinks(name, html);
  const actual = [...html.matchAll(/id="topic-([^"]+)"/g)].map(m => m[1]);
  for (const id of ids) {
    if (actual.filter(key => key === String(id)).length !== 1) failures.push(name + ": missing or duplicate topic " + id);
  }
  for (const [, image] of html.matchAll(/src="(\/stories\/[^"?]+\.webp)(?:\?[^"]*)?"/g)) {
    if (!existsSync(resolve("dist", image.slice(1)))) failures.push("Missing illustration " + image);
  }
}


for (const file of htmlFiles) {
  const html = readFileSync(file, "utf-8");
  const hrefs = [...html.matchAll(/\shref="([^"]+)"/g)].map((match) => match[1]);

  for (const href of hrefs) {
    if (!/^\/(docs|defi|fiber|playground|registry)\//.test(href) && !href.startsWith("#")) continue;
    const [pathWithQuery, hashPart] = href.split("#");
    const pathPart = pathWithQuery.split("?")[0];
    const relativePath = pathPart.replace(/^\//, "");
    const target = !pathPart ? file : pathPart.endsWith("/") || pathPart === "/registry/LS-IDL"
      ? resolve("dist", relativePath, "index.html")
      : resolve("dist", relativePath);
    if (!existsSync(target)) {
      failures.push(`${file}: missing docs target ${href}`);
      continue;
    }
    if (hashPart) {
      const targetHtml = readFileSync(target, "utf-8");
      const targetIds = new Set([...targetHtml.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
      if (!targetIds.has(hashPart)) failures.push(`${file}: missing anchor ${href}`);
    }
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`guide links and scenarios ok (${search.length} guides, ${topics.defi.length} DeFi and ${topics.fiber.length} Fiber topics, ${contractFiles.size} contracts)`);
