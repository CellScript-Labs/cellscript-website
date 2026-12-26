# CellScript Website

The Astro site includes the home page, the browser Playground, a bilingual
manual, the DeFi and Fiber walkthroughs and the package Registry.
CellScript is in development. Market and payment examples use local test
data. They never submit trades or request wallet connections.

## Editing the manual

The English and Chinese Markdown files in `src/manual/en` and `src/manual/zh`
use matching filenames. Each guide starts with a title and a short lead.
Give translated sections the same anchor, for example
`## Set a limit {#limit}` and `## 设置限价 {#limit}`.
Add the filename to the relevant group in `src/lib/docs.ts`. The basename
sets the public URL. The home guide lives at `/docs/`.
The search index includes both languages and loads when the search field
receives focus. Use `?lang=zh` or `?lang=en` to share a guide in either language.

## Market and payment examples

Edit the topic lists in `src/data/defi-chapters.ts` and `src/data/fiber-chapters.ts`.
The numeric DeFi keys refer to roadmap issues. Each chapter has a matching
image in `public/stories`. The examples in `src/lib/finance-preview.mjs`
use integer units. Compare changes with the recorded private-node examples
in the compiler checkout. The site build checks the guide links, translated
examples, section IDs, roadmap coverage and Fiber workflow.

## Compiler And Source Contract

The 0.40.0-alpha.1 playground uses
`cellscript-source-semantics-2027-0.33-authoring-v18`: explicit entry-source
prefixes, inline named Cell output ports, braced validity, statement semicolons,
comma-separated lists, `new Type { ... }` values and `function::<Type>(...)`
calls. Checked private helper labels, record binding `..` and short-circuit
Boolean blocks share the same source contract. Ordinary `lock` declarations
are selected by explicit Lock artifacts.
Old source spellings require migration. Example workspaces include
their actual imported files; the site does not rewrite them into standalone
contracts or invent replacement schemas.

Update the native compiler, editor extension and browser assets together.
To inspect a fixed Type group action in the playground, import its `.cell`
source with `Cell.toml`, or import the package as a ZIP. The playground
compiles the source with the artifact context from that manifest.
`cellc language-contract --json`, LSP initialization and the WASM
`source_language_contract_json` export identify the source semantics and
Unicode 17.0.0 tables independently of the Cargo release number. The worker
checks the downloaded WASM against `src/data/compiler-artifact.json`'s SHA-256
and checks the source contract before compiling. A mismatched asset produces
an explicit load error.

The canonical bundle is metadata-only, built with the `wasm` feature. Browser
semantic language services are a separate optional `language-service`
profile; their absence from this bundle is intentional. Native ProofPlan,
typed-semantic and verified-artifact records remain outside the bounded
browser summary. The gzip budget remains 1500 KiB.

From the parent CellScript checkout, rebuild with
`website/scripts/build-wasm.sh`. This uses the pinned Linux/amd64 Docker
toolchain; host-installed older wasm-pack/wasm-bindgen binaries are not the
canonical build. Rust remains pinned to 1.97.1. If a configured download proxy
listens on host loopback on Linux, the supported
`CELLSCRIPT_WASM_DOCKER_NETWORK=host` setting makes it reachable without
changing tool versions or archive checksums.

Focused source-tooling checks are `npm run test:playground-compiler`,
`npm run test:playground-session`, `npm run test:playground-presentation`,
`npm run test:playground-focus`, `npx astro check` and `npx astro build`.
`npm run build` chains the full `build:ci` workflow. Regenerate committed
compiler-derived cards with `CELLSCRIPT_COMPILER=target/debug/cellc npm run
data:regen` after building the matching native compiler in the parent checkout.

## Run It Locally

```bash
npm ci
npm run dev
```

The dev server binds to `127.0.0.1` by default.

## Build For Production

```bash
npm run build
```

