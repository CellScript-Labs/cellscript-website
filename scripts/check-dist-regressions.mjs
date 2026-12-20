import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, resolve } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import sharp from "sharp";

const failures = [];

const read = (path) => readFileSync(path, "utf-8");

const fail = (message) => {
  failures.push(message);
};

const expectFile = (path) => {
  if (!existsSync(path)) fail(`missing file: ${path}`);
};

const expectDir = (path) => {
  if (!existsSync(path)) fail(`missing directory: ${path}`);
};

const expectContains = (name, value, needle) => {
  if (!value.includes(needle)) fail(`${name}: missing ${needle}`);
};

const expectAnyContains = (name, value, needles) => {
  if (!needles.some((needle) => value.includes(needle))) {
    fail(`${name}: missing one of ${needles.join(", ")}`);
  }
};

const expectNotContains = (name, value, needle) => {
  if (value.includes(needle)) fail(`${name}: unexpected ${needle}`);
};

const countContains = (value, needle) => value.split(needle).length - 1;

const root = resolve(".");
const dist = resolve(root, "dist");
const distIndex = resolve(dist, "index.html");
const dist404 = resolve(dist, "404.html");
const distDocsIndex = resolve(dist, "docs", "index.html");
const distPlaygroundIndex = resolve(dist, "playground", "index.html");
const distRegistryIndex = resolve(dist, "registry", "index.html");
const distRegistrySubmitIndex = resolve(dist, "registry", "submit", "index.html");
const distRegistryApiIndex = resolve(dist, "registry", "api", "index.html");
const distRegistryInterfaceIndex = resolve(dist, "registry", "LS-IDL", "index.html");
const distRegistryManageIndex = resolve(dist, "registry", "manage", "index.html");
const distPlaygroundWorker = resolve(dist, "playground-worker.js");
const distWasm = resolve(dist, "wasm", "cellscript_wasm_bg.wasm");
const docsSource = resolve(root, "src", "lib", "docs.ts");
const registrySubmitSource = resolve(root, "src", "pages", "registry", "submit.astro");
const registryBrowseSource = resolve(root, "src", "pages", "registry.astro");
const registryLayoutSource = resolve(root, "src", "layouts", "RegistryLayout.astro");
const registryPackageDetailSource = resolve(root, "src", "components", "RegistryPackageDetail.astro");
const siteHeaderSource = resolve(root, "src", "components", "SiteHeader.astro");
const compilerVersion = JSON.parse(read(resolve(root, "src", "data", "provenance.json"))).token.compilerVersion;
if (!compilerVersion) throw new Error("missing compiler version for the release badge");
const expectedReleaseTag = `v${compilerVersion}`;
const releases = JSON.parse(read(resolve(root, "src", "data", "github-activity.json"))).releases;
const published = releases.some(({ tag }) => tag === expectedReleaseTag);
const compilerArtifact = JSON.parse(read(resolve(root, "src", "data", "compiler-artifact.json")));
if (compilerArtifact.schema !== "cellscript-browser-compiler-v1" || !/^[0-9a-f]{64}$/.test(compilerArtifact.sha256)) {
  throw new Error("invalid current browser compiler artifact identity");
}
const expectedWasmSha256 = compilerArtifact.sha256;

const logoUrl = theme => artworkUrl(`cellscript-logo-${theme}.png`).replace("cellscript-logo-", "brand/");

const artworkUrl = file => {
  const path = resolve(dist, file);
  expectFile(path);
  if (!existsSync(path)) return "/" + file;
  return "/" + file + "?v=" + createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);
};

const checkLayers = (name, html, folder) => {
  const layers = [...html.matchAll(/<img [^>]*src="([^"]+)"/g)]
    .map(match => match[1]).filter(url => url.startsWith("/" + folder + "/"));
  for (const url of new Set(layers)) {
    const file = url.slice(1).split("?")[0];
    if (artworkUrl(file) !== url) fail(name + " has a stale image URL for " + file);
  }
  return layers.length;
};

expectFile(distIndex);
expectFile(dist404);
expectFile(distDocsIndex);
expectFile(distPlaygroundIndex);
for (const [route, artwork] of [["defi", "pool"], ["fiber", "fiber"]]) {
  const page = resolve(dist, route, "index.html");
  expectFile(page);
  if (!existsSync(page)) continue;
  const content = read(page);
  const html = content.match(/<cell-story\b[\s\S]*?<\/cell-story>/)?.[0] ?? "";
  expectContains(route, html, 'data-story="' + route + '"');
  expectContains(route, html, "data-play");
  for (const step of [0, 1, 2]) {
    expectContains(route, html, 'data-chapter="' + step + '"');
    expectContains(route, html, 'id="caption-' + step + '"');
    expectContains(route, html, 'aria-describedby="caption-' + step + '"');
  }
  if (route === "defi") {
    for (const [step, [a, b]] of [[100, 234], [50, 249], [100, 249]].entries()) {
      const pair = html.split('data-check="' + step + '"')[1]?.split("</div>")[0] ?? "";
      expectContains("trade step " + step, pair, a + " A");
      expectContains("trade step " + step, pair, b + " B");
    }
    if (countContains(content, " data-reserve>") !== 2) fail("swap must show both reserves");
  } else {
    expectContains(route, html, "FiberToken");
    const balances = [...html.matchAll(/data-balance="(\d)">(\d+)<\/span>/g)]
      .map(([, step, amount]) => step + "=" + amount);
    if (balances.join(",") !== "0=8,1=7,2=6,3=5,0=5,1=6,2=7,3=8") {
      fail("the three payments must move one token each and conserve all 13 tokens");
    }
    const assets = [...content.matchAll(/data-asset="([^"]+)"/g)].map(match => match[1]);
    if (new Set(assets).size !== 7) fail("expected seven distinct Fiber asset examples");
    for (const asset of assets) expectContains("asset model", content, 'id="' + asset + '"');
  }
  expectContains(route, html, artworkUrl("stories/" + artwork + ".webp"));
  if (!checkLayers(route, html, "stories")) fail(route + " has no illustration");
}
expectFile(distRegistryIndex);
expectFile(distRegistrySubmitIndex);
expectFile(distRegistryApiIndex);
expectFile(distRegistryInterfaceIndex);
expectFile(distRegistryManageIndex);
expectFile(distPlaygroundWorker);
expectFile(distWasm);
expectFile(docsSource);
expectFile(registrySubmitSource);
expectFile(registryBrowseSource);
expectFile(registryLayoutSource);
expectFile(registryPackageDetailSource);
expectFile(siteHeaderSource);

