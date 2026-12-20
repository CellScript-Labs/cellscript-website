# Spore and RGB++

Both examples ask a narrow question about identity. Change one field at a time to see what the adapter can detect and what still needs the original protocol.

## Follow one Spore {#spore}

In `examples/ecosystem/spore-identity-adapter` the Lock checks one input and one output against a pinned Spore Type Script. Keep the deployment, schema and SDK revision alongside the fixture. Replace the Type with a different one that looks similar. The identity check should reject it. The Spore contract still enforces its own content and transfer rules.

## Keep the RGB++ binding {#rgbpp}

The example in `examples/ecosystem/rgbpp-identity-adapter` checks the selected Rgbpp Lock deployment and preserves the 36 argument bytes. Change the final byte, then try the same arguments against a different deployment. Check both failures.

A SHA-256d Merkle path can connect a leaf to a stated root. It leaves the Bitcoin header chain, confirmations, commitment layout and full RGB++ transaction rules to separate verification. This example supplies no Bitcoin SPV verifier.

## What to save {#reproduce}

Save the script identities, exact deployment dependencies, witness layout, builder revision and the accepted and rejected transactions. Match the rejection to the rule under test. A malformed transaction that fails earlier tells you nothing about the identity check.
