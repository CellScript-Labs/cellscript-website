# Actions and Locks

An action checks a proposed change. Its artifact names the execution context, which Cells the roles refer to and how to find the selected action. A Lock decides whether its protected inputs may be spent.

## Hand over a vault {#replace}

Read `before` as the old vault and `after` as the proposed successor. The recipient replaces the old owner and becomes the Lock target. The balance, Type Script and capacity stay the same.

```cellscript
module tutorial::vault;

resource Vault has store, create, consume, replace, relock, burn {
    owner: Address,
    balance: u64,
}

action handover(
    input before: Vault,
    witness recipient: Address,
    output after: Vault,
) {
    require before.balance > 0;
    replace before -> after {
        data = same except {
            owner = recipient,
        };
        lock = exact(recipient);
        type_script = same;
        capacity = same;
    }
}
```

## Choose the group {#artifact}

Put the following entry in `Cell.toml` for the handover above. A fixed group takes one schema and derives exact role counts. Group-relative positions count within the group. A transaction-absolute binding uses the position in the transaction. With action-defined coverage the action must enforce its own scope.

```toml
[[artifacts]]
name = "handover"
context = { kind = "type-group" }
bindings = "group-relative"
coverage = "fixed-group"
layout = "Vault"
dispatch = "single-entry"
entry = "handover"
```

## Issue, merge and retire {#lifecycle}

These three actions show different output obligations. The merge conserves the combined amount. The issue example only illustrates output construction. A real issuer also needs authority checks. A close has to prove absence using the selected rule.

```cellscript
module tutorial::token_lifecycle;

resource Token has store, create, consume, burn {
    amount: u64,
}

action issue(witness recipient: Address, output issued: Token) {
    fresh issued {
        data { amount = 7, };
        identity = none;
        lock = exact(recipient);
    }
}

action merge(
    input left: Token,
    input right: Token,
    witness recipient: Address,
    output merged: Token,
) {
    pool value_flow {
        inputs { left, right, };
        outputs { merged, };
        data { amount = conserve, };
        lock { merged = exact(recipient), };
    }
}

action close(input token: Token) {
    retire token {
        absence = singleton_type;
    }
}
```

## Pick one action by tag {#dispatch}

`single-entry` goes straight to the selected entry. With `policy-witness-v1`, a tag selects the action and its argument layout. A fixed group keeps one layout and exact counts. Transaction-absolute actions can have distinct role sets. The bundle checker compares the selected action with the actual witness of the complete Type group.

## Where authorisation comes from {#lock-entries}

A `lock` reads `protected` inputs, `lock_args` and `witness` data. Its result is Boolean. Select it in a Lock-group artifact. Comparing a supplied address with a stored address only compares two values. Check the actual signature or the appropriate authorising input separately.
