import first from "./matrix.json";
import second from "./second-batch.json";
import { costs } from "./costs";

interface RepositoryInfo {
  name: string;
  sharedCases?: number;
  en: string;
  zh: string;
}

const catalogue: Record<string, RepositoryInfo> = {
  "bitcoin-spv": {
    name: "Bitcoin SPV",
    en: "The 21 signed transactions used 444 more bytes in total. Twelve extra CellDeps account for the difference. A fixed Rust program verifies Bitcoin proofs.",
    zh: "21 对签名交易中，译版共多出 444 字节，来自 12 个额外的 CellDep。比特币证明仍由固定的 Rust 程序验证。",
  },
  "cells-contracts": {
    name: "Cells Contracts",
    en: "Four scripts cover account, price and sale rules. The two versions agreed on 31 accepts and 65 rejections.",
    zh: "4 个脚本覆盖账户、定价和出售规则。两版都接受了 31 组用例，拒绝了 65 组。",
  },
  "cobuild": {
    name: "Co-Build",
    en: "The message script used fewer cycles. Across ten confirmed spends, total transaction cycles rose from 56,150,532 to 58,168,566, including external verification.",
    zh: "消息脚本的周期数下降。计入外部验证后，10 对已确认交易的总周期从 56,150,532 增至 58,168,566。",
  },
  "combine-lock": {
    name: "Combine Lock",
    en: "The joint transaction used 622,191 cycles in Rust and 874,885 with CellScript. Dynamic arguments still pass through the original adapter.",
    zh: "联合交易中，Rust 消耗 622,191 周期，CellScript 消耗 874,885 周期。动态参数仍由原有适配程序转发。",
  },
  "did-contracts": {
    name: "DID Contracts",
    en: "In a separate 15-script trial, 142 accepted transactions used 2.8% more cycles with CellScript. Five scripts kept Rust verifiers. Both builds failed the same six upstream tests.",
    zh: "另测的 15 个脚本中，5 个保留 Rust 验证程序。142 笔成功交易的总周期增加 2.8%。两版在上游测试中均有相同的 6 项失败。",
  },
  "fiber": {
    name: "Fiber",
    en: "Both channel locks used fewer cycles. The commitment lock’s peak stack grew from 9,712 to 14,704 bytes.",
    zh: "两个通道锁的周期数都下降了。承诺交易锁的栈峰值从 9,712 增至 14,704 字节。",
  },
  "force-bridge-eth": {
    name: "Force Bridge ETH",
    en: "Both versions accepted 37 cases and rejected 63. The Unlock measurements include the Ethereum verifier whenever it ran.",
    zh: "两版都接受了 37 个用例，拒绝了 63 个。解锁周期已计入实际调用的以太坊验证程序。",
  },
  "ickb": {
    name: "iCKB",
    en: "The 149 Logic cases include two DAO transactions. Only the Logic group counts here. The separate historical 187-scenario study stays outside this comparison.",
    zh: "149 个 Logic 用例包含两笔 DAO 交易，这里只计算 Logic 脚本组。历史研究的 187 个场景另计。",
  },
  "mldsa-falcon": {
    name: "ML-DSA & Falcon",
    en: "Eight policies cover 78 cases. The totals include the external signature verifiers, including on paths that reject a signature.",
    zh: "8 种策略共覆盖 78 个用例。周期数包含实际运行的外部验签程序，也计入验签失败的路径。",
  },
  "nervina-dex": {
    name: "Nervina DEX",
    en: "The order lock includes 11 cases testing which error takes priority. A separate native format maps 25 business cases.",
    zh: "订单锁的对比包含 11 个错误优先级用例。原生格式另测 25 个业务映射用例。",
  },
  "nft-scripts": {
    name: "NFT Scripts",
    en: "Both versions passed 71 upstream tests. Some mint cases rely on archived VM inputs with a specific Aggron dependency.",
    zh: "两版均通过 71 项上游测试。部分铸造用例只在保留特定 Aggron 依赖的归档虚拟机输入上验证。",
  },
  "nostr-binding": {
    name: "Nostr Binding", sharedCases: 4,
    en: "Four transactions ran both groups. Nostr event verification and some mint checks still use Rust.",
    zh: "4 笔交易同时运行两个脚本组。Nostr 事件验证和部分铸造检查仍使用 Rust。",
  },
  "perun": {
    name: "Perun",
    en: "In a separate 164-transaction trial, 211 extra CellDeps added 7,807 bytes. Shorter DER signatures offset 11 bytes. Two Rust programs still handle channel checks.",
    zh: "另测的 164 笔交易中，211 个额外的 CellDep 增加了 7,807 字节，DER 签名共缩短 11 字节。两段 Rust 程序仍负责部分通道校验。",
  },
  "proxy-locks": {
    name: "Proxy Locks",
    en: "All eight locks matched Rust’s exit codes across 44 accepted and 57 rejected cases.",
    zh: "8 个锁在 44 个成功和 57 个拒绝用例中的退出码均与 Rust 一致。",
  },
  "rgbpp": {
    name: "RGB++",
    en: "Local nodes exercised the time lock. The transfer comparison uses VM runs with a fixed Bitcoin verifier.",
    zh: "时间锁经过本地节点验证。转账锁在虚拟机中对比，使用固定的比特币验证程序。",
  },
  "session-kit": {
    name: "Session Kit",
    en: "A separate replay weighted 11,650 inputs across 12,893 runs. CellScript used 250,804,287 cycles against 203,671,738 for Rust. The harness added one 37-byte CellDep per run.",
    zh: "独立回放将 11,650 组输入按原权重执行 12,893 次。CellScript 消耗 250,804,287 周期，Rust 消耗 203,671,738 周期。测试装配每次多带一个 37 字节的 CellDep。",
  },
  "quantum-resistant-lock": {
    name: "SLH-DSA",
    en: "The two series have 39 runs and 38 distinct cases. Both include the same signed SHA2-128s input. A fixed verifier checks signatures.",
    zh: "两组测试共执行 39 次，其中一个 SHA2-128s 签名输入重复，矩阵计 38 组。签名由固定的外部程序验证。",
  },
  "spore": {
    name: "Spore",
    en: "All 103 original-format cases matched on exit code. In 87 separate native cases, decisions matched but 16 rejection codes differed. Lua runs externally.",
    zh: "原编码的 103 个用例退出码全部一致。另测的 87 个原生用例判定一致，其中 16 个拒绝码不同。Lua 由外部程序执行。",
  },
  "time-scripts": {
    name: "Time Scripts", sharedCases: 6,
    en: "Six of the 86 transactions ran both types. The two rows show all 92 measured groups.",
    zh: "86 笔交易中有 6 笔同时运行两个类型脚本。两行合计展示 92 个实测脚本组。",
  },
  "unique-cell": {
    name: "Unique Cell",
    en: "The two versions agreed on 14 accepts and 40 rejections when checking output positions and identifiers.",
    zh: "检查输出位置和标识时，两版均接受 14 个用例，拒绝 40 个。",
  },
};

