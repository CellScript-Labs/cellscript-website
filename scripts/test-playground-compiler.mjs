import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { actionEffectFacts } from "../src/lib/effect-facts.mjs";
import {
  compile_metadata_json,
  compile_metadata_json_diagnostics,
  compile_metadata_json_sources,
  initSync,
  version,
  source_language_contract_json,
} from "../public/wasm/cellscript_wasm.js";

// Execute the distributed bundle itself. Native crate tests cannot detect a
// stale browser binary that still admits a removed source API.
initSync({ module: readFileSync(new URL("../public/wasm/cellscript_wasm_bg.wasm", import.meta.url)) });

const moduleName = "browser_byte_contract";
const action = (body) => `module ${moduleName};\npub action inspect() -> u64 {\n${body};\nreturn 0; }`;

function reports(source, edition) {
  return [
    ["single source", JSON.parse(compile_metadata_json(source, edition, undefined))],
    ["diagnostics", JSON.parse(compile_metadata_json_diagnostics(source, edition, undefined))],
    ["source set", JSON.parse(compile_metadata_json_sources(
      JSON.stringify([{ path: "main.cell", source }]), "main.cell", edition, undefined,
    ))],
  ];
}

function accepted(source, edition) {
  const results = reports(source, edition);
  for (const [entrypoint, result] of results) {
    assert.equal(result.error, undefined, `${entrypoint}: ${JSON.stringify(result)}`);
    if (entrypoint !== "single source") assert.equal(result.error_count, 0, JSON.stringify(result));
    const metadata = entrypoint === "single source" ? result : result.metadata;
    assert.equal(metadata?.module, moduleName, entrypoint);
    assert.equal(metadata?.edition, "2027", entrypoint);
    assert.equal(metadata?.actions?.length, 1, entrypoint);
    assert.equal(metadata.metadata_schema_version, 82, entrypoint);
    actionEffectFacts(metadata.actions[0]);
  }
  return results;
}

function rejected(source, edition, expectedMessage) {
  const results = reports(source, edition);
  for (const [entrypoint, result] of results) {
    const message = entrypoint === "single source"
      ? result.error
      : result.diagnostics?.filter((item) => item.severity === "error").map((item) => item.message).join("\n");
    if (entrypoint !== "single source") {
      assert.equal(result.metadata, null, entrypoint);
      assert.ok(result.error_count > 0, `${entrypoint}: ${JSON.stringify(result)}`);
    }
    assert.equal(typeof message, "string", `${entrypoint}: compilation unexpectedly succeeded`);
    assert.match(message, expectedMessage, entrypoint);
  }
  return results;
}

test("distributed source contract matches authoring v18 and Unicode tables", () => {
  const contract = JSON.parse(source_language_contract_json());
  assert.equal(contract.schema, "cellscript-source-language-contract-v1");
  assert.equal(contract.edition, "2027");
  assert.equal(contract.source_semantics, "cellscript-source-semantics-2027-0.33-authoring-v18");
  assert.equal(contract.identifier_unicode_version, "17.0.0");
  assert.equal(contract.max_source_bytes, 1048576);
  assert.equal(contract.compiler_version, version());
});

test("distributed compiler enforces the expression wrapper limit across entrypoints", () => {
  const casts = " as u64".repeat(64);
  accepted(action(`let value = 1${casts}`), "2027");
  rejected(action(`let value = 1${casts} as u64`), "2027", /expression wrapper depth/);
});

test("distributed compiler checks record bindings, enum guards and immutable updates", () => {
  accepted(`module ${moduleName};
    struct Pair { left: u64, right: u64, }
    enum Decision { Accepted(u64), Rejected, }
    fn choose(left: u64, right: u64) -> Decision {
      if and { left > 0, right > 0 } { Decision::Accepted(left) } else { Decision::Rejected }
    }
    pub action inspect(witness amount: u64) {
      let before = new Pair { left: amount, right: 2, };
      let Pair { left, .. } = before;
      require let Decision::Accepted(value) = choose(left: left, right: before.right);
      let expected = new Pair { ..before, right: value, };
      require expected == new Pair { left: amount, right: amount, };
    }`, "2027");
  rejected(`module ${moduleName};
    struct Pair { value: u64, }
    pub action inspect() {
      let before = new Pair { value: 7, };
      let after = new Pair { ..before, wrong: 8, };
    }`, "2027", /unknown field/);
});

test("authoring accepts comments and line breaks within expressions", () => {
  accepted(`module ${moduleName};
    struct Pair { value: u64, }
    fn id<T: fixed_value>(value: T) -> T { value }
    pub action inspect() -> u64 {
      let item = new /* a retained
        comment */
        Pair { value: 7, };
      return id:: // type arguments
        <u64>(item.
        value);
    }`, "2027");
});

