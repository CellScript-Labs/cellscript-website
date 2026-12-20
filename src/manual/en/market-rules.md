# Prices, fees and rebates

You pay a fee on a swap. Which part belongs to liquidity providers? When can the protocol withdraw its share? Who supplies the coins for a rebate? Track each amount to its destination.

## Separate income from money owed {#split}

Start with the fee rule in force for this swap. The examples use fixed fees, a governed rate and a rate selected for an individual trade. Calculate the liquidity providers’ share and the protocol share separately. A change in policy affects quotes computed under that policy. Collecting an accrued fee must reduce the amount still owed.

Compare the two treasury examples. One keeps the money in pool custody and the other uses a separate vault. For each asset, reconcile actual holdings with principal, unpaid fees, claims and spare funds. Moving coins into the vault must reduce the amount counted in the pool. [See the split](/defi/#fees).

## What can an extra rule change? {#hooks}

A hook runs at a specific point, such as before a deposit or after a swap. A check-only hook can reject a trade. A rule that changes the payment needs a separate allowance, an asset, a recipient and funds. Check its state before and after the operation. When two pools use the same manager, verify each pool’s permission independently.

A surcharge can pay an extension. A rebate needs backing even if it will be paid later. Reserve it when promised, issue the claim, then reduce the liability on collection. Try collecting twice.

## Price each item in a sale {#curve}

A seller starts at 10 and raises the price by one for each unit sold. Three units cost 10 + 11 + 12 = 33 before fees. The inventory example quotes buys and sells in both directions. Given a budget, find the largest affordable quantity. Given a quantity, sum the steps to find the cost.

Check who put up the inventory, which shares represent it and where the proceeds go. Reject an overdrawn inventory even when the price calculation is correct.

## Return the last CKB {#close}

For a native pool, follow the owner’s storage contribution separately. Before retirement check outstanding shares, the minimum-share policy, claims and accrued fees. Verify the retirement authority and the destination of the released capacity. The examples include a single-transaction close. The storage deposit only becomes available when the Cells holding it are spent.