const indexHtml = existsSync(distIndex) ? read(distIndex) : "";
const notFoundHtml = existsSync(dist404) ? read(dist404) : "";
const docsHtml = existsSync(distDocsIndex) ? read(distDocsIndex) : "";
const playgroundHtml = existsSync(distPlaygroundIndex) ? read(distPlaygroundIndex) : "";
const registryHtml = existsSync(distRegistryIndex) ? read(distRegistryIndex) : "";
const registrySubmitHtml = existsSync(distRegistrySubmitIndex) ? read(distRegistrySubmitIndex) : "";
const registryApiHtml = existsSync(distRegistryApiIndex) ? read(distRegistryApiIndex) : "";
const registryInterfaceHtml = existsSync(distRegistryInterfaceIndex) ? read(distRegistryInterfaceIndex) : "";
const registryManageHtml = existsSync(distRegistryManageIndex) ? read(distRegistryManageIndex) : "";
const playgroundWorker = existsSync(distPlaygroundWorker) ? read(distPlaygroundWorker) : "";
const registrySubmitSourceText = existsSync(registrySubmitSource) ? read(registrySubmitSource) : "";
const registryBrowseSourceText = existsSync(registryBrowseSource) ? read(registryBrowseSource) : "";
const registryLayoutSourceText = existsSync(registryLayoutSource) ? read(registryLayoutSource) : "";
const registryPackageDetailSourceText = existsSync(registryPackageDetailSource) ? read(registryPackageDetailSource) : "";
const siteHeaderSourceText = existsSync(siteHeaderSource) ? read(siteHeaderSource) : "";

const cssDir = resolve(dist, "_astro");
const cssText = existsSync(cssDir)
  ? readdirSync(cssDir)
      .filter((file) => file.endsWith(".css"))
      .map((file) => read(resolve(cssDir, file)))
      .join("\n")
  : "";
const jsText = existsSync(cssDir)
  ? readdirSync(cssDir)
      .filter((file) => file.endsWith(".js"))
      .map((file) => read(resolve(cssDir, file)))
      .join("\n")
  : "";

if (!cssText) fail("dist/_astro: no generated CSS found");
if (!jsText) fail("dist/_astro: no generated JavaScript found");

if (countContains(indexHtml, artworkUrl("cells.webp")) < 2) fail("the preload and cover must use the same render");
expectContains("home", indexHtml, 'href="/registry"');
expectContains("home", indexHtml, 'data-i18n="nav.registryBrowse"');
expectContains("home", indexHtml, '<a class="hero-release-tag"');
expectContains("home", indexHtml, published
  ? `href="https://github.com/CellScript-Labs/CellScript/releases/tag/${expectedReleaseTag}"`
  : 'href="/docs/whats-new/"');
expectContains("home", indexHtml, `href="https://github.com/CellScript-Labs/CellScript/tree/${published ? expectedReleaseTag : "0.40"}"`);
expectContains("home", indexHtml, `<strong>${expectedReleaseTag}</strong>`);
expectNotContains("home", indexHtml, '<div class="hero-release-tag"');
expectNotContains("home", indexHtml, "v0.20.0");
expectNotContains("404", notFoundHtml, "window.location.replace(");
if (existsSync(resolve(dist, "learn"))) fail("Unexpected redirect at /learn/");
expectContains("404", notFoundHtml, 'href="/docs/"');

for (const [name, html] of [
  ["home", indexHtml],
  ["404", notFoundHtml],
  ["docs", docsHtml],
  ["playground", playgroundHtml],
  ["registry", registryHtml],
  ["registry submit", registrySubmitHtml],
  ["registry interface", registryInterfaceHtml],
]) {
  expectContains(name, html, `<link rel="apple-touch-icon" href="${artworkUrl("cellscript-logo-light.png")}"`);
  expectContains(name, html, '<link rel="manifest" href="/site.webmanifest"');
  expectFile(resolve(dist, "site.webmanifest"));
  expectFile(resolve(dist, "cellscript-logo.png"));
  for (const theme of ["light", "dark"]) {
    const asset = `cellscript-logo-${theme}.png`;
    expectContains(name, html, `class="brand-logo brand-logo-${theme}-theme" src="${logoUrl(theme)}"`);
    expectFile(resolve(dist, asset));
    expectFile(resolve(dist, "brand", theme + ".png"));
  }
  expectContains(name, html, 'data-theme="light"');
  expectContains(name, html, "data-astro-rerun");
  expectContains(name, html, "cellscript-theme");
}

