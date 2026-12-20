# Cells, witnesses and child calls

A field read has two parts. First choose the right input, output or dependency. Then decode exactly the bytes its schema allows.

## Choose the source {#cells}

`ckb::input::<T>(index)` and `ckb::output::<T>(index)` describe typed transaction views. `ckb::cell_dep_data::<T>(index)` reads fixed fields from a dependency into an immutable local view. Check which code, args and data layout you accept. A matching width alone cannot identify the asset.

Fixed records and arrays of fixed records can be copied into owned values. Rust and generated TypeScript codecs expose their named fields. A copied element keeps its own width when a helper receives it.

## Tell two block hashes apart {#headers}

`creation_header_hash` on an input or CellDep identifies the header that recorded that Cell’s creation. `HeaderDepView.hash` hashes the selected 208-byte packed header. If a signed order names a particular observation, compare the actual header hash with that commitment. A supplied header alone cannot establish that it is the latest one.

## Fill witness fields by name {#codec}

The Rust builder reads the fixed Molecule record layout from entry metadata. Supply values by field name. If the schema declares an eight-byte quantity followed by a 32-byte hash, the declaration determines their order. Try supplying a 31-byte hash. The builder should catch the mismatch before signing, even if the outer buffer has room. Cell data and fixed witness records follow the same width rules.

## Check offsets inside the selected payload {#witnesses}

A fixed record with a length prefix still needs its exact declared width. Bounded witness views can take named or imported `u64` constants as limits. `witness::bytes32` starts from the selected payload. Carry the inner length through helper and IPC calls. A 32-byte read that fits the outer witness may still cross an inner field.

For tagged Type actions, `witness::type_policy_args_blake2b` selects by full Type Script hash and declared tag, then hashes the positional payload. Do not substitute a hash of the whole witness.

## Pick the exact preimage {#hashes}

`hash_pair` takes two 32-byte values in order. `ckb::hash_data_packed` uses the packed data representation. Keep field order and width consistent with the builder. A BIP340 verifier dependency index can use a resolved `u64` constant from 0 through 63.

## Get a result back from a child {#ipc}

Pin the child’s data hash. `u64-output-v1` expects one little-endian integer. `bytes-output-v1:N` expects 1–128 bytes at the declared width. The caller checks the whole stream, its end and the exit code. `pipe_write_packed` sends a canonical owned value. Try a truncated result and one extra byte. Both should fail.