The build runs registry data generation, Astro type checking, and static site generation. Output is written to `dist/`.
It creates 96px navigation icons from the original PNGs and precompresses HTML,
CSS, JavaScript, JSON, SVG and WASM files over 1 KiB. Deploy the full directory
including the original files and their `.gz` siblings. The site nginx configuration
uses `gzip_static` and negotiates the representation with `Accept-Encoding`.
Standalone `astro build` still works with dynamic compression.
When building the website repository outside the main CellScript checkout, set
`CELLSCRIPT_REPO_ROOT` to a CellScript checkout so the playground examples and
docs can be embedded:

```bash
CELLSCRIPT_REPO_ROOT=/path/to/CellScript npm run build
```

The wallet directory is deliberately separate from runtime signer discovery.
All twelve official CKB wallet entries remain visible; a wallet is labelled as
direct only when CCC exposes a compatible CKB signer. Other entries open the
wallet's official surface and accept a complete `wallet-signature.json`
handoff. The Registry never accepts recovery phrases, and the API applies the
same public-key, canonical-challenge, and recoverable-signature checks to both
paths. Registry wallet authorisation is mainnet-only; the chooser does not
offer a network switch or construct a testnet CCC client.

Wallet marks under `public/wallets/` are the official SVG assets published by
the Nervos CKB documentation wallet directory. They are committed locally so
the chooser does not depend on third-party favicon services or runtime image
hotlinks; provenance is recorded beside the assets.

## Deploy To Production

The checked-in nginx deployment serves the generated site from a read-only
mount and runs with a read-only root filesystem, bounded temporary filesystems,
health checks, log rotation, `no-new-privileges`, and conservative browser
security headers. It expects the external `stack-network` used by the TLS
reverse proxy.

```bash
cp deploy/.env.example deploy/.env
# Set CELLSCRIPT_SITE_DIST to the absolute generated-site directory.
docker compose --env-file deploy/.env -f deploy/docker-compose.production.yml config
docker compose --env-file deploy/.env -f deploy/docker-compose.production.yml up -d
```

TLS terminates at the shared reverse proxy. The origin still emits HSTS and
anti-embedding/security headers so the HTTPS response retains them through the
proxy.

## Registry Data

The site includes generated registry metadata at:

```text
src/data/registry-packages.json
```

When this repository is checked out as a submodule inside the main CellScript
repository, the generator scans the parent checkout for package metadata. It
rejects a source with no git revision or an origin that is not a credential-free
HTTPS URL. When no source catalogs exist, it writes an explicit empty catalog
instead of retaining an older generated file. Build-time CellScript packages are
classified as `profile_library` when `Cell.toml` declares `metadata.profile`,
otherwise as `source_library`. Source links are pinned to the package
repository revision rather than a moving branch.

Manual regeneration:

```bash
npm run prepare:registry
```

To point the generator at a specific CellScript checkout:

```bash
CELLSCRIPT_REGISTRY_ROOT=/path/to/CellScript npm run prepare:registry
```

## Updating Live Activity Data

The homepage shows the compiler version recorded in the generated examples.
It links to the upgrade guide until that version has a public release in the activity data.
A separate snapshot of GitHub release and commit activity is stored in:

```text
src/data/github-activity.json
```

Refresh it with:

```bash
npm run data:github
```

The GitHub Actions workflow in this repo runs the same refresh on a schedule.
When that workflow commits changed activity data, it also dispatches the
website build workflow explicitly. This is required because commits made by a
workflow token do not reliably trigger a second workflow through the normal
push event.

## Design Notes

The site should read like a product and documentation front door, not like an internal build artifact. Keep first-screen language clear, avoid protocol jargon before it is introduced, and keep claims tied to actual compiler, package, or deployment evidence.

Useful references:

- `docs/CELLSCRIPT_WEBSITE_PARADIGM_UPGRADE_RFC.md`
- `docs/CELLSCRIPT_PLAYGROUND_UI_AUDIT.md`
