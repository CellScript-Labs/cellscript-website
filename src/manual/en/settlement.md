# Settle several trades together

A wallet wants to withdraw from one pool, swap a portion of the proceeds and deposit into another. The order matters. Spending the same proceeds twice would leave someone short.

## Compare two paths {#routes}

Compare a direct quote with a two-hop quote and a split across pools. Price each leg against the reserves it will actually see. A second swap in the same pool starts after the first one. Include fees, integer rounding and the final payout limit. A route can mix constant-product and range pools. [Trace the split](/defi/#paths).

## Split one payment across orders {#netting}

One seller is owed 30 and 20 in the same asset. A payment of 50 works if the allocation assigns 30 to one order and 20 to the other. A payment of 30 passes two separate minimum checks and still leaves 20 unpaid. Match asset, recipient and amount across the whole batch. Include change and every refund.

For an ordered batch, track each wallet’s available credit after each command. A donation between swaps changes the next step. Redirecting a payout or giving up a positive balance needs permission from its owner.

To check who actually got paid, [follow the four balances for order 7](/docs/batches/#pairs).

## Follow a backed claim {#claims}

Set aside 100 units to issue claims worth 100. Transfer a claim for 30 and let the recipient redeem it. The outstanding 70 must still have backing. Redemption retires the amount paid. Keep the CKB needed for storage separate from spendable CKB.

A claim can fund an exact-output swap. A second wallet can pay for a separate leg. The native example closes a claim and consolidates both owners’ wallet fragments. Check the precise inputs and outputs of each sweep before signing. [See where the backing sits](/defi/#vault).

## Move a position without losing change {#migration}

A signed migration names the source, destination, owner and limits. Withdraw first. If the destination needs a different ratio, swap only what the permit allows. Fund the new position, return the remainder and verify the old position’s retirement. The examples cover a change within one pool, a move between different pool policies and a range move with or without a destination swap.

Use [Recipe](/docs/recipe/) to connect results by name. If a pool changed before signing, [refresh the plan](/docs/recovery/) with the original limits.
