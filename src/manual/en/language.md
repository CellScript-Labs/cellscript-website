# Language basics

A source file starts with a module. A module can name values, describe persistent resources and define actions that check a proposed change.

## A file you can read end to end {#module-declaration}

The entry requires a positive balance. Its output data and Lock come from named parameters. In a package, use `use path::Symbol;` to import declarations from modules found under the package source roots.

~~~cellscript
module guide::vault;

resource Vault has store, create {
    balance: u64,
}

action open_vault(witness owner: Address, witness balance: u64, output vault: Vault) {
    require balance > 0;
    create vault = Vault { balance } with_lock(owner)
}
~~~

## Pick the width before doing arithmetic {#scalar-and-fixed-types}

`u8` through `u128` are unsigned. `i32` accepts negative decimal literals when the surrounding type calls for them. A checked cast must fit the destination. For example, converting 256 to `u8` fails. A price calculation that narrows `u128` has to check the high bits too.

Use `[u8; 32]` for 32 bytes. A named unsigned constant can supply supported lengths and collection bounds. Unicode 17.0.0 identifiers are accepted. Keep text escapes separate from byte escapes.

## Name a helper’s arguments {#calls}

Both `difference(total_in, total_out)` and `difference(received: total_in, spent: total_out)` call this private helper. Label every argument or leave all labels out. Keep declaration order. A trailing expression returns a value. A semicolon discards it.

~~~cellscript
private fn difference(received: u128, spent: u128) -> u128 {
    require received >= spent;
    received - spent
}
~~~

## Build, unpack and update a record {#structs}

Use `new` to make a value. In a pattern, `reserve_b: quote` binds a field under a local name. The final `..` skips unused fields. In an update, the base value comes first and keeps the fields that you leave out. The original record stays intact.

~~~cellscript
let PoolBalances { reserve_a, reserve_b: quote, .. } = balances;
let expected = new PoolBalances {
    ..balances,
    reserve_a: reserve_a + deposit,
};
~~~

## Check before subtracting {#conditions}

An `and` stops after the first false expression. An `or` stops after the first true one. Put the guard on the left so an invalid subtraction never runs. The same ordering holds inside blocks. Use one condition per `require`. A string after the comma supplies the failure message.

~~~cellscript
require and {
    available >= spent,
    available - spent >= minimum,
};
~~~

## Separate local values from Cells {#values}

A `struct` travels as a value. A `resource` can occupy a Cell. A `shared` declaration describes shared state. A `receipt` can express a claim on a later result. Follow a resource through [creation, replacement and retirement](/docs/resources/). For enum payloads, typed vectors and explicit `::<T>` calls, see [generics](/docs/generics/).
