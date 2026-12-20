# When a quote expires

Someone else trades just before you sign. The pool is still there, but your transaction points to reserves that have already been spent. What can you keep, and what must you calculate again?

## Find the live pool {#discovery}

Start with the permitted pool keys and the deployed Type code. Recover the OutPoint that created each confirmed pool. Follow it to the current state and match **both** live reserves. Check the assets and controller before pricing. Pools with the same trading pair may have different fee rules.

After a chain reorganization, keep only creation records proved on the common part of both histories. Replay the rest in pages. Use a verified checkpoint for the price ticks or rebuild them from confirmed changes. Repeat the checks for tracked positions and wallet Cells.

## Separate a start time from a deadline {#time}

An input’s `since` can require a block number, an epoch or a timestamp. A relative requirement counts from the input’s creation. A wallet deadline tells the signer when to stop. It cannot recall a transaction already handed to someone else.

To put a [price limit](/defi/#clock) on a trade, inspect the observation window. If a price of 10 held for nine minutes and 20 for one minute, the time-weighted average is 11. Keep the time source and observation pages with the quote. Missing history cannot supply the requested average.

## Authorize one task {#mandates}

Choose a swap, a claim redemption or a position fee collection. Bind the owner, delegate, beneficiary, pool or vault, assets, amount limits, fee cap and nonce. Use a registered approval or a detached BIP340 signature for the selected scope. The delegate signs the final transaction. Permission to collect fees leaves the position principal out of reach.

Revocation and execution spend the same mandate Cell. Check which one landed. A batch of two mandates must satisfy each owner’s limits. The examples are in `examples/finance/signed-intent`, `signed-claim-intent` and `signed-position-intent`.

## Decide whether to sign again {#retry}

1. Keep the original intent and transaction identity. Look for confirmation before retrying. If the outcome is unknown, resolve it first.
2. Trace the replacement. A donation can change a position’s earnings even if the owner did nothing.
3. Reprice the original commands in order. Keep the original recipient, ceiling, floor and deadline. Stop if any limit fails.
4. Check the fresh transaction and obtain the required signatures again. Compare the signed inputs and outputs with the saved attempt. For a batch, reconcile each wallet separately.
