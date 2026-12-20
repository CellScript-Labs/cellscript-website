# CellScript docs

You want to send 25 CELL to B. How could the amount be right and the payment still go to the wrong person?

## Follow a transfer {#first-transfer}

Compare the output with the input and the recipient in the witness (`to`). Try **Change Lock**, then **Change both**. The letters stand for Lock hashes. This exercise compares three fields locally.

## Trace the rule back to its source {#trace}

1. [Read the transfer action](/docs/transfer/). Find the two values the contract copies and the one the sender supplies.
2. [Build that entry](/docs/start/). Compare its three parameters with the generated TypeScript manifest.
3. [Break one line](/docs/diagnostics/) in the [Playground](/playground/?example=token). Fix it, then [test a deliberate rejection](/docs/artifacts/#scenarios) on your machine.

New to CKB? Start with [Cells, Locks and Type Scripts](/docs/glossary/#cell).

## Pick a task {#choose}

- **Write a contract.** Learn [the syntax](/docs/language/), [how a Cell changes hands](/docs/actions/) and [how to check a whole group](/docs/invariants/).
- **Build a transaction.** Connect the operations in a [Recipe](/docs/recipe/), resolve the [ProtocolBundle](/docs/protocol-bundle/) and check the result before signing.
- **Review a build.** Match the [four build files](/docs/artifacts/) and [read the verification report](/docs/verification/#report).

## Exchanges and payments {#build-a-market}

[Quote a swap](/docs/finance/), then see what happens when [another trade goes first](/docs/finance/#second). Trace fees into a [range position](/docs/positions/) or follow an order through [several pools](/docs/settlement/). For payments, [check a Fiber asset](/docs/fiber/#report) and [reconcile two channels](/docs/fiber-exchange/).

## Which version am I reading? {#version}

This manual follows the [0.40.0-alpha.1 preview](/docs/whats-new/) and the 2027 edition. CellScript is in development. Run the examples locally with test assets.