test("removed authoring spellings fail in each browser entrypoint", () => {
  rejected("module old; #[named_args] fn choose(value: u64) -> u64 { value }", "2027", /attribute|removed/);
  rejected("module old; lock owner() -> bool { true }", "2027", /omit its return type/);
  rejected("module old; resource Note identity none { tag: u64, }", "2027", /expected/);
  rejected("module old; pub action main() { transition a -> b, c -> d; }", "2027", /one `transition` edge/);
  rejected(
    "module old; enum Choice { One, Two, } pub action main(witness value: Choice) { match value { Choice::One => 1 _ => 0 }; }",
    "2027", /expected `,`/,
  );
  rejected("module old; pub action main() { match true { _ => require true else No }; }", "2027", /inside a match arm block/);
  for (const helper of ["preserve_lock", "preserve_type"]) {
    rejected(`module old; pub resource Coin has store { value: u64, }
      pub action main(input before: Coin, output after: Coin) { std::cell::${helper}(after, before); }`,
    "2027", /unknown stdlib pattern/);
  }
});

test("actual playground worker loads the distributed compiler and compiles an explicit-source entry", async () => {
  const bytes = readFileSync(new URL("../public/wasm/cellscript_wasm_bg.wasm", import.meta.url));
  const artifact = JSON.parse(readFileSync(new URL("../src/data/compiler-artifact.json", import.meta.url), "utf8"));
  const workerSource = readFileSync(new URL("../public/playground-worker.js", import.meta.url), "utf8");
  const browserImport = "/wasm/cellscript_wasm.js";
  assert.equal(workerSource.split(browserImport).length, 2, "one actual browser module import is expected");
  // Adapt only the browser's absolute module URL for Node. The real worker,
  // distributed glue/WASM, asset integrity and contract handshake all execute.
  const source = workerSource.replace(browserImport, new URL("../public/wasm/cellscript_wasm.js", import.meta.url).href);
  let handler;
  let result;
  const self = {
    location: { href: `https://cellscript.test/playground-worker.js?v=${artifact.sha256}` },
    addEventListener(type, callback) { assert.equal(type, "message"); handler = callback; },
    postMessage(message) { result = message; },
  };
  const fetch = async (url) => {
    assert.equal(url, `/wasm/cellscript_wasm_bg.wasm?v=${artifact.sha256}`);
    return new Response(bytes);
  };
  new Function("self", "fetch", "crypto", source)(self, fetch, webcrypto);
  assert.equal(typeof handler, "function");
  await handler({ data: {
    id: 17, type: "compile",
    source: "module worker_contract; pub action verify(witness value: u64) { require value > 0; }",
  } });
  assert.equal(result?.type, "result", JSON.stringify(result));
  assert.equal(result.id, 17);
  assert.equal(result.payload.error_count, 0, JSON.stringify(result));
  assert.equal(result.payload.metadata.module, "worker_contract");
  assert.equal(result.payload.metadata.metadata_schema_version, 82);

  // A consumer from the previous epoch must refuse these same verified bytes.
  const previous = source.replace("authoring-v18", "authoring-v17");
  new Function("self", "fetch", "crypto", previous)(self, fetch, webcrypto);
  await handler({ data: { id: 18, type: "compile", source: "" } });
  assert.equal(result.code, "compiler_source_contract_mismatch");
});

test("compiler download extends only its idle timeout when bytes arrive", async () => {
  const worker = readFileSync(new URL("../public/playground-worker.js", import.meta.url), "utf8")
    .replace("/wasm/cellscript_wasm.js", new URL("../public/wasm/cellscript_wasm.js", import.meta.url).href);
  const timers = new Map();
  const schedule = (fn, ms) => {
    const timer = () => fn();
    timers.set(ms, timer);
    return timer;
  };
  const cancel = (fn) => {
    for (const [ms, scheduled] of timers) if (scheduled === fn) timers.delete(ms);
  };
  let handler;
  let result;
  let body;
  let request;
  const self = {
    location: { href: `https://cellscript.test/playground-worker.js?v=${"a".repeat(64)}` },
    addEventListener(_, callback) { handler = callback; },
    postMessage(message) { result = message; },
  };
  const fetch = async (_, { signal }) => {
    request = signal;
    return new Response(new ReadableStream({ start(controller) { body = controller; } }));
  };
  new Function("self", "fetch", "setTimeout", "clearTimeout", worker)(self, fetch, schedule, cancel);
  for (const expireAt of [12_000, 60_000]) {
    const compile = handler({ data: { id: 1, type: "compile", source: "" } });
    const idle = timers.get(12_000);
    const limit = timers.get(60_000);
    body.enqueue(new Uint8Array([0]));
    await new Promise(resolve => setImmediate(resolve));
    assert.notEqual(timers.get(12_000), idle);
    assert.equal(timers.get(60_000), limit);
    timers.get(expireAt)();
    await compile;
    assert.equal(result.code, "compiler_load_timeout");
    assert.equal(request.aborted, true);
    assert.equal(timers.size, 0);
    body.close();
  }
});