const manifestPath = resolve(dist, "site.webmanifest");
if (existsSync(manifestPath)) {
  const manifest = JSON.parse(read(manifestPath));
  if (manifest.name !== "CellScript" || manifest.short_name !== "CellScript") {
    fail("site manifest: expected CellScript name");
  }
  if (!manifest.icons.some((icon) => icon.src === "cellscript-logo.png" && icon.sizes === "512x512")) {
    fail("site manifest: missing original CellScript icon");
  }
  for (const icon of manifest.icons) expectFile(resolve(dist, icon.src));
}

expectFile(resolve(dist, "registry-art/package.webp"));
for (const [name, html, eyebrow, heading, description] of [
  ["registry", registryHtml, "Discover", "CKB artifact registry", "Explore packages, deployed scripts, reproducible builds and templates. See how each release was verified."],
  ["registry submit", registrySubmitHtml, "Publish", "Publish an artifact", "Start with cellc. Approve one permission in your CKB wallet and the CLI will finish publishing."],
  ["registry interface", registryInterfaceHtml, "Lock Script interface", "Look up LS-IDL", "Use a deployed script’s CKB code hash to retrieve and verify its original interface bytes."],
  ["registry api", registryApiHtml, "Developer API", "Registry API", "Read artifacts, releases, deployments and LS-IDL without a wallet. Only writes need scoped authorisation."],
]) {
  expectContains(name, html, `>${eyebrow}</span>`);
  expectContains(name, html, `>${heading}</h1>`);
  expectContains(name, html, description);
  expectContains(name, html, "data-registry-hero");
  expectContains(name, html, "registry-art");
  expectContains(name, html, artworkUrl("registry-art/package.webp"));
  if (checkLayers(name, html, "registry-art") < 2) fail(name + ": missing artwork layers");
  expectContains(name, html, "registry-network-card");
  expectContains(name, html, "Registry records on the main network");
  expectNotContains(name, html, 'data-astro-transition-persist="registry-header"');
  expectContains(name, html, 'data-astro-transition-persist="registry-environment"');
  expectContains(name, html, 'data-astro-transition-persist="registry-tabs"');
  expectContains(name, html, 'data-i18n-aria-label="nav.registryBrowse"');
}

expectContains("registry interface", registryInterfaceHtml, 'data-registry-title-key="registry.nav.interface"');
expectContains("registry interface", registryInterfaceHtml, 'data-i18n="registry.nav.interface">LS-IDL');
expectNotContains("registry interface", registryInterfaceHtml, "registry-tool-back");
const interfaceTab = registryInterfaceHtml.match(/<a[^>]*href="\/registry\/LS-IDL"[^>]*>/)?.[0] ?? "";
if (!interfaceTab.includes('class="active"') || !interfaceTab.includes('aria-current="page"')) {
  fail("registry interface: LS-IDL tab must be the only active route affordance");
}

expectContains("registry", registryHtml, 'data-registry-title-key="registry.nav.browse"');
expectContains("registry submit", registrySubmitHtml, 'data-registry-title-key="registry.nav.submit"');
expectContains("registry api", registryApiHtml, 'data-registry-title-key="registry.nav.api"');
expectNotContains("registry submit", registrySubmitHtml, 'id="registry-publish-entry-title"');
expectNotContains("registry api", registryApiHtml, 'id="registry-api-title"');
expectContains("registry api", registryApiHtml, 'class="registry-api-group-heading"');
const registryStylesheets = (html) => [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)]
  .map((match) => match[1])
  .sort();
const registryStyleSignature = JSON.stringify(registryStylesheets(registryHtml));
if (registryStyleSignature !== JSON.stringify(registryStylesheets(registrySubmitHtml))) {
  fail("registry submit: stylesheet set differs from Registry");
}
if (registryStyleSignature !== JSON.stringify(registryStylesheets(registryApiHtml))) {
  fail("registry API: stylesheet set differs from Registry");
}
if (registryStyleSignature !== JSON.stringify(registryStylesheets(registryInterfaceHtml))) {
  fail("registry interface: stylesheet set differs from Registry");
}

