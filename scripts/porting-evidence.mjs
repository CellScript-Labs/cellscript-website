// Regenerate from the public 0.40 evidence checkout. Read Git objects, never
// the working copies. A host-only compiler update does not change a measurement.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const [manifest, checkout, output] = process.argv.slice(2);
assert(manifest && checkout && output, "Supply revisions.json, repository directory and output directory.");
const { compiler, repositories } = JSON.parse(readFileSync(manifest));
const transactions = new Set();
const rows = [];
const results = {};
const sha = /^[a-f0-9]{40}$/;
assert(sha.test(compiler));
assert.equal(new Set(repositories.map(r => r.name)).size, 20);
const sum = values => values.length && values.every(Number.isSafeInteger)
  ? values.reduce((s, x) => s + x, 0) : undefined;
const max = values => values.length && values.every(Number.isSafeInteger) ? Math.max(...values) : undefined;
const clean = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));

// A group already includes the child VMs. Image counters explain the group,
// never add those counters to a group or a transaction a second time.
function measure(x) {
  const images = x.generations ?? [];
  const parent = images[0];
  const external = images.slice(1);
  const aggregate = (key, list = images) => sum(list.map(i => i[key]));
  const peak = (key, list = images) => max(list.map(i => i[key]));
  return clean({
    group: x.group_cycles ?? x.cycles,
    tx: x.transaction_cycles ?? x.tx_cycles ?? x.whole_cycles ?? x.total,
    bytes: x.tx_bytes ?? x.bytes,
    vector: x.witness_vector_bytes ?? x.witness_bytes,
    payload: x.witness_payload_bytes ?? x.payload_bytes,
    instructions: x.instructions ?? aggregate("instructions"),
    ecalls: x.ecalls ?? x.syscall_count ?? (Number.isInteger(x.syscalls) ? x.syscalls : aggregate("ecalls")),
    stack: x.stack_bytes ?? x.max_vm_stack ?? peak("stack_bytes"),
    touched: x.touched_bytes ?? x.max_vm_touched ?? peak("touched_bytes"),
    sumTouched: x.sum_vm_touched,
    parentStack: x.parent_stack ?? parent?.stack_bytes,
    parentTouched: x.parent_touched ?? parent?.touched_bytes,
    parentInstructions: parent?.instructions,
    parentEcalls: parent?.ecalls,
    externalStack: peak("stack_bytes", external),
    externalTouched: peak("touched_bytes", external),
    externalInstructions: aggregate("instructions", external),
    externalEcalls: aggregate("ecalls", external),
  });
}

// Sum counters only across observed images. Each VM retains its own
// high-water mark, including when an EXEC replaces its parent.
function executionMetrics(groups) {
  const images = groups.flatMap(g => g.images ?? g.generations ?? []);
  const roots = groups.map(g => (g.images ?? g.generations)?.[0]).filter(Boolean);
  const children = groups.flatMap(g => (g.images ?? g.generations ?? []).slice(1));
  const stack = list => max(list.map(v => v.stack_bytes));
  const touched = list => max(list.map(v => v.touched_guest_bytes ?? v.touched_bytes));
  return clean({
    instructions: sum(images.map(v => v.instructions)), ecalls: sum(images.map(v => v.ecalls)),
    parentStack: stack(roots), parentTouched: touched(roots),
    externalStack: stack(children), externalTouched: touched(children),
    stack: stack(images), touched: touched(images),
  });
}

function imageMetrics(x) {
  const images = x.generations ?? [];
  const first = images[0];
  const others = [...new Map(images.slice(1).map(i => [i.sha256, i])).values()];
  const elf = x.elf_bytes ?? first?.elf_bytes ?? first?.bytes;
  const capacity = x.code_cell_shannons ?? first?.code_cell_shannons;
  return clean({
    elf, capacity, externalElf: sum(others.map(i => i.elf_bytes ?? i.bytes)),
    externalCapacity: sum(others.map(i => i.code_cell_shannons)),
  });
}

function txMetrics(x) {
  return clean({
    tx: x.cycles, bytes: x.tx_bytes, deps: x.cell_deps ?? x.deps,
    vector: x.witness_bytes ?? x.witness_vector_bytes ?? x.witness_vec_bytes,
    payload: x.payload_bytes ?? x.witness_payload_bytes, instructions: x.instructions,
    ecalls: x.ecalls, fee: x.fee_shannons,
  });
}