test("distributed v18 compiler executes the shared native authoring corpus", () => {
  const positive = [
    "branch-fresh", "branch-retire", "branch-pool", "branch-pool-many",
    "branch-continue-retire", "branch-retire-consume", "branch-fresh-kernel",
    "branch-unique-retire", "receipt-claim-kernel", "settle-kernel",
    "branch-claim-fresh", "kernel-group-successor", "declared-identity",
    "absolute-fresh", "absolute-pool", "collection-stack-capacity", "named-unsigned-bounds",
    "aggregate-u128-conservation", "delimited-validity", "mutable-values-and-readonly-views",
  ];
  for (const name of positive) {
    const source = readFileSync(new URL(`../../tests/syntax_combo/authoring/${name}.cell`, import.meta.url), "utf8");
    // Test-only JSON supplies the same explicit artifact context as the native
    // fixture runner. No CellScript declaration or policy is reparsed here.
    const context = source.split("\n").find((line) => line.startsWith("// test-artifact: "));
    const inputs = [{ path: "main.cell", source }];
    if (context) {
      const { entry, layout } = JSON.parse(context.slice("// test-artifact: ".length));
      inputs.push({ path: "Cell.toml", source: `[package]
name = "shared-authoring"
version = "0.1.0"
edition = "2027"
cellscript_version = ">=0.40.0-alpha.1"
[[artifacts]]
name = "shared-authoring"
context = { kind = "type-group" }
bindings = "group-relative"
coverage = "fixed-group"
layout = ${JSON.stringify(layout)}
dispatch = "single-entry"
entry = ${JSON.stringify(entry)}
` });
    }
    const result = JSON.parse(compile_metadata_json_sources(JSON.stringify(inputs), "main.cell", "2027", undefined));
    assert.equal(result.error_count, 0, `${name}: ${JSON.stringify(result)}`);
    assert.ok(result.metadata, name);
    assert.equal(result.metadata.metadata_schema_version, 82, name);
    assert.equal(result.metadata.metadata_scope, "cellscript-browser-summary-v1", name);
  }
  for (const [name, message] of [
    ["flow-edge-terminator-reject", /semicolon|`;`|end with/],
    ["postfix-entry-source-reject", /E1032|prefix|postfix/],
    ["implicit-entry-source-reject", /E1032|explicit.*source|explicit.*provenance/],
    ["named-arrow-output-reject", /named Cell outputs|output name: Type/],
    ["fresh-identity-conflict-reject", /fresh rejected|identity/],
    ["named-unsigned-bound-overflow-reject", /exceeds its declared scalar type/],
    ["branch-entry-policy-reject", /every accepting path.*exactly once/],
    ["reserved-mutable-reference-reject", /references are reserved/],
    ["reserved-launch-reject", /launch is reserved/],
    ["unbraced-validity-reject", /validity requires an explicit braced region/],
  ]) {
    const source = readFileSync(new URL(`../../tests/syntax_combo/seeds/${name}.cell`, import.meta.url), "utf8");
    rejected(source, "2027", message);
  }
});

test("distributed builtin numeric-bound errors retain E2111", () => {
  const source = readFileSync(new URL("../../tests/syntax_combo/seeds/builtin-type-bound-reject.cell", import.meta.url), "utf8");
  for (const [entrypoint, result] of rejected(source, "2027", /unsigned integer literal or constant name/)) {
    if (entrypoint !== "single source") {
      assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "E2111"), `${entrypoint}: ${JSON.stringify(result)}`);
    }
  }
});

test("unknown editions reject across all browser compile entrypoints", () => {
  rejected(action("require true"), "2099", /unsupported.*2099.*2027/);
});

test("distributed nested specializations resolve qualified phantom arguments", () => {
  const source = readFileSync(new URL("../../tests/fixtures/nested_qualified_arguments.cell", import.meta.url), "utf8");
  for (const [entrypoint, result] of reports(source, "2027")) {
    assert.equal(result.error, undefined, `${entrypoint}: ${JSON.stringify(result)}`);
    if (entrypoint !== "single source") assert.equal(result.error_count, 0, JSON.stringify(result));
    const metadata = entrypoint === "single source" ? result : result.metadata;
    assert.equal(metadata.module, "nested_qualified_arguments");
  }
  rejected(source.replace("Envelope<nested_qualified_arguments::Value>", "Envelope<Other>"), "2027", /type mismatch/);
});

test("distributed compiler version matches generated example provenance", () => {
  const provenance = JSON.parse(readFileSync(new URL("../src/data/provenance.json", import.meta.url), "utf8"));
  const expected = new Set(Object.values(provenance).map((entry) => entry.compilerVersion));
  assert.equal(expected.size, 1, "generated examples must use one compiler version");
  assert.equal(version(), [...expected][0]);
});

