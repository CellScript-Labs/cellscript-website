# CKB target profiles

Ask how the spending transaction will find the code. A hash of the program and a hash of the code Cell’s Type Script name different things.

## Pin the executable {#data}

Use `ckb` for the exact-data deployment with `hash_type = data2`. Record the hash of the bytes that actually go into the code Cell. Rebuilding from the same source with a different toolchain can change those bytes.

~~~bash
cellc check --target-profile ckb
cellc build --target riscv64-elf --target-profile ckb
~~~

## Follow an upgrade line {#type}

Use `ckb-type-hash` for a Type ID code Cell addressed by `hash_type = type`. Review who can update the code, how to trace the same Type ID and which versions a client accepts. Check each replacement executable independently.

~~~bash
cellc build --target riscv64-elf --target-profile ckb-type-hash
~~~

## Before choosing a live input {#review}

Check the VM version, script args, dependencies, witness placement and occupied capacity. Include the actual input Lock, not just the asset’s Type Script. Test a missing dependency and a wrong hash type. Measure the signed transaction on the target runtime.

## Where Fiber fits {#fiber}

Fiber is a payment network. Its [asset adapter](/docs/fiber/) checks a narrower class of fungible CKB assets. The contract keeps its CKB target profile and the operator installs a separate configuration for the asset.
