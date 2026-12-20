# Build your first contract

Compile the token transfer that comes with the checkout. Keep the executable and its three companion files together so someone else can check the result.

## Prepare the checkout {#prerequisites}

Download [0.40.0-alpha.1](https://github.com/CellScript-Labs/CellScript/releases/tag/v0.40.0-alpha.1) and open the root of the extracted source tree. The repository selects Rust 1.97.1. Cargo also resolves the SDK example in the workspace, so place the pinned Rust SDK beside CellScript. Skip the clone if that directory already contains v5.1.0. The built-in assembler handles RISC-V output.

~~~bash
git clone --branch v5.1.0 --depth 1 https://github.com/nervosnetwork/ckb-sdk-rust.git ../ckb-sdk-rust
cargo build --locked -p cellscript --bin cellc
export PATH="$PWD/target/debug:$PATH"
cellc language-contract --json
~~~

Check the last command’s output. This checkout reports `edition` as `2027` and `compiler_version` as `0.40.0-alpha.1`. Check [what changed](/docs/whats-new/#edition) before upgrading an older project. If the source semantics differ, check which `cellc` your shell selected before editing the example.

## Select the transfer action {#build-the-compiler}

Enter the package directory. The package also contains mint and burn actions. Selecting `transfer_token` tells the compiler which entry to put in the executable.

~~~bash
cd examples/token
cellc check --target-profile ckb
cellc build --target riscv64-elf --target-profile ckb --entry-action transfer_token
~~~

## Check the files you just built {#verify-the-artifact}

Stay in `examples/token`. The first command checks the ELF and its records against the source. The second generates TypeScript bindings. An error about a missing sidecar usually means only the ELF was copied. Restore all four files from one build.

~~~bash
cellc verify-artifact build/main.elf --verify-sources --json
cellc gen-builder --metadata build/main.elf.meta.json --target typescript --output sdk
~~~

## Find the recipient in the generated client {#builder}

The generator should print `Actions: 1`. Open `sdk/cellscript-builder-manifest.json`. Under `actions[0]`, look for `name` equal to `transfer_token`. Compare `params` in order with [the action declaration](/docs/transfer/#roles).

| `name` | `source` | `ty` | What the wallet supplies |
| --- | --- | --- | --- |
| `token` | `input` | `Token` | The Cell to spend |
| `to` | `witness` | `Address` | The intended Lock hash, 32 bytes |
| `next_token` | `output` | `Token` | The proposed replacement |

If you see four actions, check the entry selection and the metadata path. Compare the manifest’s `artifact_hash` with [the verification report](/docs/verification/#report) before using `sdk/src/index.ts`. The generated client still needs live Cells and a signer.

## Try a single file {#compile-one-source-file}

From the repository root use the file path directly. A package build reads `Cell.toml`. The two entry points take different inputs. Neither sends anything to CKB.

~~~bash
cellc examples/token.cell --target riscv64-elf --target-profile ckb --entry-action transfer_token -o /tmp/token.elf
~~~

## Try changing a transfer {#next}

Open [the editable copy](/playground/?example=token). Compare the amount and symbol in the input with the two fields assigned to the output. Then follow the [Cell lifecycle](/docs/resources/).