test("the shipped pipe cleanup example describes endpoint lifecycle only", () => {
  const source = readFileSync(new URL("../../examples/language/ckb/multi_step_pipeline.cell", import.meta.url), "utf8");
  for (const edition of ["2027"]) {
    for (const [entrypoint, result] of reports(source, edition)) {
      assert.equal(result.error, undefined, JSON.stringify(result));
      if (entrypoint !== "single source") assert.equal(result.error_count, 0, JSON.stringify(result));
      const metadata = entrypoint === "single source" ? result : result.metadata;
      assert.equal(metadata.actions.length, 1);
      assert.equal(metadata.actions[0].name, "pipe_cleanup");
      assert.deepEqual(actionEffectFacts(metadata.actions[0]), {
        context_reads: [], lifecycle_ops: [], process_ops: ["close", "pipe-create"],
      });
    }
  }
});

test("allocated helper results preserve subsequent context observations", () => {
  const source = `module ${moduleName};
pub resource Token has store { amount: u64 }
collections Work { limits { bytes: 512, allocations: 4 },
  values: Vec<u64> { items: 4 },
}
fn local(view: &Work) -> u64 { return view.values.get(0); }
fn observe() -> u64 { return ckb::input::<Token>(0).data.amount; }
pub action inspect() -> u64 {
  let mut work = Work::new();
  work.values.push(3);
  let value = local(&work);
  require observe() == value;
  return 0;
}`;
  for (const [entrypoint, result] of reports(source, "2027")) {
    assert.equal(result.error, undefined, JSON.stringify(result));
    const metadata = entrypoint === "single source" ? result : result.metadata;
    assert.deepEqual(actionEffectFacts(metadata.actions[0]), {
      context_reads: [{ source: { kind: "input" }, access: "cell-data" }],
      lifecycle_ops: [], process_ops: [],
    });
  }
});

const rawReads = [
  "witness::bytes32(source::input(0), 0)",
  "witness::lock_exact32(source::input(0))",
  "witness::input_type_exact32(source::input(0))",
  "witness::output_type_exact32(source::input(0))",
  "ckb::cell_data_bytes32(source::input(0), 0)",
  "ckb::cell_lock_args32(source::input(0))",
  "ckb::cell_type_args32(source::input(0))",
];
const retiredCalls = [
  "witness::raw(source::input(0))",
  "witness::lock(source::input(0))",
  "witness::input_type(source::input(0))",
  "witness::output_type(source::input(0))",
  "ckb::cell_data_hash_at(source::input(0), 0)",
  "ckb::cell_data_hash(source::input(0))",
  "ckb::cell_lock_args_hash(source::input(0))",
  "ckb::cell_type_args_hash(source::input(0))",
  "ckb::require_cell_lock_args_hash(source::input(0), Hash::zero())",
  "ckb::require_cell_type_args_hash(source::input(0), Hash::zero())",
  "ckb::require_cell_lock_args_prefix_hash(source::input(0), Hash::zero())",
  "ckb::require_cell_type_args_prefix_hash(source::input(0), Hash::zero())",
  "ckb::require_cell_lock_args_suffix_hash(source::input(0), Hash::zero())",
  "ckb::require_cell_type_args_suffix_hash(source::input(0), Hash::zero())",
];
const retiredFields = [
  ["witness::args(0)", "lock"],
  ["witness::args(0)", "input_type"],
  ["witness::args(0)", "output_type"],
  ["ckb::lock_script(source::input(0))", "args_hash"],
  ["ckb::type_script(source::input(0))", "args_hash"],
];

