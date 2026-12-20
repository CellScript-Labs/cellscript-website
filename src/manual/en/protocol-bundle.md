# ProtocolBundle

Two scripts can inspect the same output without calling each other. ProtocolBundle keeps the claims made by each script attached to one proposed transaction.

## Bring three identities per participant {#identities}

For a token transfer, start with the asset Type and the input Lock. For each participant, record the checked program and selected entry, its deployment on a particular network, and the full script with its actual args. Two outputs can share code and still belong to different script groups.

A `CellDep` supplies code or data. To make a group validate the transaction you must also place the script on the appropriate inputs or outputs. Running a child program is a [different operation](/docs/transaction-data/#ipc).

## Map two readers to one output {#roles}

Use [the four work-order outputs](/docs/recipe/#outputs). In a closed role for `AssignmentSummary`, `summarize` provides output 1. Give that Cell claim `exclusive` access. Both `advance` and `assign` use `shared-read` at the same index. The three entries must agree on the exact Molecule type name and schema hash.

A second copy of the summary at output 4 would give a reader a different slot. Pointing both readers at output 1 but marking a reader as another owner also conflicts. Check the physical location and access mode separately. For a witness field the writer uses `exclusive-write`.

Keep the transaction arrays in CKB order. Moving local evidence files changes their paths. Reordering outputs changes the resolved bundle and its `bundle_hash`.

## Check a proposed transaction offline {#check}

Prepare each artifact with its ABI and evidence. In the bundle input name the shared transaction, each script’s roles and every claim on an input, output or witness field. A closed role names one producer, the readers, the exact schema and the shared slot. Supply the bundle file from your builder.

~~~bash
cellc protocol bundle check protocol-bundle.json --output build/protocol-bundle.report.json --json
~~~

## Read the report before signing {#report}

Check for `status` equal to `ok` and an empty `conflicts` list. Look for a transaction validation result for each artifact. On a conflict, use `code` to identify the rule, `key` to locate the shared slot and `artifacts` to find the participants. For example, `PB206` can point to incompatible capacity requirements. Reconcile the output and the claims, then rerun the check.

The offline check can succeed while a chosen input has already been spent. Before requesting a signature, resolve the live inputs and dependencies against the same network and transaction. When an input has changed, [rebuild the proposal](/docs/recovery/#retry) and compare it with the original request.

## Choose a participant at build time {#open}

Use an exact handle for a known deployment. A compatible-open handle allows a choice under a declared policy. Check the interface, approved artifact, deployment, actual script, role and the party with permission to spend. The generated `openHandleWitnessFromCheckedBundle` reads the checked selection. Bind it before signing. Any later witness change needs fresh checks and signatures.

~~~bash
cellc protocol bundle check bundle.json --open-admission open.json --output report.json --json
~~~

## Hand the exact bytes to a wallet {#wallet}

In the generated TypeScript client, pass the checked participants to `prepare`. Hand the resulting request to the external signer. The following fragment resumes with the wallet’s signed result. Check the network and genesis, actual live Cells, fees, capacity and final script group positions before submission.

~~~typescript
const client = builder.createProtocolBundleClient(runtime);
const flow = await client.prepare(bundleInput, [artifact, authArtifact]);
const request = client.signingRequest(flow.prepared);
const signed = await client.resumeSigned(flow.prepared, signedTransaction);
const accepted = await client.acceptSigned(signed);
~~~

## Follow the transaction afterwards {#confirmation}

The SDK separates dry run, submission and confirmation. Keep the signed bytes and the transaction hash together. Check canonical inclusion at the required depth, then recheck if the tip changes. A depth receipt describes a particular observation. Automatic live Cell selection and a separate measured cycle count per group remain outside this flow.