for (const action of ["connect", "sign", "submit", "claim"]) {
  const actionButton = registrySubmitHtml.match(new RegExp(`<button[^>]*data-capability-action="${action}"[^>]*>`))?.[0] ?? "";
  if (!actionButton) fail(`registry submit: missing ${action} capability action`);
  else if (!/\shidden(?:\s|=|>)/.test(actionButton)) fail(`registry submit: ${action} action must be progressive`);
}
expectNotContains("registry submit", registrySubmitHtml, "data-capability-primary");
expectNotContains("registry submit", registrySubmitHtml, "data-capability-network");
expectNotContains("registry submit", registrySubmitHtml, "data-submit-workspace");
for (const [name, html] of [
  ["registry submit", registrySubmitHtml],
  ["registry manage", registryManageHtml],
]) {
  const patterns = [...html.matchAll(/\spattern="([^"]*)"/g)].map((match) => match[1]);
  if (patterns.some((pattern) => pattern.includes("[a-z0-9_-]"))) {
    fail(`${name}: HTML pattern contains an unescaped Unicode-v hyphen`);
  }
}
expectContains("registry submit", registrySubmitHtml, "data-submit-form novalidate");
expectContains("registry submit", registrySubmitHtml, "data-publish-entry");
expectContains("registry submit", registrySubmitHtml, "cellc publish --authorise");
expectContains("registry submit", registrySubmitHtml, "data-open-manual-publish");
expectContains("registry submit", registrySubmitHtml, "data-manual-publish hidden");
expectContains("registry submit", registrySubmitHtml, 'data-authorisation-session data-state="loading" hidden');
expectContains("registry submit", registrySubmitHtml, 'data-session-stage="local" data-state="complete"');
expectContains("registry submit", registrySubmitHtml, "data-session-retry");
if (registrySubmitHtml.indexOf("data-publish-entry") > registrySubmitHtml.indexOf("data-submit-form")) {
  fail("registry submit: the session-first entry must precede the advanced manual form");
}
expectContains("registry submit", registrySubmitHtml, 'data-authorisation-mode="new"');
expectContains("registry submit", registrySubmitHtml, 'data-authorisation-mode="existing"');
expectContains("registry submit", registrySubmitHtml, "data-submit-create-capability");
expectContains("registry submit", registrySubmitHtml, "data-existing-capability-check");
expectContains("registry submit", registrySubmitHtml, "entering a key ID alone never unlocks anything.");
expectContains("registry submit bundle", jsText, "/v1/capabilities/");
expectContains("registry submit bundle", jsText, "/check?");
expectContains("registry submit bundle", jsText, "--capability-key-id");
expectContains("registry submit", registrySubmitHtml, "This cellc session can continue only through CKB connectors detected in this browser.");
expectContains("registry submit source", registrySubmitSourceText, "if (!authorisationSessionMode && directory.length)");
expectContains("registry submit source", registrySubmitSourceText, "await completeAuthorisationSession();");
expectContains("registry submit source", registrySubmitSourceText, "? !authorisationSessionMode && newMode && signatureReady");
expectContains("registry submit source", registrySubmitSourceText, "readAuthorisationSession(window.location.href, sessionStorage)");
expectContains("registry submit source", registrySubmitSourceText, "clearAuthorisationSession(sessionStorage, authorisationSessionId)");
expectContains("registry submit source", registrySubmitSourceText, "clearStoredAuthorisationSession();");
expectContains("registry submit source", registrySubmitSourceText, "const setupSubmitPage = () =>");
expectContains("registry submit source", registrySubmitSourceText, 'document.addEventListener("astro:page-load", setupSubmitPage)');
expectContains("registry submit source", registrySubmitSourceText, "registrySubmitDraftFieldNames");
expectContains("registry submit source", registrySubmitSourceText, "response = await attempt(6_500)");
expectContains("registry submit source", registrySubmitSourceText, "response = await attempt(4_000)");
expectContains("registry submit source", registrySubmitSourceText, "clearSignature(true)");
expectContains("registry submit source", registrySubmitSourceText, "Preserve an unchanged signed request");
expectContains("registry submit", registrySubmitHtml, "data-workflow-guide");
expectContains("registry source", registryBrowseSourceText, "/v1/artifacts");
expectNotContains("registry", registryHtml, "/v1/packages");
expectContains("registry", registryHtml, 'data-state="loading" data-source="loading"');
expectContains("registry", registryHtml, 'data-registry-skeleton aria-hidden="true" hidden');
expectContains("registry", registryHtml, 'data-registry-empty role="status" aria-live="polite" aria-atomic="true"');
expectContains("registry", registryHtml, "data-registry-empty-submit");
expectContains("registry", registryHtml, 'href="/registry/LS-IDL"');
expectContains("registry", registryHtml, ">Browse</span>");
expectContains("registry", registryHtml, ">LS-IDL</span>");
expectNotContains("registry", registryHtml, "registry-index-strip");
expectNotContains("registry", registryHtml, "registry-cell-blueprint");
expectNotContains("registry", registryHtml, "registry-browse-tools");
expectContains("registry", registryHtml, "data-registry-clear");
expectContains("registry", registryHtml, "data-registry-intent");
expectContains("registry", registryHtml, "data-registry-filter-trigger");
expectContains("registry", registryHtml, "data-registry-filter-menu");
expectContains("registry", registryHtml, "Any use state");
expectContains("registry source", registryBrowseSourceText, "const setViewState");
expectContains("registry source", registryBrowseSourceText, "__cellscriptRegistryBrowseCache");
expectContains("registry source", registryBrowseSourceText, "const SKELETON_DELAY_MS = 250");
expectContains("registry source", registryBrowseSourceText, "const PRIMARY_DEADLINE_MS = 5400");
expectContains("registry source", registryBrowseSourceText, "const RETRY_DEADLINE_MS = 1900");
expectContains("registry source", registryBrowseSourceText, "requestGeneration");
expectContains("registry source", registryBrowseSourceText, "showTerminalFailure");
expectContains("registry source", registryBrowseSourceText, "registryBrowseStateUrl");
expectContains("registry source", registryBrowseSourceText, "matchesIntent");
expectContains("registry source", registryBrowseSourceText, "closeFilterMenus");
expectContains("registry source", registryBrowseSourceText, '["ArrowDown", "ArrowUp", "Home", "End"]');
expectContains("registry source", registryBrowseSourceText, 'document.addEventListener("astro:page-load", setupRegistryBrowse)');
expectContains("registry source", registryBrowseSourceText, 'search.set("availability", "deprecated")');
expectContains("registry layout", registryLayoutSourceText, 'transition:name="registry-header"');
expectContains("registry layout", registryLayoutSourceText, 'document.addEventListener("astro:after-swap", syncRegistryShell)');
expectContains("registry layout", registryLayoutSourceText, 'tabs.dataset.indicatorReady = "true"');
expectContains("registry package detail", registryPackageDetailSourceText, "const setupRegistryPackageDetail = () =>");
expectContains("registry package detail", registryPackageDetailSourceText, 'document.addEventListener("astro:page-load", setupRegistryPackageDetail)');
expectContains("registry package detail", registryPackageDetailSourceText, "renderGuidanceText();\n    load();");
expectContains("registry package detail", registryPackageDetailSourceText, "data-package-guidance");
expectContains("registry package detail", registryPackageDetailSourceText, "data-package-maintainer-action");
expectContains("registry package detail", registryPackageDetailSourceText, "openEvidenceJson");
expectContains("registry manage", registryManageHtml, "data-manage-current-title");
expectContains("registry manage", registryManageHtml, "data-manage-task-menu");
expectContains("registry CSS", cssText, "::view-transition-old(registry-route)");
expectContains("registry CSS", cssText, "::view-transition-new(registry-route)");
expectContains("registry CSS", cssText, "::view-transition-old(registry-header)");
expectContains("registry CSS", cssText, "::view-transition-new(registry-header)");
expectContains("registry CSS", cssText, ".registry-tabs[data-indicator-ready");
expectContains("registry source", registryBrowseSourceText, '"no-results"');
expectContains("registry source", registryBrowseSourceText, '"mirror-empty"');
expectNotContains("registry", registryHtml, "Live production index");

