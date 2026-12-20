# Follow a two-channel exchange

A trader wants tokens. A maker wants CKB. They agree on a price and use two private channels. Follow the same payment from the quote to the balances after closing.

## Which side can pay? {#direction}

Each channel carries one asset. The trader needs enough outbound CKB. The maker needs enough outbound tokens. Subtract pending transfers, reserves and any fees. For a [routed payment](/fiber/#hops), check that each hop has capacity in the payment direction. See Fiber’s [liquidity guide](https://www.fiber.world/docs/concept/liquidity/overview).

## Why two invoices? {#invoices}

1. The maker quotes a token amount for 10 CKB. Each recipient creates a [hold invoice](https://www.fiber.world/docs/concept/payments/hold-invoice) in the asset they want. The two requests share a payment hash.
2. The trader sends CKB and the maker sends tokens. Each side sees a pending payment.
3. The trader settles the token invoice by revealing the preimage. The maker receives it with the completed token payment and uses it to collect the CKB.

A separate test canceled a held CKB payment early and checked that the balance came back. The test covers this sequence and that early cancellation. A peer going offline mid-payment needs a separate timeout and close test.

## Replay twelve trades {#twelve}

Move the [trade counter](/fiber/#exchange) from 0 to 12. In this local run each fill moved 10 CKB in one direction and 995,896,767 base units in the other. The two direct channels reported zero routing fees. Check each column pair. Across the two peers the totals stay at 19,900 CKB and 25 billion token units.

| After 12 trades | CKB | Token units |
| --- | ---: | ---: |
| Trader | 19,560 | 21,822,341,547 |
| Maker | 340 | 3,177,658,453 |

Cooperative closing returned the tokens to the two wallets. The CKB and token channels cost 528 and 767 shannons to close, respectively. Those are measurements from this run.

## Reconcile each side independently {#reconcile}

Set the counter back to zero. The maker starts with 220 CKB and 15,128,419,657 token units. Twelve fills add 120 CKB and subtract 11,950,761,204 units. Subtract the same 120 CKB from the trader and add the same token amount. You should be able to reproduce all four numbers in the table.

Suppose only eleven token payments completed while twelve CKB payments did. The maker would still hold **4,173,555,220** token units. The combined token total could remain correct. Check both invoice results for each payment hash before counting a fill. Keep any unresolved pair separate from the completed trades. The fixture completed all twelve trades. The missing payment here is a hypothetical exercise.

## Why buying back costs more {#refill}

A separate run used a [pool with 500 CKB](/docs/finance/). The maker sold 995 units four times at 1 CKB each. Those channel payments left the pool untouched. After closing, the maker bought 3,980 units back in one on-chain swap.

The purchase cost **4.02400703 CKB**. That is 0.02400703 CKB more than the maker received, before network and closing fees. All four sales used the same small quote. The larger purchase moved further along the curve. Compare the price of replacing the full inventory with the receipts before accepting another order.
