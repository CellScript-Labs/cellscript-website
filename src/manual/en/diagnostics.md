# Fix a compiler error

Try three edits to the same transfer. Each changes one rule. After each repair, compile the original again so the next error has a single cause.

## Start with a clean result {#baseline}

Open the [token example](/playground/?example=token). Save any local work first. Find `transfer_token`. On the original file, Actions lists `mint_with_authority`, `transfer_token`, `burn` and `merge`.

For a terminal run, use a scratch copy of `examples/token` with its manifest and lockfile. Edit `src/main.cell` in the copy. From that package directory run the same check after each edit.

~~~bash
cellc check --target-profile ckb --json
~~~

On failure, start with `diagnostics[0].message`, `file` and `range.start`. A diagnostic can have a null `code`. The file and location still tell you where to look. The browser and local copy have different filenames.

## A missing statement terminator {#semicolon}

Delete the final semicolon in `consume token;`. Look for `end this statement or policy clause` in the diagnostic. Check the end of the line immediately before `create`. A newline alone does not finish the statement.

Restore `consume token;`. Keep the final `create … with_lock(to)` as written. Learn how the [last expression of a block](/docs/language/#calls) differs from a discarded statement.

## A valid field with the wrong type {#type}

Change `amount: token.amount,` to `amount: token.symbol,`. Both names exist. The diagnostic says `expected U64, found Array(U8, 8)`. Eight bytes can hold a number or a symbol. Their equal storage width does not make the values interchangeable.

In Types, inspect `Token`. Restore `amount: token.amount,` and leave `symbol: token.symbol,` intact.

## The same input spent twice {#twice}

Put a second `consume token;` directly below the first. The message contains `disposed of twice`. The highlighted statement is the second use. Look backwards along that path to find the first one. Remove the duplicate and compile again.

When this happens in a branch, follow every successful path through the join. A shared statement after the join may spend a value already consumed in one arm. Review [resource lifecycles](/docs/resources/#lifecycle).

## When compilation succeeds but a check fails {#after}

| First failing step | What to inspect |
| --- | --- |
| Frozen package check | Match the manifest, lockfile and local dependencies [before changing the graph](/docs/packages/#lock). |
| Source verification | Compare the current bytes to the [original build](/docs/verification/#changed-source). Even an extra comment matters. |
| Scenario run | Compare the expected step with the [observed result](/docs/artifacts/#wrong-result). Check which file the scenario loads. |
| Fiber asset selection | Check the [selected type and invariant](/docs/fiber/#report). Multiple eligible asset types require an explicit choice. |
