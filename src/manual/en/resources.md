# Resources and Cell effects

If a transfer takes two inputs and produces one output, account for both inputs on every path that can succeed. A successful branch cannot leave the second coin on the table.

## Read first, then spend {#linear-values}

An `input` gives the action responsibility for a Cell. A `read` parameter reads a dependency. A `borrow` creates a temporary view. End the borrow before consuming the value. The fragment assumes a helper named `positive`.

```cellscript
borrow token as view {
    require view.amount > 0;
    require positive(view);
}
consume token;
```

## Choose the effect {#lifecycle}

- `consume` accounts for an input. `create` constrains a proposed output and its Lock. The wallet still has to build that output.
- `replace` ties one successor to its predecessor. State how the data, Lock, Type Script and capacity change.
- `fresh` and `retire` make the beginning and end of an identity explicit. Retirement includes the rule that excludes a prohibited successor.
- `pool` groups several inputs and outputs so a conserved amount can move across them.

## Give a transition a name {#flow}

The following graph refers to one field, `state`. A transition names one edge at a time. The action still checks the values and authorisation for that edge. See [the vesting schedule](/playground/?example=vesting).

```cellscript
flow GrantFlow for VestingGrant.state {
    Granted -> Claimable by unlock_grant;
    Claimable -> FullyClaimed by claim_vested;
}
```

## A continuing identity {#identity}

Two objects can use the same Type Script. If a resource has its own identity, check that identity independently. A successor can keep the same Type Script yet carry the wrong object ID. Try the [identity example](/playground/?example=identityLifecycle) and compare the creation and destruction branches.

## Pay against a receipt {#receipts}

A receipt names an obligation. When redeeming it, check who may claim, which output pays them and what prevents a second claim. In a batch, check both the maximum count and each item’s final disposition. A shared read never grants another right to spend.
