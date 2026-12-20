# Connect a token to Fiber

Can the two parties pay each other with just an amount? Start there. A token can have strict rules for issuance and still be simple to transfer.

## Pick an asset {#assets}

Open [the seven examples](/fiber/#assets) in `examples/fiber`. Each moves the decisions about supply outside an ordinary channel payment.

| File | What to check |
| --- | --- |
| `ordinary_fungible.cell` | Which owner or signing group can change supply? |
| `fixed_supply.cell` | Can the initial issuance be repeated? |
| `governed_supply_cap.cell` | Who approves a change to the cap? |
| `reserve_compliance.cell` | What must back newly issued units? |
| `wrapped_bridge.cell` | Which policy handles deposits and redemptions? |
| `multi_asset.cell` | Which asset is going into this channel? |
| `type_id_upgradeable.cell` | Who controls the code Cell identified by Type ID? |

An NFT needs an identity per item. A balance that grows automatically, a confidential amount or a transfer requiring a fresh oracle, callback or identity check also falls outside this adapter.

## Run the offline check {#check}

From the repository root, build the adapter and check a single token. In the second command that uses `check`, select `FiberUsd` explicitly. A package with multiple candidates needs a name. The check writes no node configuration.

~~~bash
cargo build --locked -p cellscript-fiber-adapter --bin cellscript-fiber
./target/debug/cellscript-fiber check examples/fiber/ordinary_fungible.cell
./target/debug/cellscript-fiber check examples/fiber/multi_asset.cell --asset FiberUsd
~~~

## Read the compatibility report {#report}

Compare the two JSON results. The adapter selects one conservation rule and one quantity field for each asset. Try the last check again without `--asset FiberUsd`. Two eligible invariants remain. The tool stops and names both, so it cannot silently choose a currency.

| Field | Ordinary token | Selected dollar token |
| --- | --- | --- |
| `selected_type` | `FiberToken` | `FiberUsd` |
| `selected_invariant` | `quantity_conservation` | `usd_conservation` |
| `selected_field` | `quantity` | `quantity` |
| `amount_width_bytes` | 16 | 16 |
| `payload_required` | `false` | `false` |

Follow `quantity_conservation` in `ordinary_fungible.cell`. It adds quantities across the full Type group. For an ordinary transfer, group balances of 8 and 5 can become 5 and 8. Both totals are 13. Changing the last 8 to 9 creates a surplus of one. The same sum check cannot tell you who should receive it.

In the [payment example](/fiber/), three channel payments change the split before closing. Fiber tracks the agreed split. The on-chain asset rule checks the group when the asset Cells are spent. This local report alone tells you nothing about a running node’s asset list or channel liquidity.

## What moves through a channel {#amount}

The asset Cell holds exactly one 16-byte little-endian `u128`. With no supply authority present, the full Type group must have inputs and outputs whose totals match. A 32-byte argument identifies the Lock hash of an authority input. A leading `0x01` followed by 32 bytes identifies its Type hash instead. Arithmetic and data length checks apply in either case.

Keep extra state and issuance policy in separate Cells. A payment must work without extra action data, a required companion Cell or a fixed output slot.

## Match the deployed token {#enable}

Save the descriptor and ELF with `check --output` and `--artifact-output`. On a local chain, deploy the exact program, record its dependencies and issue a test asset. Supply the genesis hash, deployment manifest and live asset OutPoint. The automatic acceptance amount below is an example for that test.

`enable` checks deployed code, dependencies and the actual asset. `configure` generates the same configuration without contacting Fiber. Review `compatibility.json`, `udt-config.json`, `fiber-udt-overlay.yml` and `registration.json` in the reported directory.

~~~bash
./target/debug/cellscript-fiber enable examples/fiber/ordinary_fungible.cell \
  --auto-accept 100000000 --ckb-revision "$GENESIS_HASH" \
  --deployment-manifest "$DEPLOYMENT" --asset-cell "$ASSET_OUTPOINT"
~~~

## Check the running node {#node}

Set `REPORT` to the generated `compatibility.json`. Write a separate configuration first. This operation replaces the entire `ckb.udt_whitelist`. Review every asset in that list. Install the reviewed file and restart your local test node before running the second command. `doctor` checks the reported configuration and signed network announcement through a trusted local endpoint.

~~~bash
./target/debug/cellscript-fiber materialize-config fnn.yml "$REPORT" --output fnn.test.yml
./target/debug/cellscript-fiber doctor "$REPORT" --fiber-rpc http://127.0.0.1:8227
~~~

## Verify the full trip {#accept}

Try a direct payment, a routed payment, a cooperative close and a forced close with a pending transfer. Check the watchtower result and the final wallet outputs. For `accept`, pass the generated matrix with its `--compatibility-report`, `--registration-report`, `--topology-report` and `--evidence-root`. A local announcement alone cannot show that a payment arrived. Next, [trace the two-channel exchange](/docs/fiber-exchange/).