// Reconstruct exact Molecule lengths from the committed transaction. A table
// has a total size and one offset per field. A fixed vector has a count.
function signedBytes(tx) {
  const hex = h => {
    assert(/^0x[0-9a-f]*$/i.test(h) && h.length % 2 === 0, JSON.stringify(h)?.slice(0,70));
    return (h.length - 2) / 2;
  };
  const vector = (list, size) => 4 + list.reduce((n, v) => n + 4 + size(v), 0);
  const byteVector = list => vector(list, v => 4 + hex(v));
  const script = value => value ? 16 + 32 + 1 + 4 + hex(value.args) : 0;
  const outputs = vector(tx.outputs, cell => 16 + 8 + script(cell.lock) + script(cell.type));
  const raw = tx.outputs_data.includes(null) ? null : 28 + 4 + 4 + 37 * tx.cell_deps.length + 4 + 32 * tx.header_deps.length
    + 4 + 44 * tx.inputs.length + outputs + byteVector(tx.outputs_data);
  if (tx.witnesses.includes(null)) return { deps: tx.cell_deps.length };
  const witness = byteVector(tx.witnesses);
  return {
    ...(raw == null ? {} : { bytes: 12 + raw + witness }), deps: tx.cell_deps.length,
    vector: witness, payload: tx.witnesses.reduce((n, v) => n + hex(v), 0),
  };
}

const pathName = r => r.case ?? r.name ?? r.fixture?.name ?? r.variation ?? r.phase;
function pair(name, exit, rust, cellscript, path = "") {
  assert.equal(typeof name, "string");
  assert.equal(typeof path, "string");
  assert(Number.isInteger(exit) || exit === null);
  for (const v of [...Object.values(rust), ...Object.values(cellscript)]) {
    assert(Number.isSafeInteger(v) && v >= 0, name + " invalid observation " + v);
  }
  return { name, path, exit, rust, cellscript };
}

