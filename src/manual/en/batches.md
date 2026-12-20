# Match a batch of Cells

A seller gives up five silver units for twelve blue ones. The pool balances, but the seller gets nothing. What went wrong? A total can balance even when someone else takes the payment.

## Follow order 7 {#pairs}

Open `examples/language/batches/mixed_settlement.cell`. Each order has two balance IDs per asset. For order 7 they are 14 and 15. Read the pair **within each asset**.

| Asset | ID 14 pays | ID 15 receives |
| --- | --- | --- |
| Silver | Seller gives 5 | Buyer gets 5 |
| Blue | Buyer gives 12 | Seller gets 12 |

Switch the recipient of the blue units to a third person. The blue total stays the same. The owner check in `transfer_leg` catches the change. In this example every order fills in full. [Partial fills](/docs/finance/#orders) have their own rules.

## Find every matching input and output {#roles}

The `cell_roles Settlement` declaration selects orders, base balances and quote balances by their Script identities. It pairs predecessors and successors by `id`. That keeps two rows with the same amount from being confused. The transaction can contain one to six orders. Six use all 30 selected places on each side, including 12 balances of each asset. The input and output scans each stop at 32.

The order Type checks the deal. The other asset Types still have to check their own totals. Their `observe` roles give the order code a view of the balances. The owners’ Locks still control spending.

## Spot a duplicate {#totals}

In `multi_asset_transfer.cell`, a local `Map` holds the running total for each asset. Two sets catch repeated serial numbers, one among the inputs and one among the outputs. A serial may appear once on each side. All amounts must be positive.

The action reserves space for the actual number of entries. Both sides are limited to 32. Adding at most 32 unsigned 64-bit amounts fits in `u128`. The temporary totals disappear when the action finishes.

## Append one note to several documents {#history}

`nested_migration.cell` selects one registry and up to eight documents. The witness supplies one note. Each document must preserve every earlier message byte for byte, append that note and advance by one revision with the registry. A document that already has eight messages has no free slot. The number of messages, bytes per message and total encoded size have separate limits.

`record_migration.cell` stores a revision number with each message. Try keeping the text and repeating a revision. The records must have positive revision numbers in strictly increasing order. A longer history also needs enough Cell capacity.

## Build the four examples {#verify}

Run this in Bash from the checkout root after [building the compiler](/docs/start/). The hashes in these examples illustrate the roles. Each report checks one executable and its source. Look for `structural_verification` and `chain_evidence` to see which result you have.

~~~bash
(
  set -e
  out=$(mktemp -d)
  for pair in mixed_settlement:settle multi_asset_transfer:transfer \
              nested_migration:migrate record_migration:migrate; do
    name=${pair%:*}
    action=${pair#*:}
    cellc "examples/language/batches/$name.cell" --entry-action "$action" \
      --target riscv64-elf --target-profile ckb -o "$out/$name.elf"
    cellc verify-artifact "$out/$name.elf" --verify-sources --json > "$out/$name.json"
  done
  echo "$out"
)
~~~