for (const edition of ["2027"]) {
  test(`${edition}: unfinished byte strings and unknown scheduler hints reject`, () => {
    for (const [source, code] of [
      [`module byte_eof;\nconst BYTE: [u8; 1] = b"x`, "E1022"],
      [`module byte_eof;\nconst BYTE: [u8; 1] = b"x${String.fromCharCode(92)}`, "E1023"],
      [`module ${moduleName};\n#[scheduler_hint(paralell)]\npub action inspect() { require true; }`, "E1024"],
    ]) {
      for (const [entrypoint, result] of reports(source, edition)) {
        if (entrypoint === "single source") {
          assert.equal(typeof result.error, "string", JSON.stringify(result));
        } else {
          assert.equal(result.metadata, null, JSON.stringify(result));
          assert.ok(result.diagnostics.some((item) => item.code === code), JSON.stringify(result));
        }
      }
    }
  });
  test(`${edition}: bare named spawn is rejected before browser metadata`, () => {
    const source = action('spawn("hash_checker")');
    for (const [entrypoint, result] of rejected(source, edition, /manifest-bound CellDep spawn/)) {
      if (entrypoint !== "single source") {
        assert.ok(result.diagnostics.some((item) => item.code === "E1021"), JSON.stringify(result));
      }
    }
    accepted(`module ${moduleName};\nfn spawn(value: u64) -> u64 { return value; }\npub action inspect() -> u64 { return spawn(7); }`, edition);
  });
  test(`${edition}: oversized fixed layouts return source diagnostics in the shipped binary`, () => {
    for (const type of ["[u64; 4294967295]", "([u8; 4294967295], u8)"]) {
      const source = `module ${moduleName};\npub action inspect(witness payload: ${type}) { }`;
      for (const [entrypoint, result] of reports(source, edition)) {
        if (entrypoint === "single source") {
          assert.equal(typeof result.error, "string", JSON.stringify(result));
        } else {
          assert.equal(result.metadata, null, JSON.stringify(result));
          assert.ok(result.diagnostics.some((item) => item.code === "E1020"), JSON.stringify(result));
        }
      }
    }
    accepted(`module ${moduleName};\npub action inspect(witness payload: [u8; 32]) { require payload[0] == 7; }`, edition);
  });
  test(`${edition}: same-spelled foreign definitions retain their own facts`, () => {
    const sources = [
      { path: "main.cell", source: "module owner_labels;\npub action send() -> u64 { return a::b::value(); }\npub action local() -> u64 { return a__b::value(); }" },
      { path: "a/b.cell", role: "library", source: "module a::b;\npub fn value() -> u64 { let status = pipe_write(0, 7); return 11; }" },
      { path: "a__b.cell", role: "library", source: "module a__b;\npub fn value() -> u64 { return 22; }" },
    ];
    const report = JSON.parse(compile_metadata_json_sources(JSON.stringify(sources), "main.cell", edition, undefined));
    assert.equal(report.error_count, 0, JSON.stringify(report));
    const send = report.metadata.actions.find((action) => action.name === "send");
    const local = report.metadata.actions.find((action) => action.name === "local");
    assert.deepEqual(actionEffectFacts(send), { context_reads: [], lifecycle_ops: [], process_ops: ["pipe-write"] });
    assert.deepEqual(actionEffectFacts(local), { context_reads: [], lifecycle_ops: [], process_ops: [] });
  });
  test(`${edition}: context and process facts remain independent in the shipped binary`, () => {
    for (const [entrypoint, result] of reports(action("let amount = ckb::cell_capacity(source::input(0));\nlet sent = pipe_write(1, amount);\nrequire sent == 0"), edition)) {
      assert.equal(result.error, undefined, JSON.stringify(result));
      const metadata = entrypoint === "single source" ? result : result.metadata;
      assert.deepEqual(actionEffectFacts(metadata.actions[0]), {
        context_reads: [{ source: { kind: "input" }, access: "capacity" }],
        lifecycle_ops: [], process_ops: ["pipe-write"],
      });
    }
  });
  for (const retired of ["Pure", "ReadOnly", "Creating", "Destroying", "Mutating"]) {
    test(`${edition}: retired declaration rejects: ${retired}`, () => {
      rejected(action("require true").replace("pub action inspect", `#[effect(${retired})]\npub action inspect`), edition, /effect/);
    });
  }
  for (const read of rawReads) {
    test(`${edition}: exact read returns bytes: ${read}`, () => {
      accepted(action(`let value: [u8; 32] = ${read};\nrequire value == value`), edition);
      rejected(action(`let value: Hash = ${read}`), edition, /Hash/);
    });
  }
  for (const read of [
    "ckb::cell_data_hash_field(source::input(0))",
    "ckb::cell_data_blake2b_span(source::input(0), 0, 0)",
  ]) {
    test(`${edition}: actual digest remains Hash: ${read}`, () => {
      accepted(action(`let value: Hash = ${read};\nrequire value == value`), edition);
    });
  }
  test(`${edition}: bytes require explicit Hash construction and serialization`, () => {
    accepted(action('let bytes = b"01234567890123456789012345678901";\nlet value = Hash::from_bytes(bytes);\nrequire value.0 == bytes'), edition);
  });
  test(`${edition}: external delegation still requires a manifest binding`, () => {
    rejected(action("ckb::trusted_exec_cell_dep_u8_args(0, Hash::zero(), 0, 0, 0, 0, 0)"), edition, /no exact Cell.toml binding/);
  });
  test(`${edition}: trusted and undeclared delegation cannot be mixed`, () => {
    rejected(action("ckb::trusted_exec_cell_dep_u8_args(0, Hash::zero(), 0, 0, 0, 0, 0);\nckb::exec_cell_dep_u8_args(0, 0, 0, 0, 0, 0)"), edition, /mixes trusted and undeclared exec delegation/);
  });
  for (const call of retiredCalls) {
    test(`${edition}: retired call is rejected: ${call}`, () => {
      rejected(action(`let value = ${call}`), edition, /removed legacy byte-buffer API/);
    });
  }
  for (const [base, field] of retiredFields) {
    test(`${edition}: retired field is rejected: ${base}.${field}`, () => {
      rejected(action(`let view = ${base};\nlet value = view.${field}`), edition, /removed legacy byte-buffer field/);
    });
  }
}

