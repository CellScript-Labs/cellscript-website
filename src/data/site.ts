import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

// In the main CellScript checkout, site.ts lives at website/src/data/site.ts and
// reaches the repo root with ../../.. . Standalone website builds can provide
// CELLSCRIPT_REPO_ROOT instead.
const here = dirname(fileURLToPath(import.meta.url));
const repoRootCandidates = [
  process.env.CELLSCRIPT_REPO_ROOT,
  resolve(process.cwd(), ".."),
  process.cwd(),
  resolve(here, "..", "..", ".."),
].filter((candidate): candidate is string => Boolean(candidate));
const repoRoot =
  repoRootCandidates.find((candidate) => existsSync(resolve(candidate, "examples"))) ??
  repoRootCandidates[0];

export const links = {
  docs: "/docs/",
  discussion: "https://talk.nervos.org/t/cellscript-a-dsl-for-cell-based-contracts/10193/9",
  source: "https://github.com/CellScript-Labs/CellScript",
  wiki: "https://github.com/CellScript-Labs/CellScript/wiki",
};

export const playgroundExamples = [
  { id: "token", label: "Fungible token", file: "examples/token.cell" },
  { id: "nft", label: "NFT collection", file: "examples/nft.cell" },
  { id: "amm", label: "AMM pool", file: "examples/amm_pool.cell" },
  { id: "vesting", label: "Vesting flow", file: "examples/vesting.cell" },
  { id: "launch", label: "Token launch", file: "examples/launch.cell" },
  { id: "multisig", label: "Multisig wallet", file: "examples/multisig.cell" },
  { id: "timelock", label: "Timelock escrow", file: "examples/timelock.cell" },
  { id: "canonicalStyle", label: "Canonical style", file: "examples/language/core/canonical_style.cell" },
  { id: "orderBook", label: "Order book", file: "examples/language/collections/order_book.cell" },
  { id: "languageRegistry", label: "Language registry", file: "examples/language/collections/registry.cell" },
  { id: "stdlib", label: "Stdlib constraints", file: "examples/language/core/stdlib.cell" },
  { id: "ckbTypeIdCreate", label: "CKB TYPE_ID create", file: "examples/language/ckb/type_id_create.cell" },
  { id: "delegateVerify", label: "Delegate verify", file: "examples/language/ckb/delegate_verify.cell" },
  { id: "blake2bHash", label: "Blake2b hash lock", file: "examples/language/ckb/blake2b_hash.cell" },
  { id: "multiStepPipeline", label: "Pipe cleanup", file: "examples/language/ckb/multi_step_pipeline.cell" },
  { id: "witnessSource", label: "Witness source", file: "examples/language/ckb/witness_source.cell" },
  { id: "identityLifecycle", label: "Identity lifecycle", file: "examples/language/ownership/identity_lifecycle.cell" },
  { id: "scopedInvariant", label: "Scoped invariants", file: "examples/language/verification/scoped_invariant.cell" },
] as const;

// Use the unmodified example files so line numbers match the CLI, the
// homepage previews and exported workspaces. Lessons live in the menu.
export const exampleFullSources = Object.fromEntries(
  playgroundExamples.map((example) => [example.id, readFileSync(resolve(repoRoot, example.file), "utf-8")]),
) as Record<string, string>;

// Every example keeps its original module/import identity. Dependencies are
// real source files, not copies of type declarations rewritten into the entry.
const exampleDependencies: Record<string, readonly string[]> = {
  nft: ["examples/token.cell"],
  amm: ["examples/token.cell"],
  vesting: ["examples/token.cell"],
  launch: ["examples/token.cell", "examples/amm_pool.cell"],
  timelock: ["examples/token.cell"],
};

export const exampleWorkspaces = Object.fromEntries(playgroundExamples.map((example) => [
  example.id,
  [
    { path: example.file, source: exampleFullSources[example.id], role: "entry" as const },
    ...(exampleDependencies[example.id] ?? []).map((path) => ({
      path, source: readFileSync(resolve(repoRoot, path), "utf-8"), role: "memory" as const,
    })),
  ],
]));

