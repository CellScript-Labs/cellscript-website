# Manage a liquidity range

Two people can put money into the same price range and leave at different times. Give each one a position so the second person can still collect what they earned after the first leaves.

## Fund the first position {#first}

In `examples/finance/concentrated-math`, pick a starting price and two valid ticks, the steps on the [price scale](/defi/#ranges). Quote the amounts required on each side. The fixed-fee example can create the pool and fund its first range in a single transaction. Compare it with creating an empty pool first. Both paths must end with the intended reserves and position owner.

## Cross the steps in order {#ticks}

Suppose a trade moves the price from 100 toward 120. Another provider starts at 110. Quote up to 110 first, change the active liquidity, then price the rest. A proof that skips 110 would give the wrong price or pay the wrong people. Keep the crossing list with the quote. Stop at the price limit or the supported crossing bound.

## Settle fees before resizing {#fees}

A position records the fee growth already accounted for. Compare that snapshot with growth inside its range today. Apply the difference to the liquidity held during that interval. Only then change the size. A new deposit cannot earn yesterday’s fees. When a trade crosses a boundary, account for the time spent on each side.

## Follow a position through a transfer {#transfer}

Track a position by identity and follow the replacement Cell. A read-only subscription can show the new owner and the fees still due. It confers no spending right. Try collecting with the former owner, then with the current owner. To close the position, reconcile withdrawn principal, fees and the retired identity. To move the funds in one transaction, see [migration](/docs/settlement/#migration).
