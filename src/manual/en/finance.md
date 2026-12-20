# Quote a swap

A pool holds 500 CKB and 500,000 token units. You have 10 CKB. How many units can you take out? Try the numbers in the local example before writing a transaction.

## Where 9,775 comes from {#quote}

At a fee of 30 basis points, 9.97 CKB counts toward the price. Multiply 500,000 by 9.97 and divide by 509.97. The pool can only pay whole units, so the trader gets **9,775**. The full 10 CKB goes in. The reserves end at 510 CKB and 490,225 units, before any other transfers.

Move the slider in the [pool diagram](/defi/#orders). Double the input. Why does the output fall short of twice the first quote? The second half buys from a pool with fewer tokens.

## Choose the side you can fix {#limits}

For exact input, round the payout down and name the least you will accept. For exact output, round the required input up and name the most you will pay. Work in integer token units and shannons throughout. A CKB contains 100,000,000 shannons. The example uses the same ratio as `examples/finance_client/quote.rs`.

~~~text
effective = input × (10,000 − fee_bps)
output = floor(reserve_out × effective / (reserve_in × 10,000 + effective))
~~~

## Someone traded first. Is your minimum still met? {#second}

Suppose the wallet requires at least 9,700 units for 10 CKB. Another buyer spends 10 CKB before you. Start again from the updated reserves, keeping the fee at 30 basis points.

| Trade | Starting CKB | Starting units | Units paid out |
| --- | ---: | ---: | ---: |
| First buyer | 500 | 500,000 | 9,775 |
| Your new quote | 510 | 490,225 | 9,399 |

The second quote falls short by **301**. Stop and show the new quote. The original minimum still applies. [Find the replacement reserve Cells](/docs/recovery/#retry) before preparing another transaction.

For comparison, the [slider](/defi/#orders) starts from the original reserves each time. Setting it to 20 gives 19,175 units. Two successive 10 CKB trades give 19,174 in total. Rounding and the fee retained after the first trade affect the second price.

## Which coins belong to this pool? {#reserves}

Read `examples/finance/README.md` from the deployment inputs down. For the constant-product example, first build `asset`, `reserve`, `lp`, `minimum` and `escrow`. Fill a separate deployment source with the actual code hashes and network domain before freezing the pool. The supplied zeroes cannot authorize a reserve.

Match each reserve to the pool identity, controller and asset. On deposit, count the coins that arrived and the shares issued. On withdrawal, check both payments and the shares retired. Keep the minimum locked shares out of the amount a depositor can redeem.

## Sell 40 and leave 60 on offer {#orders}

A seller locks 100 units. A buyer takes 40. Check the seller’s payment and the successor order for 60, including its escrow. A pool can also fill the order. On a full fill, leave no spendable remainder. On cancellation, check who takes the refund. If two orders use one payment, [allocate it once](/docs/settlement/#netting).

These local experiments cover the opening steps in the [DeFi roadmap](https://talk.nervos.org/t/cellscript-roadmap-expanding-the-frontier-of-ckb-native-defi/10936). There is no trading service on this site.
