# Invariants and ProofPlan

A token supply check can miss an output if it reads the wrong group. First name the Cells that count. Then find the code responsible for checking them.

## Give the rule a scope {#the-core-rule}

This declaration asks for equal sums across the current Type group. `trigger` identifies the occasion. `scope` sets the boundary and `reads` names the views. A bare aggregate target takes the enclosing scope. An explicit view must agree with it.

```cellscript
invariant token_amount_conservation {
    trigger: type_group;
    scope: group;
    reads: group_inputs<Token>.amount, group_outputs<Token>.amount;

    assert_sum(group_outputs<Token>.amount) == assert_sum(group_inputs<Token>.amount);
}
```

## Choose the right set {#scopes}

Use `explicit_entry` for an entry, `lock_group` for a spend guard or `type_group` for an asset policy. Separately choose `selected_cells`, `group` or `transaction`. Checking the two outputs an action selected cannot rule out duplicates in a third output.

## Sums, uniqueness and individual checks {#aggregate-primitives}

`assert_sum` compares totals. `assert_conserved` and `assert_delta` express an unchanged or permitted difference. `assert_distinct` rules out repeated values. `assert_singleton` asks for one. Use a finite `forall` to require a property of every member. A sum of 10 alone cannot exclude a zero-valued output.

```cellscript
invariant positive_outputs {
    trigger: type_group;
    scope: group;
    reads: group_outputs<Token>.amount;

    forall token in group_outputs<Token> {
        require token.amount > 0;
    }
}
```

## Find what actually runs {#inspect-proofplan-output}

Run this at the repository root and open the [same source](/playground/?example=scopedInvariant). Find the entry, the views and the status of its obligations. In this example a raw 16-byte quantity check would read a symbol alongside the amount. The declaration alone cannot enforce the intended sum.

```bash
cargo run --locked --bin cellc -- explain proof \
  examples/language/verification/scoped_invariant.cell \
  --target riscv64-elf \
  --target-profile ckb
```

## Review a missing check {#coverage}

A metadata-only claim needs another enforcement point. Find the selected action, inspect its accepting paths and try a transaction that breaks exactly that claim. If a builder must supply evidence, test both a missing witness and a plausible but incorrect one. Use `cellc check --deny-runtime-obligations` when unresolved obligations should stop the build.
