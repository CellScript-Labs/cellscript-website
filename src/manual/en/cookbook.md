# Contract cookbook

Start with the change you need. Each example below names what the contract has to preserve and one mistake worth testing.

## Transfer all units {#transfer}

The [token contract](/playground/?example=token) copies both the amount and the symbol. Changing only the symbol should fail. The input Lock is responsible for permission to spend.

~~~cellscript
action transfer_token(input token: Token, witness to: Address, output next_token: Token) {
    consume token;
    create next_token = Token {
        amount: token.amount,
        symbol: token.symbol,
    } with_lock(to)
}
~~~

## Issue up to a cap {#issue}

In `mint_with_authority`, check the requested amount against the unused allowance before adding. Require the successor authority to keep its symbol and cap. Test the last permitted unit and the first unit over the cap. A new asset with a lasting identity also needs a [creation policy](/playground/?example=ckbTypeIdCreate).

## Empty or retire a vault {#close}

A zero balance can leave the vault usable. Retirement ends its identity. For a continuing vault write [a replacement](/docs/actions/#replace) and keep the owner and Lock where required. For retirement try submitting a second output that quietly keeps the identity alive.

## Bind the spender {#lock}

Read the expected owner from the executing script’s arguments. A value supplied in a witness can name anyone. Check the signature over the required message with the authorised verifier. In a dependency search, bound the search and pin the expected data hash. For BIP340, bind the exact verifier dependency before calling it.

## Check a short Merkle path {#merkle}

A Merkle proof ties a leaf to a root. Check the root’s origin separately. A matching hash alone says nothing about chain finality. See [the RGB++ example](/docs/interop/#rgbpp).

~~~cellscript
ckb::require_sha256d_merkle_root(
    leaf, siblings, 12, leaf_index, expected_root,
)
~~~

## Put several actions together {#plan}

A contract recipe here is a writing example. For a transaction assembled from several named actions, use [Recipe](/docs/recipe/). Start with the two assignments that split a ten-unit work order. Change one endpoint so the ranges overlap and see why the plan must fail.