test("the distributed compiler requires a fixed verifier data hash for BIP340", () => {
  const source = `module ${moduleName};
private const VERIFIER: Hash = Hash::from_bytes(b"01234567890123456789012345678901");
pub action verify(witness message: Hash, witness key: [u8; 32], witness signature: [u8; 64]) -> bool {
    verifier::btc::bip340::require_signature_from_cell_dep(0, VERIFIER, message, key, signature);
    true
}`;
  accepted(source, "2027");
  rejected(source.replace("0, VERIFIER,", "0,"), "2027", /require_signature_from_cell_dep expects 5 arguments/);
  rejected(source.replace("0, VERIFIER,", "0, message,"), "2027", /must be a compile-time hash/);
  const implicit = source.replace("require_signature_from_cell_dep(0, ", "require_signature(");
  accepted(implicit, "2027");
  rejected(implicit.replace("VERIFIER, message", "message"), "2027", /require_signature expects 4 arguments/);
});

test("a conversion must take its field value from the input on every successful path", () => {
  const source = `module ${moduleName};
    pub resource Token has store, consume, burn { amount: u64, }
    pub resource Spare has store, create { amount: u64, }
    pub action wrap(input t: Token, witness choice: bool) {
      let amount = t.amount;
      consume t;
      create Spare { amount: if choice { amount } else { t.amount } };
    }`;
  accepted(source, "2027");
  rejected(source.replace("else { t.amount }", "else { 0 }"), "2027", /without a successor output/);
});

test("the distributed compiler reserves isize even for a literal cast", () => {
  rejected(action("let value = 0 as isize"), "2027", /unsupported numeric cast from u64 to isize/);
});

test("source labels never acquire verifier or PIPE contracts in distributed metadata", () => {
  for (const name of [
    "__novaseal_bip340_require_signature",
    "__novaseal_bip340_require_signature_from_cell_dep",
    "__zk_require_transition", "__ckb_pipe", "__ckb_sighash_all",
  ]) {
    const source = `module ${moduleName};
fn ${name}(value: u64) -> u64 { return 77; }
pub action inspect() -> u64 { return ${moduleName}::${name}(5); }`;
    for (const edition of ["2027"]) {
      for (const [entrypoint, result] of accepted(source, edition)) {
        const metadata = entrypoint === "single source" ? result : result.metadata;
        const facts = actionEffectFacts(metadata.actions[0]);
        assert.deepEqual(facts.context_reads, [], name);
        assert.deepEqual(facts.lifecycle_ops, [], name);
        assert.deepEqual(facts.process_ops, [], name);
        assert.deepEqual(metadata.runtime.zk_verifiers, [], name);
      }
    }
  }
});


const groupSuccessor = `module ${moduleName};
pub resource Token has store, replace, relock { amount: u64 }
pub action retain(
        input before: Token,
        witness recipient: ScriptHash,
        output after: Token,
    ) {
        let observed = before.amount;
        require observed > 0;
        replace before -> after {
            data = same;
            lock = exact_hash(recipient);
            type_script = same;
            capacity = same;
        }
    }`;

test("distributed compiler accepts the unified group action and successor grammar", () => {
  const manifest = `[package]
name = "browser-group"
version = "0.1.0"
edition = "2027"

[[artifacts]]
name = "retain"
context = { kind = "type-group" }
bindings = "group-relative"
coverage = "fixed-group"
layout = "Token"
dispatch = "single-entry"
entry = "retain"
`;
  const result = JSON.parse(compile_metadata_json_sources(
    JSON.stringify([{ path: "main.cell", source: groupSuccessor }, { path: "Cell.toml", source: manifest }]),
    "main.cell", "2027", undefined,
  ));
  assert.equal(result.error_count, 0, JSON.stringify(result));
  assert.equal(result.metadata.actions[0].name, "retain");
  const manualManifest = manifest
    .replace('bindings = "group-relative"', 'bindings = "transaction-absolute"')
    .replace('coverage = "fixed-group"', 'coverage = "action-defined"')
    .replace('layout = "Token"\n', "");
  const manual = JSON.parse(compile_metadata_json_sources(
    JSON.stringify([{ path: "main.cell", source: groupSuccessor }, { path: "Cell.toml", source: manualManifest }]),
    "main.cell", "2027", undefined,
  ));
  assert.equal(manual.error_count, 0, JSON.stringify(manual));
  assert.equal(manual.metadata.actions[0].name, "retain");
  const exampleSource = (path) => readFileSync(new URL(`../../examples/semantic-foundation-2027/${path}`, import.meta.url), "utf8");
  const packaged = JSON.parse(compile_metadata_json_sources(
    JSON.stringify(["src/main.cell", "Cell.toml"].map((path) => ({ path, source: exampleSource(path) }))),
    "src/main.cell", "2027", undefined,
  ));
  assert.equal(packaged.error_count, 0, JSON.stringify(packaged));
  assert.equal(packaged.metadata.actions[0].name, "transfer");
  accepted(groupSuccessor, "2027");
});