for (const repo of repositories) {
  const { name, head, files } = repo;
  assert(/^[a-z-]+$/.test(name) && sha.test(head) && repo.branch === "0.40");
  assert.equal(repo.compiler, compiler);
  const base = `https://github.com/CellScript-Labs/cellscript-${name}/blob/${head}/`;
  const git = (...args) => execFileSync("git", args, {
    cwd: join(checkout, name), maxBuffer: 64 * 1024 * 1024,
  });
  const file = path => git("show", head + ":" + path);
  for (const f of files) {
    const contents = file(f.path);
    assert.equal(createHash("sha256").update(contents).digest("hex"), f.sha256);
    assert.equal(base + f.path, f.url);
  }
  const data = new Map();
  function get(id) {
    if (!data.has(id)) data.set(id, JSON.parse(file("docs/" + id + ".json")));
    return data.get(id);
  }
  const panels = [];
  results[name] = { head, upstream: repo.upstream, base, guide: files.find(f => f.path.startsWith("docs/") && f.path.endsWith(".md")).path, panels };
  function panel(en, zh, source, samples, kind = "group") {
    assert(samples.length, name + "/" + en);
    const paths = [].concat(source).map(f => f.startsWith("research/") ? f : "docs/" + f + ".json");
    for (const path of paths) assert.equal(git("cat-file", "-t", head + ":" + path).toString().trim(), "blob");
    panels.push({ en, zh, paths, samples, kind });
  }
  function entry(en, zh, source, pairs, { primary = true, path, evidence, images } = {}) {
    const samples = pairs.map((r, i) => {
      const a = r.rust ?? r.upstream ?? r.reference;
      const b = r.cellscript ?? r.native;
      assert.equal(a.exit === 0, b.exit === 0, name + " " + pathName(r));
      if (primary) assert.equal(a.exit, b.exit, name + " " + pathName(r));
      const sample = pair(String(pathName(r) ?? i + 1), a.exit, measure(a), measure(b), path?.(r) ?? "");
      if (a.exit !== b.exit) sample.translatedExit = b.exit;
      assert(sample.rust.group > 0 && sample.cellscript.group > 0);
      return sample;
    });
    if (primary) {
      rows.push({
        name, en, zh, cases: samples.length,
        original: sum(samples.map(s => s.rust.group)), cellscript: sum(samples.map(s => s.cellscript.group)),
        evidence: base + "docs/" + (evidence ?? [].concat(source)[0] + ".json"),
      });
    }
    panel(en, zh, source, samples, primary ? "group" : "mapping");
    const builds = pairs.map(r => [imageMetrics(r.rust ?? r.upstream ?? r.reference), imageMetrics(r.cellscript ?? r.native)]);
    // Display stable image sizes once per build. Never multiply by invocations.
    const image = side => Object.fromEntries(["elf", "capacity", "externalElf", "externalCapacity"].flatMap(key => {
      const values = new Set(builds.map(b => b[side][key]).filter(v => v != null));
      return values.size === 1 ? [[key, [...values][0]]] : [];
    }));
    const [left, right] = images ?? [image(0), image(1)];
    if (Object.keys(left).length || Object.keys(right).length) panels.at(-1).images = [left, right];
  }

  function fromRows(en, zh, key, set = get(key)) {
    const rust = set.rust ?? set.upstream;
    entry(en, zh, key, set.rows.map(r => ({
      ...r, rust: { ...(r.rust ?? r.upstream), tx_bytes: r.fixture?.tx_bytes ?? (r.rust ?? r.upstream).tx_bytes },
      cellscript: { ...r.cellscript, tx_bytes: r.fixture?.tx_bytes ?? r.cellscript.tx_bytes },
    })), { images: [imageMetrics(rust), imageMetrics(set.cellscript)] });
  }

  switch (name) {
    case "bitcoin-spv": {
      const profiles = get("profiles");
      const client = [...get("client"), ...get("state")].map((r, i) => {
        const p = profiles[i];
        assert.equal(p.case, r.case);
        return { case: r.case, path: i < get("client").length ? "Client" : "State",
          upstream: { ...r.upstream, ...p.upstream }, cellscript: { ...r.cellscript, ...p.cellscript } };
      });
      entry("Bitcoin SPV · Client Type", "Bitcoin SPV · 客户端类型", ["client", "state", "profiles"], client,
        { evidence: "PROOFS.md", path: r => r.path });
      entry("Bitcoin SPV · Update Lock", "Bitcoin SPV · 更新锁", "update-lock", get("update-lock"));
      const signed = get("signed-costs");
      const samples = Object.entries(signed).flatMap(([file, cases], i) => {
        const raw = JSON.parse(git("show", head + ":" + file));
        return cases.map(p => {
          for (const key of ["original", "cellscript"]) {
            const receipt = raw[key][p.chain][p.step];
            assert.equal(receipt.status.status, "committed");
            assert(!transactions.has(receipt.tx_hash));
            transactions.add(receipt.tx_hash);
            assert.deepEqual({ ...signedBytes(receipt.tx), tx: Number(receipt.cycles) }, txMetrics(p[key]));
          }
          return pair("Run " + (i + 1) + " · " + p.chain + " · " + p.step, 0,
            txMetrics(p.original), txMetrics(p.cellscript), p.chain + " · " + p.step);
        });
      });
      panel("Signed client transactions", "客户端签名交易", "signed-costs", samples, "signed");
      break;
    }
    case "cells-contracts":
    case "nft-scripts":
    case "force-bridge-eth": {
      const bridge = name === "force-bridge-eth";
      const labels = bridge ? [
        ["light","Light client","轻客户端"], ["simple","Simple","Simple"], ["bridge","Bridge Type","桥接类型"],
        ["recipient","Recipient","接收方"], ["native_recipient","Data2 recipient","Data2 接收方"], ["unlock","Unlock","解锁"],
      ] : name === "cells-contracts" ? [
        ["account-cell-type","Account Type","账户类型"], ["price-cell-type","Price Type","价格类型"],
        ["sale-lock","Sale Lock","出售锁"], ["account-lock","Account Lock","账户锁"],
      ] : [["issuer","Issuer","发行方"], ["class","Class","类别"], ["nft","Token","资产"]];
      const file = bridge ? "results" : "measurements";
      const d = get(file);
      const all = d.paired ?? d.cases ?? d;
      for (const [id, en, zh] of labels) {
        const images = bridge ? [get("metrics").entries[id].rust, get("metrics").entries[id].native].map(m =>
          clean({ elf: m.bytes, capacity: m.occupied_ckb * 1e8,
            externalCapacity: m.additional_proof_ckb ? m.additional_proof_ckb * 1e8 : undefined })) : undefined;
        entry(en, zh, bridge ? [file, "metrics"] : file, all.filter(p => p.entry === id), { images });
      }
      assert.equal(all.length, rows.filter(r => r.name === name).reduce((n, r) => n + r.cases, 0));
      break;
    }
    case "cobuild": {
      entry("Co-Build Messages", "Co-Build 消息", "messages", get("messages"), { path: r => r.layout });
      const committed = [], prefix = [], groups = new Map();
      const files = ["locks-groups", "locks-repeat-groups"];
      for (const [i, f] of files.entries()) {
        const records = get(f).transactions;
        const receipts = get(f.replace("-groups", ""));
        for (const a of records.filter(t => t.arm === "original")) {
          const b = records.find(t => t.arm === "cellscript" && t.step === a.step);
          assert.equal(a.committed, b.committed);
          function tx(t) {
            const rec = receipts[t.arm][t.step];
            if (t.committed) {
              assert.equal(rec.tx_hash, t.tx_hash);
              assert.equal(rec.status.status, "committed");
              assert(!transactions.has(rec.tx_hash));
              transactions.add(rec.tx_hash);
            }
            const bytes = signedBytes(rec.tx);
            const metrics = txMetrics(t);
            for (const key of ["bytes", "payload", "vector"]) assert.equal(bytes[key], metrics[key]);
            assert.equal(sum(t.groups.map(g => g.cycles)), t.cycles);
            if (!t.committed) delete metrics.fee;
            const counters = executionMetrics(t.groups);
            assert.equal(counters.instructions, metrics.instructions);
            assert.equal(counters.ecalls, metrics.ecalls);
            return { ...bytes, ...metrics, ...counters };
          }
          const label = "Run " + (i + 1) + " · " + a.step;
          (a.committed ? committed : prefix).push(pair(label, 0, tx(a), tx(b), a.step));
          if (!a.committed) continue;
          // A transaction can have two Locks of the same type. Pair by role
          // and occurrence, without treating a repeated group as another tx.
          assert.equal(a.groups.length, b.groups.length);
          for (const [index, x] of a.groups.entries()) {
            const y = b.groups[index];
            assert.equal(x.role, y.role);
            const id = y.images[0].file.split("/").at(-1).split(".")[0];
            const metrics = g => {
              assert(g.images.length <= 2);
              const [parent, child] = g.images;
              assert.equal(sum(g.images.map(v => v.attributed_cycles)) + g.scheduler_and_loading_cycles, g.cycles);
              return clean({ ...measure({ group_cycles: g.cycles, generations: g.images.map(v =>
                ({ ...v, touched_bytes: v.touched_guest_bytes })) }), parent: parent.attributed_cycles,
                external: child?.attributed_cycles, loading: g.scheduler_and_loading_cycles });
            };
            if (!groups.has(id)) groups.set(id, []);
            groups.get(id).push(pair(label + " · " + index, 0, metrics(x), metrics(y), a.step));
          }
        }
      }
      const sources = [...files,"locks","locks-repeat"];
      panel("Confirmed spends", "已确认支出", sources, committed, "signed");
      panel("OTX prefix dry run", "OTX 前缀试运行", sources, prefix, "dry");
      for (const [id, samples] of groups) panel("Co-Build · " + id, "Co-Build · " + id, files, samples, "trace");
      const image = file => {
        const program = get(files[0]).programs.find(p => p.file.endsWith("/" + file));
        return { elf: program.elf_bytes, reserved: program.deployed_ckb * 1e8 };
      };
      panel("Deployment", "部署", files, [
        pair("Message", null, image("upstream.elf"), image("message.elf")),
        pair("Lock", null, image("lock.elf"), image("ordinary.elf")),
        pair("OTX", null, image("otx-lock.elf"), image("segment.elf")),
        pair("Adapter", null, {}, image("transcript-auth")),
        pair("Shared auth", null, image("auth"), image("auth")),
      ], "code");
      break;
    }
    case "combine-lock": {
      entry("Direct Lock", "直接锁", "results", get("results"));
      entry("Registry", "注册表", "registry", get("registry"));
      entry("Wrapper", "包装锁", "wrapper", get("wrapper").pairs);
      const build = get("compiler");
      for (const [index, file, entry] of [
        [0, "port", build], [1, "global-registry", build.registry], [2, "lock-wrapper", build.wrapper],
      ]) {
        const elf = build.reference[file].bytes;
        const externalElf = index === 0 ? build.reference.adapter.bytes : index === 2 ? elf : undefined;
        panels[index].images = [{ elf }, clean({ elf: entry.elf_bytes, externalElf })];
        panels[index].paths.push("docs/compiler.json");
      }
      const [a,b] = get("joint").toSorted((x,y) => Number(x.native) - Number(y.native));
      function joint(t) {
        assert.equal(t.cycles, sum(t.groups.map(v => v.cycles)));
        const [first] = t.groups;
        assert(t.groups.every(g => g.tx_bytes === t.tx_bytes && g.witness_sha256 === first.witness_sha256));
        return { ...txMetrics(t), ...executionMetrics(t.groups),
          vector: first.witness_vector_bytes, payload: first.witness_payload_bytes };
      }
      panel("Joint transaction", "联合交易", "joint", [pair("Joint", 0, joint(a), joint(b))], "tx");
      break;
    }
    case "did-contracts": {
      fromRows("Wire format", "原有格式", "results", get("results").interoperable);
      fromRows("Native format", "原生格式", "results", get("results").verify);
      const suite = get("suite");
      const samples = suite.rows.map(r => {
        const side = arm => txMetrics({ ...arm, witness_vec_bytes: r.witness_vec_bytes, witness_payload_bytes: r.witness_payload_bytes });
        return pair(r.name, r.exit, side(r.upstream), side(r.translated), r.name.split("::")[0]);
      });
      panel("Upstream development suite", "上游开发测试", "suite", samples, "tx");
      panel("Development Types", "开发版类型脚本", "suite", Object.entries(suite.programs).map(([id,v]) =>
        pair(id, null, { elf: v.upstream.bytes }, clean({ elf: v.translated.bytes, externalElf: v.engine?.bytes }))), "code");
      break;
    }
    case "fiber":
      entry("Funding", "通道注资", "funding", get("funding"));
      entry("Commitment", "承诺交易", "commitments", get("commitments"));
      break;
    case "ickb": {
      const logic = ["logic", "logic-edges", "logic-dao"];
      entry("Logic", "核心逻辑", logic, logic.flatMap(f => get(f).map((r, i) => {
        const side = key => ({ ...r[key], ...r[key].logic, transaction_cycles: r[key].transaction_cycles ?? r.transaction_cycles?.[key] });
        return { case: r.case ?? "DAO " + (i + 1), path: f, upstream: side("upstream"), cellscript: side("cellscript") };
      })), { evidence: "DEFAULT_040.md", path: r => r.path });
      entry("Limit Order", "限价单", "match", get("match"));
      entry("Owned-Owner", "Owned-Owner", "pair", get("pair"), { path: r => r.phase });
      break;
    }
    case "mldsa-falcon":
      for (const [suffix, label] of [["","RustCrypto ML-DSA-65"], ["44","RustCrypto ML-DSA-44"],
        ["87","RustCrypto ML-DSA-87"], ["F44","fips204 ML-DSA-44"], ["F65","fips204 ML-DSA-65"],
        ["F87","fips204 ML-DSA-87"], ["512","Falcon-512"], ["1024","Falcon-1024"]]) {
        entry(label, label, "policy" + suffix, get("policy" + suffix).pairs);
      }
      break;
    case "nervina-dex":
      entry("Orders", "订单", "orders", get("orders"));
      entry("Rejection order", "拒绝顺序", "rejection-order", get("rejection-order"));
      entry("Sample UDT", "示例 UDT", "sudt", get("sudt"));
      entry("Native orders", "原生订单", "native-orders", get("native-orders").mapped, { primary: false });
      break;
    case "nostr-binding":
    case "time-scripts": {
      const nostr = name === "nostr-binding";
      const file = nostr ? "results" : "paired";
      const source = get(file);
      for (const [id,en,zh] of nostr ? [["binding","Binding","绑定"],["lock","Lock","锁"]] :
        [["index","Index","索引"],["info","Info","信息"]]) {
        const subset = source.pairs.filter(p => p.rust[id]);
        const build = nostr && get("compiler")[id];
        const images = nostr ? [imageMetrics(build.original),
          { ...imageMetrics(build.program), externalElf: build.original.elf_bytes }] : source.artifacts?.filter(x => x.name.startsWith(id)).toSorted((a,b) =>
          Number(a.native) - Number(b.native)).map(imageMetrics);
        entry(en, zh, nostr ? [file, "compiler"] : file, subset.map(p => ({ case: p.case, rust: p.rust[id], cellscript: p.cellscript[id] })), { images });
      }
      panel("Whole transactions", "完整交易", file, source.pairs.map(r => {
        const side = x => {
          const groups = nostr ? [x.binding, x.lock] : [x.index, x.info];
          return { ...txMetrics({ ...x, cycles: x.transaction_cycles ?? x.cycles }),
            ...executionMetrics(groups.filter(Boolean)) };
        };
        const exit = r.rust.accepted ?? (r.rust.transaction_cycles != null);
        assert.equal(exit, r.cellscript.accepted ?? (r.cellscript.transaction_cycles != null));
        return pair(r.case, exit ? 0 : 1, side(r.rust), side(r.cellscript));
      }), "tx");
      break;
    }
    case "perun": {
      for (const [f,en,zh] of [["measurements","Funds Lock","资金锁"],["channel","Channel Lock","通道锁"],
        ["virtual","Virtual channel Lock","虚拟通道锁"],["token","Sample UDT","示例 UDT"]]) entry(en, zh, f, get(f));
      const c = get("channels");
      panel("Channel scenarios", "通道场景", "channels", c.rows.map(r =>
        pair(r.scenario, r.exit, txMetrics(r.original), txMetrics(r.cellscript), r.action)), "tx");
      panel("Channel programs", "通道程序", "channels", Object.entries(c.artifacts).map(([id,r]) =>
        pair(id, null, { elf: r.original.bytes }, clean({ elf: r.cellscript.bytes, externalElf: r.engine?.bytes }))), "code");
      break;
    }
    case "proxy-locks":
      for (const [id, set] of Object.entries(get("results"))) fromRows(id, id, "results", set);
      break;
    case "quantum-resistant-lock":
      entry("SLH-DSA Lock", "SLH-DSA 锁", "policy", get("policy").pairs);
      // The Signed sha2_128s control has the same signed input, witness and
      // both complete observations in the two source series.
      const repeated = get("parameters").pairs.filter(r =>
        r.parameter === "slh_dsa_sha2_128s" && r.case === "Signed");
      assert.equal(repeated.length, 1);
      const control = get("policy").pairs.find(r => r.case === "Signed");
      for (const side of ["upstream","cellscript"]) assert.deepEqual(repeated[0][side], control[side]);
      entry("Other parameter cases", "其余参数用例", "parameters", get("parameters").pairs.filter(r => r !== repeated[0]), { path: r => r.parameter });
      break;
    case "rgbpp":
      entry("Transfer Lock", "转账锁", "transfer", get("transfer").pairs);
      entry("Time Lock", "时间锁", "time-lock", get("time-lock").pairs, { path: r => r.fixture });
      break;
    case "session-kit": {
      fromRows("Session Lock", "Session 锁", "results");
      const p = get("profile");
      const weighted = Object.entries(p.by_exit).map(([code, row]) => {
        const data = pair("Exit " + code, Number(code), measure(row.rust), measure(row.native));
        const peaks = x => clean({ group: x.max_cycles, bytes: x.max_tx_bytes, vector: x.max_witness_vector_bytes,
          payload: x.max_witness_payload_bytes, instructions: x.max_instructions, ecalls: x.max_syscall_count,
          stack: x.stack_bytes, touched: x.touched_bytes });
        return { ...data, weight: row.count, peaks: [peaks(row.rust), peaks(row.native)] };
      });
      assert.equal(sum(weighted.map(x => x.weight)), p.all.count);
      for (const [i,side] of ["rust","cellscript"].entries()) {
        const total = measure(i ? p.all.native : p.all.rust);
        for (const key of Object.keys(total)) {
          const value = ["stack","touched"].includes(key) ? max(weighted.map(x => x[side][key])) : sum(weighted.map(x => x[side][key]));
          assert.equal(value, total[key]);
        }
      }
      panel("Weighted Session Lock", "Session 锁加权回放", "profile", weighted, "weighted");
      break;
    }
    case "spore": {
      const token = ["lifecycle","transfers"];
      for (const native of [false,true]) {
        const paths = token.map(k => native ? "native-" + k : k);
        entry(native ? "Native mapping" : "Spore", native ? "原生映射" : "Spore", paths,
          paths.flatMap(f => get(f).map(r => ({ ...r, path: r.phase ?? "transfer" }))),
          { primary: !native, path: r => r.path });
      }
      for (const [id, title] of [["cluster","Cluster"],["cluster_proxy","Cluster Proxy"],["cluster_agent","Cluster Agent"]]) {
        entry(title, title, "clusters", get("clusters").filter(r => r.program === id), { path: r => "Tag " + r.tag });
      }
      entry("Lua extensions", "Lua 扩展", "extensions", get("extensions"), { path: r => r.op });
      const extensions = file("docs/EXTENSIONS.md").toString();
      const dependency = label => {
        const line = extensions.split("\n").find(row => row.startsWith("| " + label + " |"));
        return Number(line.split("|")[2].trim().replaceAll(",", ""));
      };
      const lua = dependency("Original registration and execution program");
      const library = dependency("Shared upstream libckblua.so");
      panel("Lua dependencies", "Lua 依赖", "extensions", [
        pair("Registration", null, { elf: lua }, { elf: dependency("Translated registration parent") }),
        pair("Evaluator", null, {}, { elf: dependency("Registration evaluator") }),
        pair("Runtime", null, {}, { elf: dependency("Execution runtime, same pinned original program") }),
        pair("libckblua.so", null, { elf: library }, { elf: library }),
      ], "code");
      panels.at(-1).paths.push("docs/EXTENSIONS.md");
      break;
    }
    case "unique-cell":
      fromRows("Unique Cell", "Unique Cell", "results");
      break;
    default: throw Error("Unexpected project " + name);
  }

  if (name === "force-bridge-eth") {
    const unlock = panels.find(p => p.en === "Unlock");
    unlock.paths.push("docs/transport.json");
    for (const s of unlock.samples) {
      const t = get("transport").find(r => r.case === s.name);
      assert.equal(t.cycles, s.cellscript.group);
      const child = t.transport?.child;
      Object.assign(s.cellscript, clean({
        instructions: t.parent.instructions + (child?.instructions ?? 0),
        ecalls: t.parent.syscalls + (child?.syscalls ?? 0),
        touched: Math.max(t.parent.pages_bytes, child?.pages_bytes ?? 0),
        parentInstructions: t.parent.instructions, parentEcalls: t.parent.syscalls,
        parent: t.parent.instruction_cycles + t.parent.synchronous_syscall_cycles,
        external: child && child.instruction_cycles + child.synchronous_syscall_cycles,
        externalInstructions: child?.instructions, externalEcalls: child?.syscalls,
        externalStack: child?.stack, externalTouched: child?.pages_bytes, loading: t.scheduler_and_loading,
      }));
      assert.equal(s.cellscript.parent + (s.cellscript.external ?? 0) + s.cellscript.loading, t.cycles);
    }
  }

  // Match signed receipts by semantic stage, excluding deployments, mixed
  // controls, and unsigned preparations. A refusal does not pay a network fee.
  const signed = [], refused = [], sources = [];
  const seen = transactions;
  function collect(source, original, translated, label) {
    const reads = original.stages ?? original;
    const writes = translated.stages ?? translated;
    for (const [step, a] of Object.entries(reads)) {
      if (a?.status?.status !== "committed" || step === "deployment" || name === "cobuild") continue;
      const b = writes[step];
      assert.equal(b.status.status, "committed");
      const observe = rec => {
        assert(rec.tx_hash && !seen.has(rec.tx_hash));
        seen.add(rec.tx_hash);
        const metrics = signedBytes(rec.tx);
        if (rec.cycles != null) metrics.tx = Number(rec.cycles);
        if (rec.tx_hash === translated.admission?.tx_hash) {
          assert.equal(metrics.bytes, translated.admission.bytes);
          metrics.fee = translated.admission.fee;
        }
        return metrics;
      };
      signed.push(pair(label + " · " + step, 0, observe(a), observe(b), step));
    }
    const controls = a => a.rejections ?? a.rejected ?? a.denied ?? [];
    const rejects = controls(translated);
    for (const a of controls(original)) {
      const x = a.result ?? a;
      const b = rejects.find(v => (v.result ?? v).label === x.label);
      if (!a.tx || !b?.tx || !x.label) continue;
      const y = b.result ?? b;
      assert(x.matched_expected && y.matched_expected && x.status === "rejected" && y.status === "rejected");
      refused.push(pair(label + " · " + x.label, 1, signedBytes(a.tx), signedBytes(b.tx), x.label));
    }
    if (!sources.includes(source)) sources.push(source);
  }
  const archives = {
    "bitcoin-spv": [], cobuild: ["locks", "locks-repeat"], ickb: ["signed","settlement-variant"],
    "nervina-dex": [], "mldsa-falcon": ["signed","signed-falcon","signed-fips204"],
  };
  for (const source of archives[name] ?? ["signed"]) {
    const doc = get(source);
    const sets = name === "rgbpp" ? doc.trials : [doc.run?.trials ?? doc];
    for (const [i, set] of sets.entries()) {
      collect(source, set.original ?? set.rust ?? set.port, set.cellscript ?? set.native,
        sets.length === 1 ? source : source + " " + (i + 1));
    }
  }
  if (signed.length) panel("Local signed transactions", "本地签名交易", sources, signed, "signed");
  if (refused.length) panel("Rejected controls", "拒绝对照", sources, refused, "dry");
  if (name === "nervina-dex") {
    const ids = ["token-ledger", "token-ledger-repeat"];
    panel("Token settlement", "代币结算", ids, ids.flatMap((id, i) => {
      const d = get(id);
      return Object.entries(d.nervina).map(([stage,v]) =>
        pair("Run " + (i + 1) + " · " + stage, 0, txMetrics(v), txMetrics(d.translated[stage]), stage));
    }), "tx");
  }
}

