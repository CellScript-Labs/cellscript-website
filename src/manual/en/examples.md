# Example contracts

Pick the question you want an example to answer. Every link opens the source in the Playground, with its imports already in place.

## What can move? {#money}

- [Token](/playground/?example=token) issues, transfers, burns and merges units. Try changing one symbol in a merge.
- [NFT](/playground/?example=nft) follows a single item through a listing and an offer. [AMM](/playground/?example=amm) follows two reserves.
- [Vesting](/playground/?example=vesting) releases a grant in stages. [Launch](/playground/?example=launch) ties token and pool modules together.

## Who may spend? {#authority}

[Multisig](/playground/?example=multisig) and [timelock](/playground/?example=timelock) show different conditions. Read the [hash lock](/playground/?example=blake2bHash) beside [delegate verification](/playground/?example=delegateVerify) to find where each check actually runs. [Witness sources](/playground/?example=witnessSource) and the [pipe example](/playground/?example=multiStepPipeline) show how data reaches the check.

## How do I express a rule? {#language}

Read [canonical syntax](/playground/?example=canonicalStyle) alongside the [standard library](/playground/?example=stdlib). Follow an identity from [creation](/playground/?example=ckbTypeIdCreate) through its [lifecycle](/playground/?example=identityLifecycle). Compare a local check in the [order book](/playground/?example=orderBook) or [registry](/playground/?example=languageRegistry) with a [scoped invariant](/playground/?example=scopedInvariant).

## When to leave the browser {#native}

To run an entry and check an expected runtime error, start with [the two local scenarios](/docs/artifacts/#counts). Use a [transaction fixture](/docs/protocol-bundle/#check) to examine actual inputs and outputs. For several participating scripts, use the [Work Order](/docs/recipe/#work-order). Reserve custody lives under `examples/finance`. The seven [Fiber sources](/docs/fiber/#assets) are in `examples/fiber`.
