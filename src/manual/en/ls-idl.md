# LS-IDL for Lock Scripts

A wallet needs to know how to encode a witness for a particular Lock. LS-IDL binds that description to the deployed bytes. Even a final newline in the JSON changes its digest.

## Freeze the exact bytes {#validate}

Finish `idl.json` before binding. Keep the original byte order, spacing and newline. If validation fails, repair the document and start again from a clean executable.

```bash
cellc artifact ls-idl validate --idl idl.json --json
```

## Bind once {#bind}

The bound file contains the executable followed by SHA-256 of the raw IDL. Recalculate the deployment identity from the resulting file. Deploying the original executable would leave out the commitment.

```bash
cellc artifact ls-idl bind \
  --idl idl.json \
  --executable build/demo-lock \
  --output build/demo-lock.ls-idl \
  --json
```

## Prepare the Registry submission {#bundle}

Use `cellc artifact ls-idl bundle` with the bound executable, the original IDL, the source revision and the actual toolchain. Inspect the generated `Artifact.toml`. After publication, record deployment evidence for the bound bytes on the intended network.

```bash
cellc publish \
  --artifact-manifest Artifact.toml \
  --dry-run \
  --json
```

## Find the matching interface {#fetch}

Use the actual script identity. This example assumes `data1` on mainnet. Compare the downloaded bytes with the original. If they differ, check the network and hash type before reformatting anything. You can also use the [LS-IDL lookup](/registry/LS-IDL).

~~~bash
cellc artifact ls-idl fetch --code-hash "$CODE_HASH" --hash-type data1 --network mainnet --output fetched-idl.json --json
cmp idl.json fetched-idl.json
~~~