test("distributed compiler rejects retired group condition and relation spellings", () => {
  for (const [source, diagnostic] of [
    [groupSuccessor.replace("pub action retain(", "type_script retain("), /type_script|unexpected/],
    [groupSuccessor.replace("input before: Token,", "entry before: Token,"), /expected ':'|unsupported.*entry/],
    [groupSuccessor.replace("require observed > 0;", "verify { enforce observed > 0 }"), /verify|enforce|statement|expected/],
    [groupSuccessor.replace("type_script = same;", "identity = same;"), /identity|type_script/],
    [groupSuccessor.replace("lock = exact_hash", "lock_script = exact_hash"), /lock_script|lock/],
    [groupSuccessor.replace("capacity = same;", "capacity = same;\ncardinality = one_to_one;"), /cardinality/],
  ]) rejected(source, "2027", diagnostic);
});

test("distributed successor checks keep Type Script, Lock and capacity explicit", () => {
  for (const treatment of ["type_script = same;", "capacity = same;", "lock = exact_hash(recipient);"]) {
    rejected(groupSuccessor.replace(treatment, ""), "2027", /missing|must state/);
  }
  rejected(groupSuccessor.replace("recipient: ScriptHash", "recipient: Address"), "2027", /ScriptHash/);
});

test("distributed Lock group uses the ordinary lock and require grammar", () => {
  const source = `module ${moduleName};
pub resource Wallet has store { amount: u64 }
pub lock permit(protected wallet: Wallet) {
        let amount = wallet.amount;
        if amount > 0 { require amount == 7; } else { require false; }
        true
    }`;
  for (const [entrypoint, result] of reports(source, "2027")) {
    assert.equal(result.error, undefined, `${entrypoint}: ${JSON.stringify(result)}`);
    if (entrypoint !== "single source") assert.equal(result.error_count, 0, JSON.stringify(result));
    const metadata = entrypoint === "single source" ? result : result.metadata;
    assert.equal(metadata.metadata_schema_version, 82, entrypoint);
    assert.equal(metadata.module, moduleName, entrypoint);
    assert.equal(metadata.metadata_scope, "cellscript-browser-summary-v1", entrypoint);
    assert.deepEqual(metadata.actions, [], entrypoint);
  }
  rejected(source.replace("wallet.amount", "wallet.absent"), "2027", /absent|unknown field/);
  rejected(source.replace("lock permit", "lock_script permit"), "2027", /E1032|declaration was removed/);

  // The same source fixture is checked by the native Lock artifact owners.
  // Select the group explicitly; a declaration alone supplies no group proof.
  const shared = readFileSync(new URL("../../tests/syntax_combo/authoring/lock-artifact.cell", import.meta.url), "utf8");
  const manifest = `[package]
name = "browser-lock"
version = "0.1.0"
edition = "2027"
cellscript_version = ">=0.40.0-alpha.1"

[[artifacts]]
name = "vault-lock"
context = { kind = "lock-group" }
bindings = "group-relative"
coverage = "authorization-only"
dispatch = "single-entry"
entry = "unlock"
`;
  const selected = JSON.parse(compile_metadata_json_sources(
    JSON.stringify([{ path: "main.cell", source: shared }, { path: "Cell.toml", source: manifest }]),
    "main.cell", "2027", undefined,
  ));
  assert.equal(selected.error_count, 0, JSON.stringify(selected));
  assert.equal(selected.metadata.module, "lock_artifacts");
  assert.deepEqual(selected.metadata.actions, []);
});

test("the transfer walkthrough and three repairs match the shipped token source", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const source = read("../../examples/token.cell");
  assert.equal(source, read("../../examples/token/src/main.cell"));
  const walkthrough = read("../src/manual/en/transfer.md");
  const excerpt = walkthrough.match(/~~~cellscript\n([\s\S]+?)\n~~~/)?.[1];
  assert.ok(excerpt);
  const original = source.match(/^pub action transfer_token\([\s\S]+?^}/m)?.[0];
  assert.ok(original);
  const normalize = (value) => value.replace(/\s+/g, "").replace(",)", ")");
  assert.equal(normalize(excerpt), normalize(original));
  for (const [name, result] of reports(source.replace(original, excerpt), "2027")) {
    const metadata = name === "single source" ? result : result.metadata;
    assert.deepEqual(metadata.actions.map(({ name }) => name), ["mint_with_authority", "transfer_token", "burn", "merge"]);
  }
  const repairs = [
    ["consume token;", "consume token", /end this statement or policy clause/],
    ["amount: token.amount,", "amount: token.symbol,", /expected U64, found Array\(U8, 8\)/],
    ["consume token;", "consume token;\n    consume token;", /disposed of twice/],
  ];
  for (const [before, after, message] of repairs) {
    const broken = source.replace(original, original.replace(before, after));
    rejected(broken, "2027", message);
    for (const locale of ["zh", "en"]) {
      assert.match(read("../src/manual/" + locale + "/diagnostics.md"), message);
    }
  }
});