expectContains("site header", siteHeaderSourceText, "@phosphor-icons/core/regular");
expectContains("site header", siteHeaderSourceText, "data-menu-toggle");
expectContains("site header", siteHeaderSourceText, "data-nav-drawer");
expectContains("site header", siteHeaderSourceText, 'role="dialog"');
expectContains("site header", siteHeaderSourceText, "closeDrawer({ restoreFocus: true })");
expectContains("site header", siteHeaderSourceText, "event.key === \"Escape\"");
expectContains("site header", siteHeaderSourceText, "data-theme-current");
expectContains("site header", siteHeaderSourceText, 'class="nav-tooltip"');
expectContains("site header", siteHeaderSourceText, 'class="language-short"');
expectContains("site header styles", cssText, ".nav-source:hover .nav-tooltip");
expectContains("site header styles", cssText, ".nav-source:focus-visible .nav-tooltip");
expectAnyContains("site header styles", cssText, [
  "@media(min-width:841px)and (max-width:960px)",
  "@media (width>=841px) and (width<=960px)",
]);
expectNotContains("site header", siteHeaderSourceText, "theme-toggle-track");

for (const wallet of [
  "Neuron",
  "JoyID",
  "imToken",
  "CKBull",
  "SafePal",
  "Ledger",
  "imKey",
  "OneKey",
  "UTXO Global",
  "Rei Wallet",
  "Gate",
  "QuantumPurse",
]) {
  expectContains("registry wallet bundle", jsText, wallet);
}
expectContains("registry wallet bundle", jsText, "errorExternalSignature");
expectContains("registry wallet bundle", jsText, "wallet-signature.json");
expectContains("registry wallet bundle", jsText, "/wallets/");

for (const icon of [
  "neuron.svg",
  "joyid.svg",
  "imtoken.svg",
  "ckbull.svg",
  "safepal.svg",
  "ledger.svg",
  "imkey.svg",
  "onekey.svg",
  "utxoglobal.svg",
  "reiwallet.svg",
  "gate.svg",
  "quantumpurse.svg",
]) {
  expectFile(resolve(dist, "wallets", icon));
  const id = icon.replace(".svg", "");
  expectAnyContains("registry wallet bundle", jsText, [`\"${id}\"`, `'${id}'`, `\`${id}\``]);
}

for (const stage of ["wallet", "scope", "authorise"]) {
  expectContains("registry submit", registrySubmitHtml, `data-workflow-stage="${stage}"`);
}
for (const retiredStage of ["payload", "signature", "capability", "namespace"]) {
  expectNotContains("registry submit", registrySubmitHtml, `data-workflow-stage="${retiredStage}"`);
}
expectContains("registry submit", registrySubmitHtml, 'form="registry-submit-form"');
expectContains("registry submit", registrySubmitHtml, 'data-publish-step data-state="locked" aria-labelledby="registry-publish-heading" hidden');

expectContains("playground bundle", jsText, 'cellscript_version = ">=0.40.0-alpha.1"');
expectContains("playground bundle", jsText, 'edition = "2027"');
expectNotContains("playground bundle", jsText, 'cellscript_version = "0.20.0-rc.1"');
expectContains("playground worker", playgroundWorker, 'new URL(self.location.href).searchParams.get("v")');
expectContains("playground worker", playgroundWorker, "compiler_asset_identity_required");
expectNotContains("playground worker", playgroundWorker, "fallbackRaw");
expectContains("playground", playgroundHtml, "data-pg-studio");
expectContains("playground", playgroundHtml, "data-focus-toggle");
expectContains("playground", playgroundHtml, "cellscript-playground-focus-mode");
expectContains("playground focus bundle", jsText, "cellscript-playground-focus-mode");
expectContains("playground", playgroundHtml, 'data-output-panel="flow"');
expectContains("playground", playgroundHtml, "data-inspector");
expectContains("playground", playgroundHtml, "data-output-stale");
expectContains("playground", playgroundHtml, "data-guide");
expectNotContains("playground", playgroundHtml, "data-example-sources");
expectContains("playground session bundle", jsText, "cellscript-playground-session-v1");
expectContains("playground guide bundle", jsText, "cellscript-playground-guide-v1");
expectContains("playground worker recovery bundle", jsText, "retryCompiler");
expectContains("playground worker", playgroundWorker, "COMPILER_LOAD_TIMEOUT_MS = 12_000");
expectContains("playground worker", playgroundWorker, 'type: "compiler-error"');
expectContains("playground worker", playgroundWorker, 'cache: "force-cache"');
expectContains("playground worker recovery bundle", jsText, "compiler_load_timeout");
expectNotContains("playground", playgroundHtml.toLowerCase(), "command palette");

