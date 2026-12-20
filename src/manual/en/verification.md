# Metadata and verification

Keep three questions separate. Which source produced these bytes? What does the checker establish about the executable? What happened when a particular transaction ran?

## Select the evidence you need {#assurance-layer}

**Developer** uses `compiled` assurance for rapid work with a locked source graph. A compiled-only ELF build produces the executable and metadata. Its structural verification is recorded as `not-requested`. Frozen source checks and TypeScript generation can follow this path.

**Architect** uses `independent` assurance. The default native ELF build writes the lowering record and source map as well. Select one and keep the resulting files together.

~~~bash
cellc build --target riscv64-elf --target-profile ckb --artifact-assurance independent
cellc verify-artifact build/main.elf --verify-sources --json
~~~

## Read the transfer report {#report}

Use the JSON from [your transfer build](/docs/start/#verify-the-artifact). With `--verify-sources`, check the top-level fields below. The same report can confirm the build and still have no execution evidence.

| Field | Value in this example | What it tells you |
| --- | --- | --- |
| `status` | `ok` | The requested checks completed. |
| `sources_verified` | `true` | The checker compared the source bytes. |
| `structural_verification` | `verified` | The independent structural checks passed. |
| `semantic_equivalence_claimed` | `false` | The report makes no general equivalence claim. |
| `ckb_vm_evidence` | `not-executed` | No VM run accompanies this result. |
| `chain_evidence` | `not-provided` | No chain result accompanies this check. |

Look for `create-output-lock` in `checked_transaction_runtime_input_requirement_summaries`. It identifies the check on `next_token`. A real transaction supplies the Lock that the program will compare with `to`. To see a VM result, [run the scenario package](/docs/artifacts/#run-both-evidence-tiers) separately.

## Catch stale source files {#changed-source}

In a scratch copy of the token package, build the transfer and verify it once. Add one line containing `// edit` to `src/main.cell`. Without rebuilding, rerun the verification command above. The source size differs from the recorded size. Restoring the original bytes makes the original check pass again.

If you intended to change the source, rebuild the selected entry and regenerate its client. Keep the old build separate so you can tell which source produced each set of files.

## Generate a client for one transfer {#client}

Run these commands inside `examples/token`. The first checks the locked package. The second selects `transfer_token` and generates a TypeScript client for that entry. Replace `compiled` with `independent` in both commands to add the independent check for the same source. The transfer rule stays the same.

~~~bash
cellc check --frozen --target-profile ckb --artifact-assurance compiled
cellc gen-builder . --frozen --entry-action transfer_token --target-profile ckb \
  --artifact-assurance compiled --target typescript --output sdk-compiled
~~~

## Read a report from the outside in {#inspect}

1. Match the source digest, target profile, artifact and selected entry.
2. Look up the entry ABI, Cell roles, exact fields, allowed effects and witness placement. Compare `TemplateLayout` with the builder’s real outputs.
3. Follow [ProofPlan](/docs/invariants/) obligations to the relevant checks. Make a list of conditions the builder or an external verifier still owns.
4. Inspect both successful and rejecting paths. A compile receipt identifies a build. It cannot tell you whether a particular payment arrived.

## Choose a repository check {#unified-gate-entry-points}

Run `./scripts/cellscript_gate.sh` at the repository root with one of these modes.

| Mode | Use |
| --- | --- |
| `commit` | Ordinary edits, with focused behaviour tests |
| `dev` | Workspace integration, checker mutations, simulator and selected backend tests |
| `ci` | Full workspace tests, lint, Registry, VM scenarios and website |
| `backend` | Changes to the assembler, ABI, IR or machine code |
| `release`, `release-quick` | Release preparation with the pinned CKB checkout, SDK, verifier and packaging tools |

## A release decision {#release}

For a deployment review, obtain the signed transaction, actual dependencies, node result and measured costs. Match the accepted compiler and evidence identities. The primitive check `--primitive-strict 0.16` covers a separate obligation. Passing a browser check or a simulator test cannot fill in a missing node result.