// Report the listed program set on both sides. Include a pinned engine
// once per deployment, independently of how many times it ran.
for (const [name, { panels }] of Object.entries(results)) {
  for (const p of panels) {
    if (p.kind === "code" && (name === "did-contracts" || name === "perun")) {
      for (const s of p.samples) {
        s.rust.programs = s.rust.elf;
        s.cellscript.programs = s.cellscript.elf + (s.cellscript.externalElf ?? 0);
      }
    }
    if (!p.images) continue;
    const [rust, cs] = p.images;
    if (rust.elf && cs.elf && cs.externalElf && !rust.externalElf) {
      rust.programs = rust.elf;
      cs.programs = cs.elf + cs.externalElf;
    }
    if (rust.capacity && cs.capacity && cs.externalCapacity && !rust.externalCapacity) {
      rust.occupied = rust.capacity;
      cs.occupied = cs.capacity + cs.externalCapacity;
    }
  }
}

const table = rows.map(({ name, ...row }) => row);
const save = (file, data) => writeFileSync(join(output, file), data + "\n");
const format = list => "[\n" + list.map(row => "  " + JSON.stringify(row)).join(",\n") + "\n]";
const split = rows.findIndex(r => r.name === "nft-scripts");
save("matrix.json", format(table.slice(0, split)));
save("second-batch.json", format(table.slice(split)));
save("costs.json", JSON.stringify({ compiler, results }));
console.log(transactions.size, "distinct signed transactions");
console.log("Checked", repositories.length, "projects and", rows.length, "comparisons");