const standaloneReport = "porting/report/index.html";
const portingRedirects = new Map([
  ["translation/index.html", "/porting/"],
  ["translation/report/index.html", "/porting/report/"],
]);
// Site pages use the shared icon and one dictionary. The downloadable
// report is self-contained and already contains both languages.
for (const file of readdirSync(dist, { recursive: true }).filter(name => name.endsWith(".html"))) {
  const html = read(resolve(dist, file));
  if (portingRedirects.has(file)) {
    expectContains(file, html, 'http-equiv="refresh"');
    expectContains(file, html, `url=${portingRedirects.get(file)}`);
  } else if (file !== standaloneReport) {
    expectContains(file, html, `<link rel="icon" type="image/png" sizes="64x64" href="${artworkUrl("favicon.png")}"`);
    if (countContains(html, 'rel="icon"') !== 1) fail(`${file}: ambiguous tab icon selection`);
    const assignments = countContains(html, "window.__CELLSCRIPT_I18N__ =");
    if (assignments !== 1) fail(`${file}: expected one i18n payload, found ${assignments}`);
  }
  const budget = file.startsWith("registry/") ? 50_000 : file.startsWith("playground/") ? 40_000 : 30_000;
  // The downloadable report embeds the measurements so it also works offline.
  // Preserve the page budget independently of this optional appendix.
  const appendix = file === standaloneReport ? html.indexOf('<div id="costs">') : -1;
  if (appendix >= 0 && gzipSync(html.slice(appendix)).byteLength > 256 * 1024) {
    fail("translation report: offline cost appendix exceeds 256 KiB gzip");
  }
  const size = gzipSync(appendix < 0 ? html : html.slice(0, appendix)).byteLength;
  if (size > budget) fail(`${file}: compressed HTML ${size} bytes exceeds ${budget} bytes`);
}
const tabIcon = readFileSync(resolve(dist, "favicon.png"));
if (!readFileSync(resolve(dist, "favicon.ico")).subarray(22).equals(tabIcon)) {
  fail("the ICO fallback must use the same icon as the tab");
}
for (const background of ["white", "#232323"]) {
  const pixels = await sharp(tabIcon).flatten({ background }).resize(16, 16)
    .greyscale().raw().toBuffer();
  // Check the glyph and inset, without letting the outer frame pass the test.
  const center = pixels.filter((_, i) => i % 16 >= 3 && i % 16 < 13 && i >= 80 && i < 176);
  if (Math.min(...center) > 130 || Math.max(...center) < 225) {
    fail(`tab icon loses its central mark at 16px on ${background}`);
  }
}
for (const theme of ["light", "dark"]) {
  const png = readFileSync(resolve(dist, "brand", theme + ".png"));
  if (png.readUInt32BE(16) !== 96 || png.readUInt32BE(20) !== 96 || png.length > 16_384) {
    fail(`${theme} navigation icon must be a 96px thumbnail within 16 KiB`);
  }
}
// The page starts the worker before the editor script loads. Verify the
// actual launch URL, including both the compiler and loader revisions.
const workerHash = createHash("sha256").update(playgroundWorker).digest("hex").slice(0, 12);
expectContains("playground", playgroundHtml, `data-compiler-worker="/playground-worker.js?v=${expectedWasmSha256}&amp;worker=${workerHash}"`);
expectContains("playground worker", playgroundWorker, "actualHash !== COMPILER_ASSET_VERSION");

if (existsSync(distWasm)) {
  const wasmBytes = readFileSync(distWasm);
  const wasmSha256 = createHash("sha256").update(wasmBytes).digest("hex");
  if (wasmSha256 !== expectedWasmSha256) {
    fail(`playground WASM: expected SHA-256 ${expectedWasmSha256}, found ${wasmSha256}`);
  }
  if (wasmBytes.byteLength !== compilerArtifact.raw_bytes) fail("playground WASM: artifact byte count differs from build record");
}

const valueCopyCount = countContains(indexHtml, "value-card-copy");
if (valueCopyCount < 3) fail(`home: expected at least 3 value-card-copy layers, found ${valueCopyCount}`);

const exampleCopyCount = countContains(indexHtml, "landing-example-copy");
if (exampleCopyCount < 4) fail(`home: expected at least 4 landing-example-copy layers, found ${exampleCopyCount}`);

for (const token of [
  "--accent-surface",
  ".hero-release-tag:hover",
  ".value-card-copy",
  ".landing-example-copy",
  "@media (width<=840px)",
  ".nav-drawer-backdrop",
  ".nav-menu-toggle",
  ".registry-skeleton-row",
  ".registry-wallet-dialog-head:has(.registry-wallet-back[hidden])",
  ".registry-shell-bar",
  ".registry-hero",
  ".registry-network-card",
  ".registry-tool-route",
  ".cover h1",
  ".source-preview",
  ".compiler-flow",
  ".docs-sidebar",
]) {
  expectContains("generated CSS", cssText, token);
}

const newDocSlugs = ["actions", "mcp", "recipe", "batches", "fiber", "finance", "protocol-bundle", "proofs"];
const oldDocSlugs = ["tutorial-09-action-model-and-0-13-syntax", "tutorial-13-agentic-loops-and-cellc-mcp", "sources"];

