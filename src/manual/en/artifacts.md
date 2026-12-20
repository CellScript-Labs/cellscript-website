# Artifacts and executable tests

The package in examples/scenario_basics includes a passing case and a deliberately failing assertion. Run both before writing your own test.

## Keep all four files {#build-the-four-file-bundle}

Look under `build/` for `main.elf`, `main.elf.meta.json`, `main.elf.lowering.json` and `main.elf.sourcemap.json`. The last two connect typed operations, branches, calls and source locations to the final instruction ranges.

~~~bash
cd examples/scenario_basics
cellc build --frozen --offline --json
cellc verify-artifact build/main.elf --json
~~~

## What the checker reconstructs {#independent}

It follows the executable’s control flow, stack frames, calls, data sizes and failure exits. `CoreSemanticId` reflects the typed program. `SourceDigest` reflects source bytes. Matching identifiers alone cannot prove the semantics of every instruction. For a moved build, supply the matching records explicitly.

```bash
cellc verify-artifact build/main.elf \
  --metadata evidence/main.meta.json \
  --lowering-record evidence/main.lowering.json \
  --source-map evidence/main.sourcemap.json \
  --json
```

## Where did my helper go? {#specialization}

Build only the transfer entry. Known arguments can eliminate a branch inside a helper. If its last call disappears, the helper can leave the ELF too. The metadata still describes record layouts even when the program omits unused type descriptors.

For a checked integer conversion, use the source map to find the out-of-range exit. To compare costs, run matching success and rejection cases for both builds. File size alone cannot predict cycles.

## Test a precise failure {#scenarios}

Copy `tests/pass.scenario.json` and change the entry and expectation together. A `cellscript-test-scenario-v1` file records the source, initial Cells, each step’s inputs and outputs, dependencies, witnesses, expected result and resource limits. The bundled `reject` example expects code `5`, `assertion-failed`. A timeout must not count as that failure.

Read `tests/assertion-failure.scenario.json` alongside `tests/scenario_basics.cell`. The manifest’s `source` names the file in the test directory. Its `entry.name` selects `reject`, where `require false` deliberately stops execution. The step includes this expectation.

~~~json
{
  "status": "runtime-error",
  "result": null,
  "runtime_error": { "code": 5, "name": "assertion-failed" }
}
~~~

## Compare the two runs {#run-both-evidence-tiers}

The simulator evaluates source behaviour and can show operands in a failed comparison. The VM executes the compiled entry. Version 1 does not inject the scenario’s local Cell bookkeeping into transaction syscalls. Choose `--no-run` only for a compile-only check. A filter that selects only scenario manifests should still run those cases.

```bash
cellc test --backend simulator --frozen --offline
cellc test --backend ckb-vm --frozen --offline
cellc test --backend all --frozen --offline --json
```

## Why four runs can show one pass {#counts}

Check the last JSON report from the unchanged example. Expect `status` to be `ok` and `execution` to be `executed`. At the top level, `passed` counts one compile test in `tests`. Look under `scenarios` for the actual executions. Two files (`scenario_files`) run on two backends each, giving four entries (`scenario_runs`).

| Entry | Scenario status | First step | Runtime error |
| --- | --- | --- | --- |
| `main` | `passed` | `passed` | `null` |
| `reject` | `passed` | `expected-runtime-error` | `5` |

Both backends should agree on these outcomes. Read `steps[0].cycles` on the CKB-VM row. Read `steps[0].trace` on the simulator row to see the failed assertion. Keep the units separate when comparing the runs.

## Check that the test catches a mistake {#wrong-result}

Work in a scratch copy of the package. In `tests/scenario_basics.cell`, change only `require false` to `require true`. Keep the expectation unchanged and repeat the last command. The command should exit with an error. The diagnostic names `assertion-fails` and says it observed a pass where a runtime error was expected.

If nothing changed, check the manifest’s `source` again. Editing `src/main.cell` changes the package entry while this scenario still reads its own file. Restore `false`, rerun and check all four rows.
