# A private counter

The count is public. The secret that authorises one increment stays with its owner. The example under examples/zk checks that specific statement.

## One action, two verifier choices {#counter}

The local VM example selects Groth16 or compact PLONK/KZG in the package. Each policy pins the proof format, verifier and verification key. The parent action is identical. A different statement, such as a payment, needs its own circuit and policy.

~~~cellscript
action increment(witness proof: ZkProof<CounterIncrement>) {
    zk::require_valid(proof);
}
~~~

## Freeze the proposed change first {#bind}

The statement includes the old and new Cell data, the current Type Script hash, the spent OutPoint and the raw transaction hash. A fee or output edit can change the transaction hash. Rebuild the statement and proof after any such change.

## Change several counters together {#set}

The separate counter-set example covers one to four independently owned counters. Freeze the shared transaction once, then collect one proof per counter. Keep the correspondence between each protected input and successor.

## Test the rejection cases {#testing}

Use `examples/zk/counter-set.ts` for the set and `examples/zk/plonkish-lock/counter` for the verifier comparison. Try a stale proof, a different Type Script and a changed witness. Record which check rejected each case. A successful local run applies to those exact keys, policies and programs.