for (const slug of newDocSlugs) {
  expectDir(resolve(dist, "docs", slug));
  expectContains("docs index", docsHtml, `/docs/${slug}/`);
}

for (const slug of oldDocSlugs) {
  if (existsSync(resolve(dist, "docs", slug))) fail(`dist/docs: stale generated slug ${slug}`);
  expectNotContains("docs index", docsHtml, "/docs/" + slug + "/");
  expectNotContains("home", indexHtml, "/docs/" + slug + "/");
}

const orderChecks = [
  ["/docs/resources/", "/docs/actions/", "/docs/standard-library/"],
  ["/docs/mcp/", "/docs/recipe/", "/docs/settlement/", "/docs/fiber/", "/docs/glossary/"],
];

for (const chain of orderChecks) {
  let previous = -1;
  for (const href of chain) {
    const next = docsHtml.indexOf(href);
    if (next === -1) {
      fail(`docs index: missing ordered href ${href}`);
      continue;
    }
    if (previous !== -1 && next <= previous) {
      fail(`docs index: ${href} appears out of order in ${chain.join(" -> ")}`);
      break;
    }
    previous = next;
  }
}

expectFile(resolve(dist, "docs", "search.json"));
const research = read(resolve(dist, "porting", "index.html"));
const report = read(resolve(dist, standaloneReport));
const comparison = JSON.parse(read(resolve(root, "src/data/translation/matrix.json")));
const secondBatch = JSON.parse(read(resolve(root, "src/data/translation/second-batch.json")));
const costs = JSON.parse(read(resolve(root, "src/data/translation/costs.json")));
const previousBuilds = JSON.parse(read(resolve(root, "src/data/translation/history.json")));
const allPanels = Object.values(costs.results).flatMap(r => r.panels);
const executed = kind => allPanels.filter(panel => panel.kind === kind).flatMap(p => p.samples);
if (executed("group").length !== 1655 || executed("group").some(s => s.translatedExit != null)) {
  fail("translation: expected 1,655 matched numeric group exits");
}
if (executed("signed").length !== 96 || executed("signed").some(s => s.exit !== 0)) {
  fail("translation: expected 96 committed transaction pairs");
}
if (executed("weighted").reduce((n, s) => n + s.weight, 0) !== 12893) {
  fail("translation: Session replay weights changed");
}
const historyTotal = key => Object.values(previousBuilds).reduce((n, h) => n + h[key], 0);
if (historyTotal("entries") !== 69 || historyTotal("passed") !== 480 || historyTotal("skipped") !== 348) {
  fail("translation: historical SDK and entry counts must retain their original scope");
}
const spv = costs.results["bitcoin-spv"].panels[0].samples;
if (spv.length !== 66 || spv.filter(s => s.cellscript.bytes - s.rust.bytes === 37).length !== 62 ||
    spv.filter(s => s.cellscript.externalStack != null).length !== 23) {
  fail("translation: distinguish SPV dependencies from actual proof invocations");
}
const extensions = costs.results.spore.panels.find(p => p.kind === "mapping").samples;
if (extensions.length !== 87 || extensions.filter(s => s.translatedExit != null).length !== 16) {
  fail("translation: native Spore mapping must stay separate");
}
const didTx = costs.results["did-contracts"].panels.find(p => p.kind === "tx");
const didRejected = didTx.samples.filter(s => s.exit !== 0);
if (didRejected.length !== 401 || didRejected.some(s => s.rust.tx != null || s.cellscript.tx != null)) {
  fail("translation: DID rejections have no reported whole-transaction cycles");
}
expectContains("translation", research, 'href="/porting/report/"');
expectContains("translation", research, 'rel="canonical" href="https://cellscript.dev/porting/"');
expectContains("translation", research, 'download="CellScript-Porting-Programme.html"');
expectContains("translation", research, '<title data-i18n-meta="translation.title">The CellScript Porting Programme</title>');
expectContains("translation", research, '<span lang="en">The CellScript<br> <em>Porting Programme</em></span>');
expectContains("translation report", report, "<title>The CellScript Porting Programme</title>");
expectContains("translation report", report, "<h1>The CellScript Porting Programme</h1>");
expectContains("home", indexHtml, 'data-i18n="nav.translation">Porting</span>');
expectContains("translation", research, 'id="comparison"');
expectNotContains("translation", research, "Migration report");
expectNotContains("translation", research, "迁移报告");
const allComparisons = [...comparison, ...secondBatch];
const pairedCases = allComparisons.reduce((sum, row) => sum + row.cases, 0) - 4 - 6;
const formattedCases = pairedCases.toLocaleString("en-US");
expectContains("translation", research, `<dd>${formattedCases}</dd>`);
expectContains("translation report", report, `${formattedCases} paired cases`);
expectContains("translation report", report, `${formattedCases} 组对照用例`);
expectContains("translation report", report, `${allComparisons.length} contract comparisons`);
expectContains("translation report", report, `${allComparisons.length} 项合约对比`);
if (pairedCases !== 1645 || allComparisons.length !== 64) fail("translation: unexpected matrix coverage");
expectContains("translation", research, "<dd>96</dd>");
expectNotContains("translation", research, 'id="cost-samples"');
for (const value of [costs.compiler, 'id="costs"', 'id="history"', 'id="cost-samples"',
  "250,804,287", "236,433", "85,151", "10,398,172", "1.231×", "49,221,792", "39,655,177",
  "24,954", "1,866,608", "11,912,200,000,000", "357,943,110", "113,231,966", "273,902", "3,079", "58,168,566", "n.m. 未测"]) {
  expectContains("translation report", report, value);
}
const repositories = Map.groupBy(allComparisons, row => new URL(row.evidence).pathname.split("/")[2]);
if (repositories.size !== 20) {
  fail("translation: expected 20 distinct projects");
}
for (const [name, page] of [["translation", research], ["translation report", report]]) {
  expectContains(name, page, 'id="contract-matrix"');
  expectContains(name, page, `${allComparisons.length} contract comparisons across 20 repositories`);
  expectContains(name, page, `20 个仓库，${allComparisons.length} 项合约对比`);
  if (countContains(page, '<tbody data-repo=') !== repositories.size ||
      countContains(page, 'class="gt-bars"') !== repositories.size + allComparisons.length) {
    fail(`${name}: expected one summary per repository and every contract comparison`);
  }
  for (const key of ["name", "contracts", "cases", "original", "cellscript", "change"]) {
    expectContains(name, page, `data-sort="${key}"`);
  }
  for (const [repo, rows] of repositories) {
    const slug = repo.slice("cellscript-".length);
    const group = page.split(`<tbody data-repo="${slug}">`)[1]?.split("</tbody>")[0] ?? "";
    const pin = new URL(rows[0].evidence).pathname.split("/")[4];
    const base = `https://github.com/CellScript-Labs/${repo}/blob/${pin}/`;
    if (!/^[0-9a-f]{40}$/.test(pin) || rows.some(row => !row.evidence.startsWith(base))) {
      fail(`${name}: expected a single pinned evidence revision for ${repo}`);
    }
    const record = costs.results[slug];
    const groups = record.panels.filter(p => p.kind === "group");
    if (record.head !== pin || record.base !== base || groups.length !== rows.length) {
      fail(name + ": evidence mismatch in " + repo);
    }
    for (const [i, row] of rows.entries()) {
      const samples = groups[i].samples;
      const cycles = side => samples.reduce((n, s) => n + s[side].group, 0);
      if (row.en !== groups[i].en || row.cases !== samples.length ||
          row.original !== cycles("rust") || row.cellscript !== cycles("cellscript")) {
        fail(name + ": group costs do not match " + repo + " " + row.en);
      }
    }
    expectContains(name, group, 'href="' + base + record.guide + '"');
    expectContains(name, group, 'href="' + (page === report ? "" : "/porting/report/") + '#cost-' + slug + '"');
    if (page === report) {
      expectContains(name, report, 'id="cost-' + slug + '"');
      for (const { paths } of record.panels) {
        for (const path of paths) expectContains(name, report, 'href="' + base + path + '"');
      }
      expectContains(name, report, "/tree/" + previousBuilds[slug].rev + "/research/checked-v17");
    }
    if (slug === "ickb") {
      expectContains(name, group, 'data-contracts="3" data-cases="228" data-original="28236856" data-cellscript="19645569"');
      expectContains(name, group, 'data-cases="149" data-original="23703705" data-cellscript="16061878"');
    }
    if (slug === "session-kit") {
      expectContains(name, group, 'data-contracts="1" data-cases="31"');
      expectContains(name, group, "12,893");
      expectContains(name, group, "250,804,287");
      expectContains(name, group, "203,671,738");
    }
    const sum = key => rows.reduce((total, row) => total + row[key], 0);
    const cases = { "nostr-binding": 44, "time-scripts": 86 }[slug] ?? sum("cases");
    expectContains(name, group, `href="https://github.com/CellScript-Labs/${repo}"`);
    expectContains(name, group, `data-contracts="${rows.length}" data-cases="${cases}" data-original="${sum("original")}" data-cellscript="${sum("cellscript")}"`);
    if (countContains(group, 'class="gt-contract"') !== rows.length) fail(`${name}: wrong contract count for ${repo}`);
    for (const row of rows) {
      expectContains(name, group, `href="${row.evidence}"`);
      expectContains(name, group, `data-cases="${row.cases}" data-original="${row.original}" data-cellscript="${row.cellscript}"`);
    }
  }
  for (const interactive of ["gt-tabs", "gt-batches", "gt-pager", "gt-pagination", "batch-1-page", "batch-2-page", "<select", "data-entry=", "data-csv", "numeric_exit_differences"]) {
    expectNotContains(name, page, interactive);
  }
}
if (/<script\b[^>]*\bsrc=/i.test(report)) fail("translation report: sorting must work offline");
expectNotContains("translation report", report, 'rel="stylesheet"');
for (const control of ["data-motion", "gt-voyage-controls", "data-chapter", "gt-shore"]) {
  expectNotContains("translation", research, control);
}
if ((research.match(/class="gt-ship"/g) ?? []).length !== 10) {
  fail("translation: expected ten ships in the voyage");
}
for (let i = 0; i < 10; i++) {
  expectContains("translation", research, artworkUrl(`translation/house${i}.webp`));
}
for (const asset of ["old", "new", "sail"]) {
  expectContains("translation", research, artworkUrl(`translation/${asset}.webp`));
}
expectContains("home", indexHtml, 'href="/porting/"');
if (countContains(indexHtml, 'class="nav-porting-star" aria-hidden="true">★</span>') !== 2) {
  fail("home: desktop and mobile navigation must both show a Porting star");
}
for (const slug of readdirSync(resolve(dist, "docs"))) {
  if (slug.startsWith("tutorial-")) fail("Retired tutorial path " + slug);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(
  `dist regressions ok (${basename(distIndex)}, ${newDocSlugs.length} core guides, ${valueCopyCount} value layers, ${exampleCopyCount} example layers)`,
);
