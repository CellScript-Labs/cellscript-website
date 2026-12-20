# Read a token transfer

A chooses B to receive 25 CELL. Before anyone signs, the wallet must answer two questions. Does the output follow the contract? Does that contract call match what A asked for?

## Find the three roles {#roles}

Open [token.cell in the Playground](/playground/?example=token) and expand `transfer_token` under Actions. The same declaration appears in `examples/token/src/main.cell`. Here it is with the parameters on separate lines.

~~~cellscript
pub action transfer_token(
    input token: Token,
    witness to: Address,
    output next_token: Token,
) {
    consume token;
    create next_token = Token {
        amount: token.amount,
        symbol: token.symbol,
    } with_lock(to)
}
~~~

| Parameter | Where to look | In this payment |
| --- | --- | --- |
| `input token` | Cell spent by the transaction | 25 CELL under A’s Lock |
| `witness to` | Argument supplied to the action | B’s Lock hash |
| `output next_token` | Proposed output | 25 CELL under B’s Lock |

`CELL` is shorthand for the eight stored bytes of `symbol`. A and B stand for Lock hashes. A display symbol alone cannot identify an asset. Check the full Type Script against the intended asset as well.

## Read the body from the output backwards {#fields}

Start at `with_lock(to)`. The output’s Lock hash has to equal the witness argument. Read the two assignments above it. The amount comes from the input, and every byte of the symbol comes from the same input. The caller has no amount argument. This action transfers the whole balance in that Cell.

`consume token;` accounts for the input. The wallet assembles the output that `create` checks. The old Cell is spent and the replacement has a new OutPoint. The [CKB Cell model](https://docs.nervos.org/docs/ckb-fundamentals/cell-model) explains why.

## What if A wants to keep one unit? {#change}

Changing just the output to 24 violates `amount: token.amount`. Returning a second unit as change would require a different rule. For a split, check both recipients, both symbols and the combined amount. Also specify which other Cells the rule covers. See [group invariants](/docs/invariants/#scopes).

For the reverse operation, open `merge` in the same file. An input of 9 and one of 16 can produce 25 only if the symbols match. The guard `b.amount <= U64_MAX - a.amount` checks that the sum fits before addition.

## The last check belongs to the sender {#intent}

In the [transfer exercise](/docs/#first-transfer), choose **Change both**. Both proposals now name C. The output and witness agree, yet the payment would go to someone else. Compare the final Lock with B’s hash from the original request. Reading B back from the proposed witness would repeat the same mistake.

The input Lock separately decides whether the spend is authorized. The wallet also needs to review the actual inputs, change, capacity and fee. Continue with [the native build](/docs/start/) and [check the three roles again in the generated client](/docs/start/#builder).