// Exercise the UI's real source workspaces; TypeScript stripping is test setup.
test("every shipped example workspace compiles with its original module graph", async () => {
  const siteUrl = new URL("../src/data/site.ts", import.meta.url);
  const script = ts.transpileModule(readFileSync(siteUrl, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replaceAll("import.meta.url", JSON.stringify(siteUrl.href));
  const version = JSON.parse(source_language_contract_json()).compiler_version;
  const examples = JSON.parse(readFileSync(new URL("../src/data/provenance.json", import.meta.url), "utf8"));
  for (const record of Object.values(examples)) assert.equal(record.compilerVersion, version);
  const { exampleWorkspaces } = await import(`data:text/javascript;base64,${Buffer.from(script).toString("base64")}`);
  assert.equal(Object.keys(exampleWorkspaces).length, 18);
  for (const [name, files] of Object.entries(exampleWorkspaces)) {
    const entry = files.find((file) => file.role === "entry");
    const sources = files.map((file) => ({ ...file, role: file.role === "entry" ? "entry" : "library" }));
    const result = JSON.parse(compile_metadata_json_sources(JSON.stringify(sources), entry.path, "2027", undefined));
    assert.equal(result.error_count, 0, `${name}: ${JSON.stringify(result)}`);
    assert.equal(result.metadata.metadata_scope, "cellscript-browser-summary-v1", name);
    assert.equal(result.metadata.verified_lowering_record, undefined, name);
  }
});

test("authoring v18 admits bounded pairs and integer patterns in the distributed compiler", () => {
  const source = `module ${moduleName};
const HEADER: u64 = 2;
pub action inspect(witness start: u64, witness size: u64, witness expected: Hash) -> u64 {
    let word: [u8; HEADER + 2] = b"data";
    require ckb::transaction_blake2b_personalized([(start, size)], word, b"", b"cs-cpc-auth-v1") == expected;
    return match start { 0 => 1, 1 => 2, _ => 3, };
}`;
  const results = accepted(source, "2027");
  for (const [route, result] of results) {
    const metadata = route === "single source" ? result : result.metadata;
    for (const key of ["shared_contention", "touches_shared", "parallelizable"]) {
      assert.equal(JSON.stringify(metadata).includes(`"${key}"`), false);
    }
  }
  rejected(source.replace("pub action", "public action"), "2027", /public|visibility/);
  rejected(source.replace("pub action", "pub resource Pool has store, replace contention(shared) { value: u64, }\npub action"), "2027", /contention|expected/);
  rejected(source.replace("[(start, size)]", "[start], [size]"), "2027", /offset, length.*pairs/);
});

test("packed transaction frames validate every tag without exporting native signing sites", () => {
  const source = `module ${moduleName};
pub action inspect(witness expected: Hash) {
    require ckb::transaction_blake2b_personalized(
        [(0, 1, "raw"), (1, 0, "u32-le"), (1, 1, "u64-le")],
        b"prefix", b"", b"domain",
    ) == expected;
}`;
  for (const [route, report] of accepted(source, "2027")) {
    const metadata = route === "single source" ? report : report.metadata;
    assert.equal(metadata.metadata_scope, "cellscript-browser-summary-v1");
    assert.equal(metadata.runtime.signing_transcripts, undefined);
  }
  rejected(source.replace('"u32-le"', '"u16-le"'), "2027", /literal raw, u32-le or u64-le/);
  rejected(source.replace('(0, 1, "raw")', '(0, 1)'), "2027", /pairs or personalized triples/);
});

test("unsigned constants fail at their declaration even when unused", () => {
  for (const value of ["0 as u8", "255 + 1 - 1"]) {
    const source = `module ${moduleName};\nconst TAG: u8 = ${value};\npub action verify() {}`;
    const results = rejected(source, "2027", /declared width|declared scalar type/);
    for (const [route, result] of results.slice(1)) {
      assert.equal(result.diagnostics[0].code, "E2111", route);
    }
  }
  accepted(`module ${moduleName}; const TAG: u8 = 7; pub action verify() { require TAG == 7; }`, "2027");
});

test("raw transaction hashing accepts no arguments and exposes no browser signing evidence", () => {
  const source = `module ${moduleName};
pub action inspect(witness expected: Hash) {
    require ckb::raw_transaction_hash_without_cell_deps() == expected;
}`;
  for (const [route, report] of accepted(source, "2027")) {
    const metadata = route === "single source" ? report : report.metadata;
    assert.equal(metadata.metadata_scope, "cellscript-browser-summary-v1");
    assert.equal(metadata.runtime.signing_transcripts, undefined);
  }
  rejected(source.replace("deps()", "deps(1)"), "2027", /argument|parameter|expects/);
});

test("authoring v18 requires kernel capabilities and a destruction policy", () => {
  const source = `module ${moduleName};
    pub resource Token has consume, burn { amount: u64, }
    pub action close(input token: Token) { destroy_singleton_type(token); }`;
  accepted(source, "2027");
  rejected(source.replace("consume, burn", "destroy"), "2027", /consume \+ burn/);
  rejected(source.replace("destroy_singleton_type(token)", "consume token"), "2027", /without a successor output/);
  rejected(source.replace("destroy_singleton_type(token)", "destroy token"), "2027", /explicit destruction policy/);
});