// Lead with an action in each preview.
const previewActions = {
  token: "transfer_token",
  nft: "transfer",
  amm: "swap_a_for_b",
  vesting: "claim_vested",
};
type PreviewExample = Extract<(typeof playgroundExamples)[number], { id: keyof typeof previewActions }>;
const previewLength = 38;
export const heroExamples = playgroundExamples
  .filter((example): example is PreviewExample => Object.hasOwn(previewActions, example.id))
  .map(({ id, file }) => {
    const source = exampleFullSources[id];
    const lines = source.trimEnd().split("\n");
    const action = previewActions[id];
    const start = lines.findIndex((line) => line.startsWith(`pub action ${action}(`));
    if (start < 0) throw new Error(`Missing preview action ${action} in ${file}`);
    return {
      id, source, start,
      file: file.split("/").at(-1)!,
      command: `cellc metadata ${file} --target-profile ckb`,
      preview: lines.slice(start, start + previewLength),
      more: lines.length > start + previewLength,
    };
  });

export const tools = [
  {
    id: "metadata",
    name: "metadata",
    command: "cellc metadata examples/vesting.cell --target-profile ckb --json",
  },
  {
    id: "constraints",
    name: "constraints",
    command: "cellc constraints examples/vesting.cell --target-profile ckb",
  },
  {
    id: "auditBundle",
    name: "audit-bundle",
    command: "cellc audit-bundle examples/token.cell --target-profile ckb --out audit/",
  },
  {
    id: "lsp",
    name: "lsp",
    command: "cellc lsp",
  },
] as const;

export const exampleGroups = [
  {
    id: "protocols",
    items: [
      { path: "examples/token.cell", id: "token", tags: ["resource", "invariant", "burn"] },
      { path: "examples/nft.cell", id: "nft", tags: ["resource", "receipt", "preserve"] },
      { path: "examples/amm_pool.cell", id: "ammPool", tags: ["shared", "receipt", "slippage"] },
      { path: "examples/vesting.cell", id: "vesting", tags: ["flow", "receipt", "env"] },
      { path: "examples/launch.cell", id: "launch", tags: ["flow", "settle", "claim"] },
      { path: "examples/registry.cell", id: "registry", tags: ["resource", "identity", "replace"] },
    ],
  },
  {
    id: "primitives",
    items: [
      { path: "examples/multisig.cell", id: "multisig", tags: ["lock", "witness", "threshold"] },
      { path: "examples/timelock.cell", id: "timelock", tags: ["lock", "env", "timepoint"] },
      { path: "examples/language/core/canonical_style.cell", id: "canonicalStyle", tags: ["protected", "witness", "sighash"] },
      { path: "examples/language/ckb/capacity_time.cell", id: "capacityTime", tags: ["capacity", "env", "time"] },
      { path: "examples/language/ckb/witness_source.cell", id: "witnessSource", tags: ["source", "witness", "boundary"] },
      { path: "examples/language/ckb/delegate_verify.cell", id: "delegateVerify", tags: ["delegate", "verify", "lock"] },
    ],
  },
  {
    id: "language",
    items: [
      { path: "examples/language/ownership/identity_lifecycle.cell", id: "identityLifecycle", tags: ["identity", "unique", "lifecycle"] },
      { path: "examples/language/verification/scoped_invariant.cell", id: "scopedInvariant", tags: ["invariant", "assert_sum", "scope"] },
      { path: "examples/language/collections/order_book.cell", id: "orderBook", tags: ["orders", "matching", "state"] },
      { path: "examples/language/collections/registry.cell", id: "languageRegistry", tags: ["registry", "fields", "replace"] },
      { path: "examples/language/ckb/blake2b_hash.cell", id: "blake2bHash", tags: ["hash", "blake2b", "stdlib"] },
      { path: "examples/ickb_benchmark/ickb_logic.cell", id: "ickbLogic", tags: ["benchmark", "receipt", "logic"] },
    ],
  },
] as const;

export const workflowSteps = [
  { id: "source", icon: "source" },
  { id: "parse", icon: "parse" },
  { id: "metadata", icon: "metadata" },
  { id: "riscv", icon: "riscv" },
  { id: "elf", icon: "elf" },
] as const;
