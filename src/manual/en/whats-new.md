# What changed in 0.40 Beta 1

Beta 1 checks which verifier a BIP340 call runs and which input supplies a
converted output. Upgrade the compiler and editor together. Use test assets.
The [beta notes](https://github.com/CellScript-Labs/CellScript/blob/v0.40.0-beta.1/docs/releases/CELLSCRIPT_0_40_BETA_1_RELEASE_NOTES.md)
list the pending release checks.

For BIP340 calls, supply the expected verifier data hash as a compile-time
constant before the message. If you specify the CellDep index, put the hash
immediately after that index. A witness cannot supply the expected hash.

## Read the source identity {#edition}

Start with a [token transfer](/docs/start/), then [compose multiple actions](/docs/recipe/). [Download 0.40.0-beta.1](https://github.com/CellScript-Labs/CellScript/releases/tag/v0.40.0-beta.1).

Look for edition `2027` and `cellscript-source-semantics-2027-0.33-authoring-v18`. Update the native compiler, editor and browser bundle together. The hash that identifies a deployed script follows a separate contract.

~~~bash
cellc --version
cellc language-contract --json
~~~

To upgrade, set `cellscript_version = "=0.40.0-beta.1"` in `Cell.toml`. Run `cellc lock`, review the lockfile changes and rebuild the contract, metadata and client together.

Choose how each burn is checked. The token example declares `consume, burn` and calls `destroy_singleton_type(token);`. Use the policy that matches your contract.

## Write 2027 source {#syntax}

Use `new` for records and `::<T>` for generic calls. Finish statements with semicolons, put commas between match arms and keep a returned expression free of a trailing semicolon. Give each entry parameter a source. Select a Type action or Lock through an artifact.

Private calls can name every argument in declaration order. A record pattern can take selected fields and leave the rest with `..`. Boolean blocks now short-circuit from left to right. [See working forms](/docs/language/#calls).

## Trace one selected entry {#compile}

A selected entry can fold constant bounds, discard unreachable helpers and omit unused type descriptors. Named arguments and some fixed generic helpers can compile to the same instructions as hand-written code. Measure the particular entry before claiming a cycle saving.

The checker now follows bounded witness slices across supported child calls, checks the selected tag in grouped and transaction-wide Type actions and limits relocated source reads. [Read about the data involved](/docs/transaction-data/).

## Compose a complete transaction {#compose}

[Recipe](/docs/recipe/) connects named action results before the wallet signs. [ProtocolBundle](/docs/protocol-bundle/) checks the resulting transaction against its participating scripts. You can [generate a client for one action](/docs/verification/#client) from locked sources. The independent path adds a separate check of deployed executables.

## Follow money through the examples {#markets}

[Pool discovery](/docs/recovery/#discovery), [range funding](/docs/positions/), [claim settlement](/docs/settlement/#claims), [fees and rebates](/docs/market-rules/) and [signed migrations](/docs/settlement/#migration) now fit into the same sequence of decisions. A changed input can force a new quote. A four-wallet example also shows how to account for eight ordered operations.

The [Fiber example](/docs/fiber-exchange/) follows a token from a private pool through a pair of channels and back to the maker’s wallet. Its measured inventory cost belongs to that run.

## Check the surrounding tools {#tooling}

The [Playground](/docs/playground/) shows linked files and lets you jump from a flow to a type. The [Registry](/docs/registry/) separates a release from its build and deployment records. The [private counter](/docs/proofs/) uses one action with two different proof policies.