const comparisons = [...first, ...second];
const grouped = new Map<string, typeof comparisons>();
for (const row of comparisons) {
  const [, owner, repo] = new URL(row.evidence).pathname.split("/");
  const slug = repo.replace(/^cellscript-/, "");
  if (owner !== "CellScript-Labs" || !catalogue[slug]) {
    throw new Error(`Unknown porting repository: ${repo}`);
  }
  const contracts = grouped.get(slug) ?? [];
  contracts.push(row);
  grouped.set(slug, contracts);
}

export const repositories = Object.entries(catalogue).map(([slug, { name, en, zh, sharedCases = 0 }]) => {
  const contracts = grouped.get(slug);
  if (!contracts) throw new Error(`Missing comparisons for ${name}`);
  const total = (key: "cases" | "original" | "cellscript") =>
    contracts.reduce((sum, row) => sum + row[key], 0);
  // Keep standalone contract names intact. Within a family the parent
  // row already identifies the project, including the shared prefix.
  const label = (title: string) => {
    if (contracts.length === 1) return title;
    const separator = title.indexOf(" · ");
    if (separator !== -1) return title.slice(separator + 3);
    return title.startsWith(name + " ") ? title.slice(name.length + 1) : title;
  };
  return {
    slug,
    name,
    study: { en, zh, href: costs.results[slug].base + costs.results[slug].guide },
    href: `https://github.com/CellScript-Labs/cellscript-${slug}`,
    contracts: contracts.map(row => ({ ...row, en: label(row.en), zh: label(row.zh) })),
    cases: total("cases") - sharedCases,
    original: total("original"),
    cellscript: total("cellscript"),
  };
});

export const comparisonCount = comparisons.length;
