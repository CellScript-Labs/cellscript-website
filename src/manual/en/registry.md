# Publish and verify a package

A source library, a compiled program and a live deployment answer different questions. Choose the record your reader will need before you publish.

## Review the coordinate {#prepare}

In the package directory check the namespace, name, version and included files. Names use 1–64 lowercase letters or digits with internal underscores or hyphens. Check the dry run before asking for approval. To preview a deployable artifact, supply its manifest.

~~~bash
cellc package verify --json
cellc publish --dry-run
cellc publish --artifact-manifest Artifact.toml --dry-run --json
~~~

## Approve the first publication {#authorise}

`cellc publish --authorise` opens a wallet approval for this exact coordinate. Approval resumes publication. The delegated signing key stays in the local operating system’s keychain. Use `--no-open` for a terminal without a browser. If the command stops waiting, check the session before starting over. A completed approval may already be recorded.

## What a release proves {#evidence}

A hash binds particular bytes. A reproducible build needs matching independent reports for the source, toolchain and output. A deployment needs a live code Cell on the Registry’s network. A chain commitment also needs a matching live commitment Cell. Spending either Cell can change the current status without erasing the historical evidence.

When the Registry finishes removing a rejected snapshot, another namespace can reuse the freed space. The removed release remains unavailable. A cleanup still in progress must finish first.

## Use the right client {#consume}

Use `cellc install` for a source dependency. To consume an executable, fetch and verify its bundle and receipt. Select an exact release before making a pin. For a Lock interface see [LS-IDL](/docs/ls-idl/).

~~~bash
cellc artifact fetch acme/vault-lock@1.0.0 --output vault-lock.bundle.json
cellc artifact verify --bundle vault-lock.bundle.json --receipt vault-lock.bundle.json.receipt.json
~~~

## Keep the networks apart {#networks}

The [public Registry](/registry/) uses mainnet evidence. Use the [separate sandbox](https://testnet.registry.cellscript.dev/registry) for Pudge. It has its own records, approvals and service keys. A testnet deployment cannot establish a mainnet address.
