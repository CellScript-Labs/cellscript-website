# Compose actions with Recipe

A maintenance order has ten units left. One team takes four and another takes six. Three contracts need to agree on that split, but the transaction should contain only one summary.

## Draw the two ranges {#work-order}

In `examples/recipe-work-order`, order 21 starts at revision zero. One transaction advances it to revision one, writes an `AssignmentSummary` and creates two assignment Cells. The end of each interval is excluded. Unit 4 belongs only to the second team.

| Team | First unit | End, excluded | Count
| --- | ---: | ---: | ---:
| A | 0 | 4 | 4
| B | 4 | 10 | 6

## Name the results before choosing outputs {#actions}

`split-work` requires `advance` and `allocate`. Inside `allocate`, `summarize` produces the shared result and `assign` consumes the allocation plan. Both `advance` and `assign` read the same summary at output 1. The action tree describes who needs what. Dependencies determine which values can be resolved first.

## Locate the four outputs {#outputs}

Read the settlement path in `examples/recipe-work-order/src/main.cell`. Start with the transaction indexes in `ckb::output`. In this fixture, `advance` reads an existing order, so the branch for creating an order with zero inputs does not apply.

| Output | Data | Check |
| --- | --- | --- |
| 0 | `WorkOrder` | Order 21 advances one revision, keeps ten units and marks ten assigned. |
| 1 | `AssignmentSummary` | Order 21, revision 1, cut 4, total 10. |
| 2 | First `Assignment` | Team 1 takes units 0 through 3. |
| 3 | Second `Assignment` | Team 2 takes units 4 through 9. |

Follow `has_linked_summary(0)` in `advance` and `has_linked_summary(2)` in `assign`. Each compares the Type hash of output 1 with the 32-byte Type arguments of its own output. Copying the same data into a Cell with a different Type hash would break that link.

Try exchanging outputs 2 and 3 on paper. The count and total still match. Now `first.team` is 2 where `assign` requires 1. That is why the [bundle’s physical indexes](/docs/protocol-bundle/#roles) matter.

## Share a read, split an amount {#sharing}

Give the result a producer, a schema and named readers. The planner matches each reader to the same physical output. It can also bind a Lock and Type to one input. Amounts are different. The first four units are unavailable to a second allocation. A calculated intermediate amount only becomes a Cell when the plan assigns it an output role.

## Break the plan on purpose {#errors}

Change the second start to 3 and the ranges overlap. Remove `summarize` and both readers lose a required result. Set the ceiling to 9 and the requested quantity cannot fit. Conflicting exact capacity requirements produce `PB206`. An opaque amount leaves the affected output unknown. Treat it as unresolved, never as zero.

## Use the same idea for payments {#settlement}

A swap can promise a payout that the wallet action reads. Put both claims on one output. Domain pricing still determines the amount. The planner resolves the roles into a [ProtocolBundle](/docs/protocol-bundle/). Wallet signing and final transaction checks follow. Try this with a [withdrawal and redeposit](/docs/settlement/#migration).
