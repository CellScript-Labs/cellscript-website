# Standard library

A small helper can hide a big assumption. Read the fields that the helper checks, then write a condition for each remaining requirement.

## Preserve the envelope {#cell-metadata-helpers}

An amount in Cell data says nothing about who can spend it. Check the Lock, Type Script and capacity separately when all three must stay unchanged.

~~~cellscript
std::cell::same_lock(coin_after, coin_before);
std::cell::same_type(coin_after, coin_before);
std::cell::preserve_capacity(coin_after, coin_before);
~~~

## Conserve an amount {#accounting-helpers}

Use `std::accounting` for field-level accounting. With several inputs, a `pool` relation can conserve the total across a named set. Check the asset identity first. Adding 40 silver units and 60 blue units does not produce 100 units of either asset.

## Transfer and settle {#lifecycle-patterns}

`std::lifecycle` ties an input to a named output. The transfer in [the vault example](/playground/?example=canonicalStyle) lists the fields it preserves. For a receipt, check the declared output type, recipient and each amount carried into the result. Open [the standard library example](/playground/?example=stdlib) and compare it with a hand-written relation.

## Limit local work {#bounded-collection-helpers}

Use a typed empty vector when the literal has no elements to infer from. Maps index local values and sets help track duplicates. Collection sizes, iteration and nested values have budgets. An accepted type alone does not tell you which operations a particular target can execute.

~~~cellscript
let mut keys: Vec<Hash> = [];
~~~

Look at `owners` in `examples/language/collections/registry.cell`. This local vector uses `Vec::new()`. With 256 bytes on the stack and 32 bytes per address it can hold eight entries. Run this from the repository root and find `capacity_elements`. Fields stored in Cells and collections in a named arena have their own limits.

~~~bash
cellc explain collections examples/language/collections/registry.cell --json
~~~

In the [multi-asset transfer](/docs/batches/#totals), two sets catch repeated input and output serials.

## Read transaction data {#runtime-and-ckb-helpers}

Use `source::group_input` for a position inside the running group and `source::input` for a transaction-wide position. The [transaction data guide](/docs/transaction-data/) follows these positions into typed reads, witness slices, hashing and child calls.
